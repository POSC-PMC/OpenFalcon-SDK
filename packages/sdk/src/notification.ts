// SPDX-License-Identifier: MIT
import type { NotificationItem, NotificationPostOptions } from "@openfalcon/types";
import { getNativeModule } from "./native.js";

export function postNotification(opts: NotificationPostOptions): number {
  const ofMod = getNativeModule("openfalcon");
  const id = ofMod?.postNotification?.(opts);
  return typeof id === "number" ? id : 0;
}

export function dismissNotification(id: number): boolean {
  const ofMod = getNativeModule("openfalcon");
  return Boolean(ofMod?.dismissNotification?.(id));
}

export function clearNotifications(includeOngoing = false): void {
  const ofMod = getNativeModule("openfalcon");
  ofMod?.clearNotifications?.(includeOngoing);
}

export function listNotifications(): NotificationItem[] {
  const ofMod = getNativeModule("openfalcon");
  const list = ofMod?.listNotifications?.();
  return Array.isArray(list) ? (list as NotificationItem[]) : [];
}

export function openControlShade(): boolean {
  const ofMod = getNativeModule("openfalcon");
  return Boolean(ofMod?.openControlShade?.());
}

export function closeControlShade(): boolean {
  const ofMod = getNativeModule("openfalcon");
  return Boolean(ofMod?.closeControlShade?.());
}
