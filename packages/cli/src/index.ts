// SPDX-License-Identifier: MIT
import { spawn } from "node:child_process";
import * as fs from "node:fs";
import * as http from "node:http";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import {
  packDirectoryToAmr,
  parseEnvOpenSource,
  persistOpenSourceToManifest,
  promptOpenSourcePreference,
} from "@openfalcon/vite-plugin";
import { build as viteBuild } from "vite";

export interface SimulatorDevicePreset {
  id: string;
  boardId: string;
  platformId: string;
  shortModel: string;
  deviceModel: string;
  width: number;
  height: number;
  tier: "lite" | "pro";
  supportsLeftHandMode: boolean;
  jsHeapLimitMB: number;
  maxIdleBackgroundApps: number;
  imageCacheMaxMB: number;
}

export const DEVICE_PRESETS: Record<string, SimulatorDevicePreset> = {
  r3: {
    id: "r3",
    boardId: "youdao-r3",
    platformId: "y11_platform",
    shortModel: "Youdao R3",
    deviceModel: "Youdao Dictionary Pen R3 (128MB RV1106)",
    width: 640,
    height: 172,
    tier: "lite",
    supportsLeftHandMode: false,
    jsHeapLimitMB: 24,
    maxIdleBackgroundApps: 0,
    imageCacheMaxMB: 4,
  },
  x3s: {
    id: "x3s",
    boardId: "youdao-x3s",
    platformId: "x3s_platform",
    shortModel: "Youdao X3S",
    deviceModel: "Youdao Dictionary Pen X3S (RK3566)",
    width: 800,
    height: 254,
    tier: "pro",
    supportsLeftHandMode: true,
    jsHeapLimitMB: 96,
    maxIdleBackgroundApps: 2,
    imageCacheMaxMB: 32,
  },
  x7pro: {
    id: "x7pro",
    boardId: "youdao-x7pro",
    platformId: "popcorn_platform",
    shortModel: "Youdao X7 Pro",
    deviceModel: "Youdao Dictionary Pen X7 Pro",
    width: 936,
    height: 280,
    tier: "pro",
    supportsLeftHandMode: true,
    jsHeapLimitMB: 96,
    maxIdleBackgroundApps: 12,
    imageCacheMaxMB: 40,
  },
  p5: {
    id: "p5",
    boardId: "youdao-p5",
    platformId: "almond_platform",
    shortModel: "Youdao P5",
    deviceModel: "Youdao Dictionary Pen P5 (1GB RK3566)",
    width: 960,
    height: 280,
    tier: "pro",
    supportsLeftHandMode: true,
    jsHeapLimitMB: 96,
    maxIdleBackgroundApps: 4,
    imageCacheMaxMB: 32,
  },
  x6pro: {
    id: "x6pro",
    boardId: "youdao-x6pro",
    platformId: "melon_platform",
    shortModel: "Youdao X6 Pro",
    deviceModel: "Youdao Dictionary Pen X6 Pro (1GB RK3562)",
    width: 960,
    height: 266,
    tier: "pro",
    supportsLeftHandMode: true,
    jsHeapLimitMB: 96,
    maxIdleBackgroundApps: 4,
    imageCacheMaxMB: 32,
  },
};

function sendControlSocket(socketPath: string, uri: string, payload: Record<string, unknown> = {}): Promise<string> {
  const body = JSON.stringify(payload);
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        socketPath,
        path: uri,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(Buffer.from(c)));
        res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      }
    );
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

function locateHostMiniAppBinary(cwd: string): string | null {
  if (process.env.OPENFALCON_HOST_BIN && fs.existsSync(process.env.OPENFALCON_HOST_BIN)) {
    return path.resolve(process.env.OPENFALCON_HOST_BIN);
  }
  const cliDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(cwd, "../openfalcon/build/host/miniapp"),
    path.resolve(cwd, "../../openfalcon/build/host/miniapp"),
    path.resolve(cliDir, "../../../../openfalcon/build/host/miniapp"),
    path.resolve(cliDir, "../../../../../OpenFalcon/build/host/miniapp"),
  ];
  for (const cand of candidates) {
    if (fs.existsSync(cand)) return cand;
  }
  return null;
}

function parseFlag(args: string[], flag: string, fallback?: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx >= 0 && idx + 1 < args.length) return args[idx + 1];
  return fallback;
}

function parseOpenSourceFlag(args: string[]): boolean | undefined {
  const hasOpen = args.includes("--open-source");
  const hasClosed = args.includes("--closed-source");
  if (hasOpen && hasClosed) {
    console.error("[falcon] Cannot pass both --open-source and --closed-source");
    process.exit(1);
  }
  if (hasOpen) return true;
  if (hasClosed) return false;
  return undefined;
}

type TemplateKind = "app" | "launcher" | "sysui";

function locateTemplateDir(kind: TemplateKind = "app"): string | null {
  const dirName =
    kind === "launcher"
      ? "starter-launcher"
      : kind === "sysui"
        ? "starter-sysui"
        : "starter-strip-app";
  const cliDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(cliDir, "../../../templates", dirName),
    path.resolve(cliDir, "../../templates", dirName),
  ];
  for (const cand of candidates) {
    if (fs.existsSync(path.join(cand, "manifest.json"))) return cand;
  }
  return null;
}

function copyTemplateRecursive(src: string, dest: string) {
  fs.mkdirSync(dest, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    if (ent.name === "node_modules" || ent.name === "dist" || ent.name.endsWith(".amr")) {
      continue;
    }
    const s = path.join(src, ent.name);
    const d = path.join(dest, ent.name);
    if (ent.isDirectory()) copyTemplateRecursive(s, d);
    else if (ent.isFile()) fs.copyFileSync(s, d);
  }
}

function printHelp() {
  console.log(`OpenFalcon SDK CLI (v0.1.0)

Usage:
  falcon <command> [options]

Commands:
  create <dir> [options]              Create a new OpenFalcon MiniApp / Launcher / SysUI project
                                        [--template app|launcher|sysui] [--name <appName>]
                                        [--appid <appid>] [--open-source | --closed-source]
  init [--cwd <dir>] [options]        Configure openfalcon.openSource in manifest.json
                                        [--open-source | --closed-source]
  profiles                            List built-in dictionary pen hardware presets
  build [--cwd <dir>] [options]       Compile .vue/TS project and package dual-entry .amr
                                        [--open-source | --closed-source]
  pack <dir> [out.amr]                Package an unpacked MiniApp directory into .amr
  dev [--cwd <dir>] [--profile <id>]  Launch Host simulator with live-reload (r3 | x3s | x7pro | p5 | x6pro)
  inspect <subcmd> [args...]          Control running simulator via Unix socket:
                                        ps | memoryUsage | capture [out.png] | tap <x> <y> |
                                        swipe <x1> <y1> <x2> <y2> | grip [left|right]
`);
}

async function runCli() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (!cmd || cmd === "-h" || cmd === "--help" || cmd === "help") {
    printHelp();
    return;
  }

  if (cmd === "profiles") {
    console.log("Available OpenFalcon Device Presets:\n");
    for (const p of Object.values(DEVICE_PRESETS)) {
      console.log(
        `  ${p.id.padEnd(7)} ${`${p.width}x${p.height}`.padEnd(9)} tier=${p.tier.padEnd(5)} heap=${String(p.jsHeapLimitMB + "MB").padEnd(6)} leftHand=${String(p.supportsLeftHandMode).padEnd(6)} (${p.deviceModel})`
      );
    }
    return;
  }

  if (cmd === "create") {
    const rawTarget = args[1] && !args[1].startsWith("-") ? args[1] : undefined;
    if (!rawTarget) {
      console.error("[falcon] Usage: falcon create <dir> [--name <appName>] [--appid <appid>] [--open-source | --closed-source]");
      process.exit(1);
    }
    const targetDir = path.resolve(rawTarget);
    if (fs.existsSync(targetDir) && fs.readdirSync(targetDir).length > 0) {
      console.error(`[falcon] Target directory is not empty: ${targetDir}`);
      process.exit(1);
    }
    const rawTpl = (parseFlag(args, "--template") ?? "app").toLowerCase();
    const tplKind: TemplateKind =
      rawTpl === "launcher" || rawTpl === "desktop"
        ? "launcher"
        : rawTpl === "sysui"
          ? "sysui"
          : "app";
    const tplDir = locateTemplateDir(tplKind);
    if (!tplDir) {
      console.error(`[falcon] Could not locate template '${tplKind}'.`);
      process.exit(1);
    }

    const appName = parseFlag(args, "--name") ?? path.basename(targetDir);
    const defaultAppId = `org.openpen.${path
      .basename(targetDir)
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "app"}`;
    const appid = parseFlag(args, "--appid") ?? defaultAppId;
    const cliFlag = parseOpenSourceFlag(args);
    const envFlag = parseEnvOpenSource(process.env.OPENFALCON_OPEN_SOURCE);

    let openSource: boolean;
    if (cliFlag !== undefined) {
      openSource = cliFlag;
    } else if (envFlag !== undefined) {
      openSource = envFlag;
    } else if (Boolean(process.stdin.isTTY && process.stdout.isTTY) && !process.env.CI) {
      openSource = await promptOpenSourcePreference(appName);
    } else {
      openSource = false;
    }

    copyTemplateRecursive(tplDir, targetDir);

    const mfPath = path.join(targetDir, "manifest.json");
    const mf = JSON.parse(fs.readFileSync(mfPath, "utf8"));
    mf.appName = appName;
    mf.appid = appid;
    mf.openfalcon = { ...(mf.openfalcon ?? {}), openSource };
    fs.writeFileSync(mfPath, JSON.stringify(mf, null, 2) + "\n");

    const pkgPath = path.join(targetDir, "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    pkg.name = path.basename(targetDir).toLowerCase().replace(/[^a-z0-9._-]+/g, "-") || "openfalcon-app";
    const sdkRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
    const relFromSdk = path.relative(sdkRoot, targetDir);
    const insideWorkspace = relFromSdk !== "" && !relFromSdk.startsWith("..") && !path.isAbsolute(relFromSdk);
    if (!insideWorkspace) {
      for (const sec of ["dependencies", "devDependencies"] as const) {
        if (pkg[sec]) {
          for (const [k, v] of Object.entries(pkg[sec])) {
            if (v === "workspace:*") pkg[sec][k] = "^0.1.0";
          }
        }
      }
    }
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");

    console.log(
      `\x1b[32m[falcon]\x1b[0m Created project '${appName}' (${appid}) at ${targetDir} (openSource=${openSource})`
    );
    return;
  }

  if (cmd === "init") {
    const cwd = path.resolve(parseFlag(args, "--cwd") ?? process.cwd());
    const mfPath = path.join(cwd, "manifest.json");
    if (!fs.existsSync(mfPath)) {
      console.error(`[falcon] Missing manifest.json in ${cwd}`);
      process.exit(1);
    }
    const mf = JSON.parse(fs.readFileSync(mfPath, "utf8"));
    const cliFlag = parseOpenSourceFlag(args);
    let openSource: boolean;
    if (cliFlag !== undefined) {
      openSource = cliFlag;
    } else if (Boolean(process.stdin.isTTY && process.stdout.isTTY) && !process.env.CI) {
      openSource = await promptOpenSourcePreference(mf.appName || mf.appid);
    } else {
      openSource = false;
    }
    persistOpenSourceToManifest(mfPath, openSource);
    console.log(`[falcon] Updated openfalcon.openSource = ${openSource} in ${mfPath}`);
    return;
  }

  if (cmd === "build") {
    const cwd = path.resolve(parseFlag(args, "--cwd") ?? process.cwd());
    const cliFlag = parseOpenSourceFlag(args);
    if (cliFlag !== undefined) {
      const mfPath = path.join(cwd, "manifest.json");
      if (fs.existsSync(mfPath)) {
        persistOpenSourceToManifest(mfPath, cliFlag);
      }
      process.env.OPENFALCON_OPEN_SOURCE = cliFlag ? "1" : "0";
    }
    await viteBuild({ root: cwd });
    return;
  }

  if (cmd === "pack") {
    const srcDir = args[1] ? path.resolve(args[1]) : process.cwd();
    const mfPath = path.join(srcDir, "manifest.json");
    if (!fs.existsSync(mfPath)) {
      console.error(`[falcon] Missing manifest.json in ${srcDir}`);
      process.exit(1);
    }
    const mf = JSON.parse(fs.readFileSync(mfPath, "utf8"));
    const outAmr = args[2] ? path.resolve(args[2]) : path.join(srcDir, `${mf.appid || "app"}.amr`);
    const { fileCount, byteSize } = packDirectoryToAmr(srcDir, outAmr);
    console.log(`[falcon] Packed ${outAmr} (${fileCount} files, ${(byteSize / 1024).toFixed(1)} KB)`);
    return;
  }

  if (cmd === "inspect") {
    const sub = args[1] ?? "ps";
    const sock = parseFlag(args, "--socket") ?? process.env.OPENFALCON_SOCKET ?? "/tmp/miniapp-dbg.socket";
    let payload: Record<string, unknown> = {};
    if (sub === "capture" && args[2] && !args[2].startsWith("-")) {
      payload = { path: path.resolve(args[2]) };
    } else if (sub === "tap") {
      payload = { x: Number(args[2] ?? 0), y: Number(args[3] ?? 0) };
    } else if (sub === "swipe") {
      payload = {
        x1: Number(args[2] ?? 0),
        y1: Number(args[3] ?? 0),
        x2: Number(args[4] ?? 0),
        y2: Number(args[5] ?? 0),
      };
    } else if (sub === "grip" && args[2] && !args[2].startsWith("-")) {
      payload = { hand: args[2] };
    }
    const resp = await sendControlSocket(sock, `/${sub}`, payload);
    console.log(resp);
    return;
  }

  if (cmd === "dev") {
    const cwd = path.resolve(parseFlag(args, "--cwd") ?? process.cwd());
    const profKey = (parseFlag(args, "--profile") ?? "x3s").toLowerCase();
    const preset = DEVICE_PRESETS[profKey];
    if (!preset) {
      console.error(`[falcon] Unknown profile '${profKey}'. Choose one of: ${Object.keys(DEVICE_PRESETS).join(", ")}`);
      process.exit(1);
    }

    const hostBin = locateHostMiniAppBinary(cwd);
    if (!hostBin) {
      console.error(
        "[falcon] Could not locate OpenFalcon host simulator binary. Build `openfalcon` first or set OPENFALCON_HOST_BIN."
      );
      process.exit(1);
    }

    const mf = JSON.parse(fs.readFileSync(path.join(cwd, "manifest.json"), "utf8"));
    const appId: string = mf.appid;
    const distDir = path.join(cwd, "dist");

    process.env.OPENFALCON_DEV = "1";

    // Initial build (without needing to zip .amr on every watch rebuild)
    await viteBuild({ root: cwd });

    const devSandbox = fs.mkdtempSync(path.join(os.tmpdir(), `of-dev-${preset.id}-`));
    const pkgDir = path.join(devSandbox, "pkg");
    const dataDir = path.join(devSandbox, "data");
    const sharedDir = path.join(devSandbox, "shared");
    const tmpDir = path.join(devSandbox, "tmp");
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(sharedDir, { recursive: true });
    fs.mkdirSync(tmpDir, { recursive: true });

    const appLink = path.join(pkgDir, appId);
    fs.symlinkSync(distDir, appLink, "dir");

    const role = mf.openfalcon?.role as string | undefined;
    const isLauncherRole = role === "launcher";
    const isSysUiRole = role === "sysui";

    const packageEntries: Array<Record<string, unknown>> = [
      {
        appid: appId,
        appName: mf.appName || appId,
        version: mf.version || "1.0.0",
        path: appLink,
      },
    ];

    if (isLauncherRole) {
      const sampleAppDir = locateTemplateDir("app");
      const sampleDist = sampleAppDir ? path.join(sampleAppDir, "dist") : null;
      if (sampleDist && fs.existsSync(path.join(sampleDist, "manifest.json"))) {
        const sampleMf = JSON.parse(fs.readFileSync(path.join(sampleDist, "manifest.json"), "utf8"));
        const sampleId = sampleMf.appid || "org.openpen.starter";
        if (sampleId !== appId) {
          const sampleLink = path.join(pkgDir, sampleId);
          fs.symlinkSync(sampleDist, sampleLink, "dir");
          packageEntries.push({
            appid: sampleId,
            appName: sampleMf.appName || sampleId,
            version: sampleMf.version || "1.0.0",
            path: sampleLink,
          });
        }
      }
    }

    const packagesJsonPath = path.join(pkgDir, "packages.json");
    fs.writeFileSync(
      packagesJsonPath,
      JSON.stringify({ packages: packageEntries }, null, 2)
    );

    if (isLauncherRole || isSysUiRole) {
      fs.writeFileSync(
        path.join(tmpDir, "openfalcon_shell_prefs.json"),
        JSON.stringify(
          {
            shellMode: "openfalcon",
            selectedHomeAppId: isLauncherRole ? appId : "openpen-home",
            selectedSysUiAppId: isSysUiRole ? appId : "openfalcon-sysui",
          },
          null,
          2
        ) + "\n"
      );
    }

    const sockPath = parseFlag(args, "--socket") ?? path.join(devSandbox, "miniapp-dbg.socket");
    const devProfilePath = path.join(devSandbox, "device_profile.json");
    fs.writeFileSync(
      devProfilePath,
      JSON.stringify(
        {
          boardId: preset.boardId,
          platformId: preset.platformId,
          shortModel: preset.shortModel,
          deviceModel: preset.deviceModel,
          osName: "OpenPenOS-Sim",
          defaultHomeAppId: isLauncherRole ? appId : "openpen-home",
          topPanelAppId: isSysUiRole ? appId : "openfalcon-sysui",
          ...(isLauncherRole ? { stockHomeAppId: "8080222437664451" } : {}),
          ...(isSysUiRole
            ? {
                protectedResidentAppIds: [appId],
                quirks: { enableStockEdgeGestures: true },
              }
            : {}),
          screen: {
            width: preset.width,
            height: preset.height,
            stripMode: false,
            supportsLeftHandMode: preset.supportsLeftHandMode,
            gripRightRotates180: preset.supportsLeftHandMode,
          },
          memory: {
            jsHeapLimitMB: preset.jsHeapLimitMB,
            maxIdleBackgroundApps: isSysUiRole
              ? Math.max(2, preset.maxIdleBackgroundApps)
              : preset.maxIdleBackgroundApps,
            imageCacheMaxMB: preset.imageCacheMaxMB,
          },
          storage: {
            tempDir: tmpDir,
            sharedDir,
            packageRegistryFiles: [packagesJsonPath],
            packageSearchRoots: [pkgDir],
            appDataRoot: dataDir,
          },
        },
        null,
        2
      )
    );

    console.log(
      `\x1b[36m[falcon dev]\x1b[0m Launching ${appId} on ${preset.shortModel} (${preset.width}x${preset.height}, tier=${preset.tier})`
    );
    console.log(`\x1b[36m[falcon dev]\x1b[0m Control socket: ${sockPath}`);

    const sim = spawn(
      hostBin,
      ["--windowed", "--profile", devProfilePath, "--socket", sockPath, "--app", appId],
      {
        stdio: "inherit",
        env: { ...process.env, OPENFALCON_WINDOWED: "1" },
      }
    );

    const watcher = await viteBuild({
      root: cwd,
      build: {
        emptyOutDir: false,
        watch: {},
      },
    });

    if (watcher && "on" in watcher) {
      let firstBundle = true;
      (watcher as any).on("event", async (ev: any) => {
        if (ev.code === "BUNDLE_END") {
          if (firstBundle) {
            firstBundle = false;
            return;
          }
          try {
            await sendControlSocket(sockPath, "/kill", { appid: appId });
            await sendControlSocket(sockPath, "/start", { appid: appId, page: "index" });
            console.log(`\x1b[32m[falcon dev]\x1b[0m Hot-reloaded ${appId}`);
          } catch {
            // Simulator may be shutting down
          }
        }
      });
    }

    const cleanup = () => {
      try {
        if (watcher && "close" in watcher) (watcher as any).close();
      } catch {}
      try {
        sim.kill("SIGTERM");
      } catch {}
      fs.rmSync(devSandbox, { recursive: true, force: true });
      process.exit(0);
    };
    process.on("SIGINT", cleanup);
    process.on("SIGTERM", cleanup);
    sim.on("exit", cleanup);
    return;
  }

  console.error(`[falcon] Unknown command '${cmd}'. Run 'falcon --help' for usage.`);
  process.exit(1);
}

runCli().catch((err) => {
  console.error("[falcon] Error:", err);
  process.exit(1);
});
