// SPDX-License-Identifier: MIT
import type { MediaControlAction, MediaSessionMetadata, MediaSessionState } from "@openfalcon/types";
import { getNativeModule } from "./native.js";

export function updateMediaSession(meta: MediaSessionMetadata): boolean {
  const ofMod = getNativeModule("openfalcon");
  return Boolean(ofMod?.updateMediaSession?.(meta));
}

export function clearMediaSession(): boolean {
  const ofMod = getNativeModule("openfalcon");
  return Boolean(ofMod?.clearMediaSession?.());
}

export function getMediaSession(): MediaSessionState | null {
  const ofMod = getNativeModule("openfalcon");
  const res = ofMod?.getMediaSession?.();
  return res && typeof res === "object" ? (res as MediaSessionState) : null;
}

export function dispatchMediaControl(action: MediaControlAction, seekMs = 0): boolean {
  const ofMod = getNativeModule("openfalcon");
  return Boolean(ofMod?.dispatchMediaControl?.(action, seekMs));
}

export function onMediaAction(handler: ((action: MediaControlAction, seekMs: number) => void) | null): void {
  const ofMod = getNativeModule("openfalcon");
  ofMod?.onMediaAction?.(handler);
}
