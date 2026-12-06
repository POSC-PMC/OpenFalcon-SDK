// SPDX-License-Identifier: MIT
import * as fs from "node:fs";
import * as path from "node:path";
import type { AppManifest } from "@openfalcon/types";
import type { Plugin, ResolvedConfig } from "vite";
import { packDirectoryToAmr } from "./pack-amr.js";
import { compileOpenFalconSfc } from "./sfc.js";
import {
  buildStockFallbackAppScript,
  buildStockFallbackIndexScript,
  encodeQuickJsV1EvalModule,
} from "./stub-bc-v1.js";

export { packDirectoryToAmr } from "./pack-amr.js";
export { compileOpenFalconSfc, parseStripCssToStyleMap } from "./sfc.js";
export {
  buildStockFallbackAppScript,
  buildStockFallbackIndexScript,
  encodeQuickJsV1EvalModule,
} from "./stub-bc-v1.js";

const NATIVE_EXTERNAL_MODULES = new Set([
  "openfalcon",
  "@openfalcon/runtime",
  "pm",
  "$am",
  "am",
  "ams",
  "fs",
  "storage",
  "system_kv",
  "kv",
  "crypto",
  "zip",
  "sqlite3",
  "http",
  "$http",
  "fetch",
  "updater",
  "$service_proxy",
  "$service",
  "service",
  "im",
  "dlink",
  "global",
  "Global",
  "systemInfo",
  "SystemInfo",
  "batteryInfo",
  "volume",
  "soundPlayer",
  "sound_player",
  "audioPlayer",
  "mediaPlayer",
  "wifi",
  "brightness",
  "screen",
  "ocr",
  "scan",
  "asr",
  "voice",
  "speech",
  "recorder",
  "ai",
  "aiModel",
  "events",
  "util",
]);

export interface OpenFalconPluginOptions {
  /** Entry script relative to project root (default: `"src/app.ts"` or `"src/app.js"`). */
  entry?: string;
  /** Path to `manifest.json` relative to project root (default: `"manifest.json"`). */
  manifestPath?: string;
  /** Whether to emit `.amr` archive into `dist/<appid>.amr` on `vite build` (default: `true`). */
  emitAmr?: boolean;
  /** Minimum OpenFalcon API level written to `manifest.json` (default: `1`). */
  minApiLevel?: number;
}

function copyDirRecursive(src: string, dest: string) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dest, ent.name);
    if (ent.isDirectory()) copyDirRecursive(s, d);
    else if (ent.isFile()) fs.copyFileSync(s, d);
  }
}

export function openfalcon(options: OpenFalconPluginOptions = {}): Plugin {
  let resolvedConfig: ResolvedConfig;
  let rootDir = process.cwd();

  return {
    name: "vite-plugin-openfalcon",
    enforce: "pre",

    config(userConfig) {
      rootDir = userConfig.root ? path.resolve(userConfig.root) : process.cwd();
      const defaultTs = path.join(rootDir, "src/app.ts");
      const entryFile = options.entry
        ? path.resolve(rootDir, options.entry)
        : fs.existsSync(defaultTs)
          ? defaultTs
          : path.join(rootDir, "src/app.js");

      return {
        build: {
          outDir: userConfig.build?.outDir ?? "dist",
          emptyOutDir: true,
          target: "es2022",
          minify: false,
          cssCodeSplit: false,
          lib: {
            entry: entryFile,
            formats: ["es"],
            fileName: () => "of_app/app.js",
          },
          rollupOptions: {
            external: (id) => NATIVE_EXTERNAL_MODULES.has(id),
            output: {
              inlineDynamicImports: true,
            },
          },
        },
      };
    },

    configResolved(cfg) {
      resolvedConfig = cfg;
    },

    transform(code, id) {
      const cleanId = id.split("?")[0];
      if (!cleanId.endsWith(".vue")) return null;
      const { code: compiledCode, warnings } = compileOpenFalconSfc(code, path.relative(rootDir, cleanId));
      for (const w of warnings) {
        this.warn(w);
      }
      return {
        code: compiledCode,
        map: null,
      };
    },

    closeBundle() {
      const outDir = path.resolve(rootDir, resolvedConfig.build.outDir);
      const manifestSrc = path.resolve(rootDir, options.manifestPath ?? "manifest.json");
      if (!fs.existsSync(manifestSrc)) {
        throw new Error(`[openfalcon] Missing manifest.json at ${manifestSrc}`);
      }

      const rawManifest = JSON.parse(fs.readFileSync(manifestSrc, "utf8")) as AppManifest;
      const mergedManifest: AppManifest = {
        ...rawManifest,
        openfalcon: {
          designHeight: 240,
          ...rawManifest.openfalcon,
          entry: "of_app/app.js",
          minApiLevel: Math.max(options.minApiLevel ?? 1, rawManifest.openfalcon?.minApiLevel ?? 1),
        },
      };

      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(mergedManifest, null, 2) + "\n");

      // Copy optional static assets directory (`assets/` or `public_assets/`) and root icon
      copyDirRecursive(path.join(rootDir, "assets"), path.join(outDir, "assets"));
      if (mergedManifest.icon) {
        const iconSrc = path.join(rootDir, mergedManifest.icon);
        const iconDst = path.join(outDir, mergedManifest.icon);
        if (fs.existsSync(iconSrc) && path.resolve(iconSrc) !== path.resolve(iconDst)) {
          fs.mkdirSync(path.dirname(iconDst), { recursive: true });
          fs.copyFileSync(iconSrc, iconDst);
        }
      }

      // Inject genuine QuickJS 2020-07-05 (BC_VERSION=1) Stock Fallback Stub (`app.js.bin` + `index.js.bin`)
      // plus plain ES5 `app.js` / `index.js` so ANY unmodified stock firmware safely displays:
      //   "请先安装 OpenFalcon" + [返回桌面]
      const appStubJs = buildStockFallbackAppScript(mergedManifest.appName || mergedManifest.appid);
      const idxStubJs = buildStockFallbackIndexScript();
      fs.writeFileSync(path.join(outDir, "app.js.bin"), encodeQuickJsV1EvalModule("app.js", appStubJs));
      fs.writeFileSync(path.join(outDir, "index.js.bin"), encodeQuickJsV1EvalModule("index.js", idxStubJs));
      fs.writeFileSync(path.join(outDir, "app.js"), appStubJs + "\n");
      fs.writeFileSync(path.join(outDir, "index.js"), idxStubJs + "\n");

      if (options.emitAmr !== false) {
        const amrOut = path.join(outDir, `${mergedManifest.appid}.amr`);
        const { fileCount, byteSize } = packDirectoryToAmr(outDir, amrOut);
        resolvedConfig.logger.info(
          `\x1b[32m[openfalcon]\x1b[0m Packaged ${path.relative(rootDir, amrOut)} (${fileCount} files, ${(byteSize / 1024).toFixed(1)} KB)`
        );
      }
    },
  };
}

export default openfalcon;
