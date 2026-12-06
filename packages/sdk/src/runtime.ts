// SPDX-License-Identifier: MIT
import type { DeviceCapability, RuntimeInfo, VirtualUri } from "@openfalcon/types";
import { getNativeModule } from "./native.js";

export function getRuntimeInfo(): RuntimeInfo {
  if (globalThis.__openfalcon__?.getRuntimeInfo) {
    return globalThis.__openfalcon__.getRuntimeInfo();
  }
  const mod = getNativeModule("openfalcon");
  if (mod?.getRuntimeInfo) {
    return mod.getRuntimeInfo();
  }
  const env = globalThis.$falcon?.env ?? {};
  return {
    engine: "OpenFalcon",
    version: "0.2.0",
    apiLevel: 1,
    tier: "pro",
    boardId: "unknown",
    platformId: env.platform ?? "x3s_platform",
    shortModel: env.deviceModel ?? "OpenFalcon",
    deviceModel: env.deviceModel ?? "OpenFalcon Device",
    osName: env.osName ?? "OpenPenOS",
    screenWidth: Number(env.screenWidth) || 800,
    screenHeight: Number(env.screenHeight) || 254,
    displayBpp: 32,
    supportsLeftHandMode: true,
    gpuAccelerated: false,
    renderer: "Cairo-SHM",
    maxIdleBackgroundApps: 2,
    jsHeapLimitBytes: 96 * 1024 * 1024,
    imageCacheMaxBytes: 32 * 1024 * 1024,
  };
}

export function hasCapability(cap: DeviceCapability): boolean {
  if (globalThis.__openfalcon__?.hasCapability) {
    return globalThis.__openfalcon__.hasCapability(cap);
  }
  const mod = getNativeModule("openfalcon");
  return Boolean(mod?.hasCapability?.(cap));
}

export function getCapabilities(): string[] {
  if (globalThis.__openfalcon__?.getCapabilities) {
    return globalThis.__openfalcon__.getCapabilities();
  }
  const mod = getNativeModule("openfalcon");
  return mod?.getCapabilities?.() ?? [];
}

export function resolvePath(uri: VirtualUri | string): string {
  if (globalThis.__openfalcon__?.resolvePath) {
    return globalThis.__openfalcon__.resolvePath(uri);
  }
  const mod = getNativeModule("openfalcon");
  return mod?.resolvePath ? String(mod.resolvePath(uri)) : String(uri);
}

/**
 * Converts a Strip Pixel (`spx`) measurement into logical viewport pixels
 * against the given design height (default `240`).
 */
export function spxToPx(spx: number, designHeight = 240): number {
  const vh = getRuntimeInfo().screenHeight || 240;
  return (vh * spx) / (designHeight > 1 ? designHeight : 240);
}
