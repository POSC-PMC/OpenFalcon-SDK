// SPDX-License-Identifier: MIT
import { spawn } from "node:child_process";
import * as fs from "node:fs";
import * as http from "node:http";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { packDirectoryToAmr } from "@openfalcon/vite-plugin";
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

function printHelp() {
  console.log(`OpenFalcon SDK CLI (v0.1.0)

Usage:
  falcon <command> [options]

Commands:
  profiles                            List built-in dictionary pen hardware presets
  build [--cwd <dir>]                 Compile .vue/TS project and package dual-entry .amr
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

  if (cmd === "build") {
    const cwd = path.resolve(parseFlag(args, "--cwd") ?? process.cwd());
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

    const packagesJsonPath = path.join(pkgDir, "packages.json");
    fs.writeFileSync(
      packagesJsonPath,
      JSON.stringify(
        {
          packages: [
            {
              appid: appId,
              appName: mf.appName || appId,
              version: mf.version || "1.0.0",
              path: appLink,
            },
          ],
        },
        null,
        2
      )
    );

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
          defaultHomeAppId: "openpen-home",
          screen: {
            width: preset.width,
            height: preset.height,
            stripMode: false,
            supportsLeftHandMode: preset.supportsLeftHandMode,
            gripRightRotates180: preset.supportsLeftHandMode,
          },
          memory: {
            jsHeapLimitMB: preset.jsHeapLimitMB,
            maxIdleBackgroundApps: preset.maxIdleBackgroundApps,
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
