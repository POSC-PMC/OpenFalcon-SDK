// SPDX-License-Identifier: MIT
import type { FileStatInfo, VirtualUri } from "@openfalcon/types";
import { getNativeModule } from "./native.js";

function fsMod(): any {
  const m = getNativeModule("fs");
  if (!m) throw new Error("[OpenFalcon SDK] Native 'fs' module unavailable");
  return m;
}

export function existsSync(uri: VirtualUri | string): boolean {
  return Boolean(fsMod().existsSync?.(uri));
}

export async function exists(uri: VirtualUri | string): Promise<boolean> {
  const m = fsMod();
  return m.exists ? Boolean(await m.exists(uri)) : Boolean(m.existsSync?.(uri));
}

export function readTextSync(uri: VirtualUri | string): string {
  const res = fsMod().readFileSync(uri, "utf8");
  return typeof res === "string" ? res : String(res ?? "");
}

export async function readText(uri: VirtualUri | string): Promise<string> {
  const m = fsMod();
  const res = m.readFile ? await m.readFile(uri, "utf8") : m.readFileSync(uri, "utf8");
  return typeof res === "string" ? res : String(res ?? "");
}

export function writeTextSync(uri: VirtualUri | string, content: string): boolean {
  return Boolean(fsMod().writeFileSync(uri, content));
}

export async function writeText(uri: VirtualUri | string, content: string): Promise<boolean> {
  const m = fsMod();
  return m.writeFile ? Boolean(await m.writeFile(uri, content)) : Boolean(m.writeFileSync(uri, content));
}

export function readJsonSync<T = unknown>(uri: VirtualUri | string, fallback?: T): T {
  try {
    if (!existsSync(uri)) {
      if (fallback !== undefined) return fallback;
      throw new Error(`File not found: ${uri}`);
    }
    return JSON.parse(readTextSync(uri)) as T;
  } catch (err) {
    if (fallback !== undefined) return fallback;
    throw err;
  }
}

export function writeJsonSync(uri: VirtualUri | string, value: unknown): boolean {
  return writeTextSync(uri, JSON.stringify(value));
}

export function listDirSync(uri: VirtualUri | string): string[] {
  const res = fsMod().readdirSync?.(uri);
  return Array.isArray(res) ? res : [];
}

export function statSync(uri: VirtualUri | string): FileStatInfo | null {
  const s = fsMod().statSync?.(uri);
  if (!s) return null;
  return {
    size: Number(s.size) || 0,
    mtimeMs: Number(s.mtimeMs ?? s.mtime) || 0,
    isFile: typeof s.isFile === "function" ? Boolean(s.isFile()) : Boolean(s.isFile),
    isDirectory: typeof s.isDirectory === "function" ? Boolean(s.isDirectory()) : Boolean(s.isDirectory),
  };
}

export function removeSync(uri: VirtualUri | string): boolean {
  const m = fsMod();
  if (m.rmSync) return Boolean(m.rmSync(uri, { recursive: true, force: true }));
  if (m.unlinkSync) return Boolean(m.unlinkSync(uri));
  return false;
}
