// SPDX-License-Identifier: MIT
import { execFileSync, spawn } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const falconBin = path.join(root, "packages", "cli", "bin", "falcon.js");

function runFalcon(args, cwd = root) {
  return execFileSync(process.execPath, [falconBin, ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

// 1. Doctor & starter .amr offline verification
console.log("[ci-smoke] 1/4 Running falcon doctor...");
const doctorOut = runFalcon(["doctor"]);
process.stdout.write(doctorOut);
if (doctorOut.includes("[FAIL]")) {
  throw new Error("falcon doctor reported [FAIL]");
}

console.log("[ci-smoke] 2/4 Running falcon verify on starter-strip-app...");
const verifyStarterOut = runFalcon([
  "verify",
  path.join(root, "templates", "starter-strip-app", "dist", "org.openpen.starter.amr"),
]);
process.stdout.write(verifyStarterOut);

// 2. Spaced-path create + closed-source build + verify
console.log("[ci-smoke] 3/4 Testing spaced-path falcon create + build --closed-source + verify...");
const spaceDir = path.join(root, "templates", "tmp-spaced app dir");
const starterNodeModules = path.join(root, "templates", "starter-strip-app", "node_modules");
const nmLink = path.join(spaceDir, "node_modules");

fs.rmSync(spaceDir, { recursive: true, force: true });
try {
  runFalcon([
    "create",
    spaceDir,
    "--name",
    "Space Test",
    "--appid",
    "org.openpen.spacetest",
    "--open-source",
  ]);
  const linkType = process.platform === "win32" ? "junction" : "dir";
  fs.symlinkSync(starterNodeModules, nmLink, linkType);

  const buildOut = runFalcon(["build", "--cwd", spaceDir, "--closed-source"]);
  process.stdout.write(buildOut);

  const verifySpaceOut = runFalcon(["verify", "--cwd", spaceDir]);
  process.stdout.write(verifySpaceOut);
} finally {
  // Unlink junction/symlink without traversing into starter-strip-app/node_modules
  if (fs.existsSync(nmLink)) {
    try {
      fs.rmdirSync(nmLink);
    } catch {
      try {
        fs.unlinkSync(nmLink);
      } catch {
        // Ignore if already removed
      }
    }
  }
  fs.rmSync(spaceDir, { recursive: true, force: true });
}

// 3. Browser Web Simulator smoke test
console.log("[ci-smoke] 4/4 Testing Browser Web Simulator (falcon dev --web)...");
const simChild = spawn(
  process.execPath,
  [
    falconBin,
    "dev",
    "--web",
    "--cwd",
    path.join(root, "templates", "starter-strip-app"),
    "--port",
    "5188",
    "--no-open",
  ],
  {
    cwd: root,
    stdio: "ignore",
  }
);

try {
  let ready = false;
  for (let i = 0; i < 30; i++) {
    try {
      const resp = await fetch("http://127.0.0.1:5188/");
      if (resp.ok) {
        ready = true;
        break;
      }
    } catch {
      // Server still starting
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!ready) {
    throw new Error("Web Simulator failed to respond on http://127.0.0.1:5188/ within 15s");
  }

  const html = await (await fetch("http://127.0.0.1:5188/")).text();
  if (!html.includes("OpenFalcon Web 模拟器")) {
    throw new Error("Missing simulator title in served HTML");
  }
  const vueJs = await (await fetch("http://127.0.0.1:5188/__of_sim__/vue.js")).text();
  if (!vueJs.includes("window.Vue")) {
    throw new Error("Missing window.Vue in served vue.js shim");
  }
  const appJs = await (await fetch("http://127.0.0.1:5188/__of_app__/of_app/app.js")).text();
  if (!appJs.includes("StarterM3Page")) {
    throw new Error("Missing StarterM3Page in compiled starter app.js");
  }
  console.log("[ci-smoke] Web Simulator OK", {
    htmlLen: html.length,
    vueLen: vueJs.length,
    appLen: appJs.length,
  });
} finally {
  simChild.kill();
}
