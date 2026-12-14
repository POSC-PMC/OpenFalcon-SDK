// SPDX-License-Identifier: MIT

export type DeviceTier = "lite" | "pro";
export type GripHand = "left" | "right";
export type ScaleMode = "fixed-height" | "fit" | "none";

export type KnownCapability =
  | "openfalcon"
  | "spx"
  | "virtual_fs"
  | "fs"
  | "sqlite"
  | "zip"
  | "crypto"
  | "http"
  | "kv"
  | "canvas.2d"
  | "canvas.framebuffer"
  | "canvas.glesBatch"
  | "canvas.webgl"
  | "hand.left"
  | "grip.flip180"
  | "gpu.gles2"
  | "ai.aid"
  | "background.multiTask"
  | "display.32bpp"
  | "ui.webview"
  | "wasm"
  | "runtime.flutter.v1";

export type DeviceCapability = KnownCapability | (string & {});

export type VirtualUri =
  | `app://${string}`
  | `data://${string}`
  | `tmp://${string}`
  | `shared://${string}`
  | `file://${string}`;

export interface RuntimeInfo {
  engine: "OpenFalcon" | string;
  version: string;
  apiLevel: number;
  tier: DeviceTier;
  boardId: string;
  platformId: string;
  shortModel: string;
  deviceModel: string;
  osName: string;
  screenWidth: number;
  screenHeight: number;
  displayBpp: number;
  supportsLeftHandMode: boolean;
  gpuAccelerated: boolean;
  renderer: string;
  maxIdleBackgroundApps: number;
  jsHeapLimitBytes: number;
  imageCacheMaxBytes: number;
}

export type ShellRole = "app" | "launcher" | "sysui";

export type ShellPermission =
  | "shell.launcher"
  | "shell.sysui"
  | "shell.settings"
  | (string & {});

export interface SysUiPagesConfig {
  /** Control & notification shade entry page (default: `"index"`). */
  shade?: string;
  /** Optional multitasking / recent tasks page; omit to fall back to built-in SysUI. */
  tasks?: string;
  /** Optional system settings page; omit to fall back to built-in SysUI. */
  settings?: string;
}

export interface OpenFalconManifestConfig {
  runtime?: "quickjs" | "flutter-v1";
  entry?: string;
  role?: ShellRole;
  sysui?: SysUiPagesConfig;
  minApiLevel?: number;
  scaleMode?: ScaleMode;
  designWidth?: number;
  designHeight?: number;
  permissions?: ShellPermission[];
  requires?: DeviceCapability[];
  optionalCapabilities?: DeviceCapability[];
  /**
   * Whether to keep readable JS source (`of_app/*.js`) in the `.amr` package (`true`)
   * or precompile to debug-stripped QuickJS BC_VERSION=5 bytecode (`of_app/*.js.bin`)
   * and strip `.js` source (`false`).
   */
  openSource?: boolean;
}

export interface AppManifest {
  appName: string;
  appid: string;
  version: string;
  icon?: string;
  props?: {
    addDesktop?: boolean;
    supportUnInstall?: boolean;
    [key: string]: unknown;
  };
  openfalcon?: OpenFalconManifestConfig;
}

export type CssLengthValue =
  | number
  | `${number}spx`
  | `${number}px`
  | `${number}%`
  | `${number}vw`
  | `${number}vh`
  | `${number}rpx`
  | "auto"
  | "none";

export interface StripStyle {
  display?: "flex" | "none";
  position?: "relative" | "absolute" | "fixed";
  flexDirection?: "column" | "row";
  flexWrap?: "nowrap" | "wrap";
  flex?: number | string;
  flexGrow?: number | string;
  flexShrink?: number | string;
  flexBasis?: CssLengthValue;
  justifyContent?: "flex-start" | "center" | "flex-end" | "space-between" | "space-around" | "space-evenly";
  alignItems?: "stretch" | "flex-start" | "center" | "flex-end";
  alignSelf?: "auto" | "stretch" | "flex-start" | "center" | "flex-end";
  width?: CssLengthValue;
  height?: CssLengthValue;
  minWidth?: CssLengthValue;
  minHeight?: CssLengthValue;
  maxWidth?: CssLengthValue;
  maxHeight?: CssLengthValue;
  left?: CssLengthValue;
  top?: CssLengthValue;
  right?: CssLengthValue;
  bottom?: CssLengthValue;
  padding?: string | CssLengthValue;
  paddingTop?: CssLengthValue;
  paddingRight?: CssLengthValue;
  paddingBottom?: CssLengthValue;
  paddingLeft?: CssLengthValue;
  paddingHorizontal?: CssLengthValue;
  paddingVertical?: CssLengthValue;
  margin?: string | CssLengthValue;
  marginTop?: CssLengthValue;
  marginRight?: CssLengthValue;
  marginBottom?: CssLengthValue;
  marginLeft?: CssLengthValue;
  marginHorizontal?: CssLengthValue;
  marginVertical?: CssLengthValue;
  gap?: string | CssLengthValue;
  rowGap?: CssLengthValue;
  columnGap?: CssLengthValue;
  borderWidth?: CssLengthValue;
  borderTopWidth?: CssLengthValue;
  borderRightWidth?: CssLengthValue;
  borderBottomWidth?: CssLengthValue;
  borderLeftWidth?: CssLengthValue;
  borderColor?: string;
  borderRadius?: CssLengthValue;
  backgroundColor?: string;
  backgroundImage?: string;
  color?: string;
  opacity?: number | string;
  zIndex?: number | string;
  pointerEvents?: "auto" | "none";
  overflow?: "visible" | "hidden";
  fontSize?: CssLengthValue;
  fontWeight?: "normal" | "bold" | number | string;
  fontStyle?: "normal" | "italic";
  textAlign?: "left" | "center" | "right";
  textDecoration?: "none" | "underline" | "line-through";
  textOverflow?: "clip" | "ellipsis";
  maxLines?: number | string;
  lines?: number | string;
  lineHeight?: number | CssLengthValue;
  letterSpacing?: CssLengthValue;
  transform?: string;
}

export type StripStyleSheet = Record<string, StripStyle>;

export interface VNodeData {
  key?: string | number;
  ref?: string;
  staticClass?: string[] | string;
  class?: string | string[] | Record<string, boolean>;
  style?: StripStyle | Record<string, string | number>;
  attrs?: Record<string, unknown>;
  props?: Record<string, unknown>;
  on?: Record<string, (event: any) => void>;
}

export type CreateElementFn = (
  tag: string | object | Function,
  dataOrChildren?: VNodeData | any[] | string,
  children?: any[] | string
) => any;

export interface FileStatInfo {
  size: number;
  mtimeMs: number;
  isFile: boolean;
  isDirectory: boolean;
}

export interface HttpRequestOptions {
  url: string;
  method?: "GET" | "POST" | "PUT" | "DELETE" | "HEAD" | "PATCH";
  headers?: Record<string, string>;
  data?: string | Record<string, unknown> | ArrayBuffer | Uint8Array;
  timeout?: number;
  responseType?: "text" | "json" | "arraybuffer";
}

export interface HttpResponse<T = unknown> {
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  data: T;
  rawText?: string;
}

export interface BatteryStatus {
  level: number;
  charging: boolean;
}

export interface WifiStatus {
  enabled: boolean;
  connected: boolean;
  ssid: string;
  ip?: string;
  rssi?: number;
}

export interface InstalledAppSummary {
  appid: string;
  appName: string;
  version: string;
  icon?: string;
  path?: string;
  supportUninstall?: boolean;
}

export interface RunningAppSummary {
  appid: string;
  foreground: boolean;
  playingAudio: boolean;
}

export interface ScanResultEvent {
  text: string;
  ok?: boolean;
  singleLine?: boolean;
  elapsedMs?: number;
  imagePath?: string;
}

export interface AsrResultEvent {
  text: string;
  ok?: boolean;
  lang?: string;
  elapsedMs?: number;
}

export interface AsrLevelEvent {
  rms?: number;
  level?: number;
}

export type AudioOutputKind = "speaker" | "bluetooth_a2dp" | "usb_digital" | "analog_headset";

export interface AudioRouteInfo {
  kind: AudioOutputKind;
  deviceName: string;
  btMac?: string;
  btConnected: boolean;
  manualSpeakerOverride: boolean;
}

export type MediaControlAction = "play" | "pause" | "toggle" | "next" | "previous" | "stop" | "seek";

export interface MediaSessionMetadata {
  title?: string;
  artist?: string;
  coverUri?: string;
  durationMs?: number;
  positionMs?: number;
  rate?: number;
  playing?: boolean;
  paused?: boolean;
  capabilitiesMask?: number;
}

export interface MediaSessionState extends MediaSessionMetadata {
  active: boolean;
  appId: string;
  appName: string;
  explicitSdk: boolean;
}

export interface NotificationPostOptions {
  tag?: string;
  title: string;
  body?: string;
  actionUrl?: string;
  priority?: "low" | "default" | "high" | number;
  ongoing?: boolean;
  headsUp?: boolean;
}

export interface NotificationItem {
  id: number;
  appId: string;
  appName: string;
  tag: string;
  title: string;
  body: string;
  actionUrl: string;
  priority: number;
  ongoing: boolean;
  read: boolean;
  timestampMs: number;
}

export interface BluetoothStatus {
  supported: boolean;
  enabled: boolean;
  connected: boolean;
  deviceName: string;
  deviceMac?: string;
}

export type ShellMode = "openfalcon" | "custom" | "stock";

export interface ShellProviderSummary {
  appid: string;
  appName: string;
  version: string;
  icon?: string;
  role: "launcher" | "sysui";
  runtime?: string;
  isBuiltin: boolean;
  sysui?: SysUiPagesConfig;
}

export interface ShellConfig {
  shellMode: "openfalcon" | "stock";
  stockShellAvailable: boolean;
  activeHomeAppId: string;
  selectedHomeAppId: string;
  selectedHomeAppName: string;
  activeSysUiAppId: string;
  selectedSysUiAppId: string;
  selectedSysUiAppName: string;
  stockHomeAppId: string;
  launchers: ShellProviderSummary[];
  sysuis: ShellProviderSummary[];
}

export type GuardrailMode = "enforce" | "warn" | "off";
export type AppEnginePolicy = "auto" | "openfalcon" | "stock";

export interface AppVisibilityEntry {
  appid: string;
  appName: string;
  version: string;
  icon?: string;
  runtime?: string;
  isOpenFalconExclusive?: boolean;
  isSystemPreset?: boolean;
  canToggleOpenFalcon?: boolean;
  canToggleStock?: boolean;
  lockedOnStock?: boolean;
  showOnOpenFalcon: boolean;
  showOnStock: boolean;
  enginePolicy?: AppEnginePolicy;
  effectiveEngine?: "openfalcon" | "stock";
  guardrailPolicy?: "inherit" | GuardrailMode;
  effectiveGuardrail?: GuardrailMode;
  stockSidecarAvailable?: boolean;
}

export interface AppVisibilityPatch {
  showOnOpenFalcon?: boolean;
  showOnStock?: boolean;
}

export interface GuardrailEventRecord {
  seq: number;
  timestampMs: number;
  appId: string;
  engine: string;
  action: string;
  category: string;
  api: string;
  target: string;
  detail: string;
}

export interface GuardrailStatsSummary {
  blockedCount: number;
  sanitizedCount: number;
  warnedCount: number;
  reapedGrabCount: number;
}

export interface GuardrailPolicyState {
  globalMode: GuardrailMode;
  thirdPartyPreferEngine: "stock" | "openfalcon";
  stockSidecarAvailable: boolean;
  protectInputGrab: boolean;
  protectSystemFs: boolean;
  protectCoreDaemons: boolean;
  protectDisplayHijack: boolean;
  stats: GuardrailStatsSummary;
  recentEvents: GuardrailEventRecord[];
}

export interface AppRuntimePolicyState {
  appId: string;
  engine: AppEnginePolicy;
  guardrail: "inherit" | GuardrailMode;
  effectiveEngine: "openfalcon" | "stock";
  effectiveGuardrail: GuardrailMode;
  isOpenFalconExclusive: boolean;
  isSystemPreset: boolean;
  stockSidecarAvailable: boolean;
}

export interface SystemSnapshot {
  timeStr: string;
  dateStr: string;
  battery: BatteryStatus;
  wifi: WifiStatus;
  bluetooth?: BluetoothStatus;
  audioRoute: AudioRouteInfo;
  volume: number;
  brightness: number;
  gripHand: GripHand;
  supportsLeftHandMode?: boolean;
  gripRightRotates180?: boolean;
  screenRotation?: number;
  homeAppId?: string;
  topPanelAppId?: string;
  selectedHomeAppId?: string;
  selectedHomeAppName?: string;
  selectedSysUiAppId?: string;
  selectedSysUiAppName?: string;
  stockHomeAppId?: string;
  stockSettingsAppId?: string;
  shellMode: "openfalcon" | "stock";
  stockShellAvailable?: boolean;
  stockSidecarAvailable?: boolean;
  guardrailMode?: GuardrailMode;
  guardrailInterceptCount?: number;
  guardrailWarnCount?: number;
  unreadNotifications: number;
  mediaSession: MediaSessionState;
}

export interface OpenFalconGlobalRuntime {
  engine: string;
  version: string;
  apiLevel: number;
  tier: DeviceTier;
  platform: string;
  getRuntimeInfo(): RuntimeInfo;
  hasCapability(cap: DeviceCapability): boolean;
  getCapabilities(): string[];
  resolvePath(uri: VirtualUri | string): string;
}

declare global {
  // eslint-disable-next-line no-var
  var __openfalcon__: OpenFalconGlobalRuntime | undefined;
  // eslint-disable-next-line no-var
  var $falcon: any;
  // eslint-disable-next-line no-var
  var require: ((moduleName: string) => any) | undefined;
}
