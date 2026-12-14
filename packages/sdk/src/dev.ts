// SPDX-License-Identifier: MIT
import type {
  DomInspectReport,
  InstallPackageResult,
  JsErrorEntry,
  JsLogSnapshot,
  StripCssValidationIssue,
  StripCssValidationResult,
  ViewportCaptureResult,
} from "@openfalcon/types";
import { installPackage } from "./device.js";
import { getNativeModule } from "./native.js";

export function getAppLogs(opts: { tail?: number; clear?: boolean } = {}): JsLogSnapshot | null {
  const ofMod = getNativeModule("openfalcon");
  const res = ofMod?.getAppLogs?.(opts);
  if (!res || typeof res !== "object") return null;
  return {
    verbose: Boolean(res.verbose),
    entries: Array.isArray(res.entries) ? res.entries : [],
  };
}

export function setVerboseLogs(enabled: boolean): boolean {
  const ofMod = getNativeModule("openfalcon");
  return Boolean(ofMod?.setVerboseLogs?.(Boolean(enabled)));
}

export function getAppErrors(opts: { tail?: number; clear?: boolean } = {}): JsErrorEntry[] {
  const ofMod = getNativeModule("openfalcon");
  const res = ofMod?.getAppErrors?.(opts);
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.entries)) return res.entries;
  return [];
}

export function inspectAppDom(appId = ""): DomInspectReport | null {
  const ofMod = getNativeModule("openfalcon");
  const res = ofMod?.inspectAppDom?.(appId);
  return res && typeof res === "object" ? (res as DomInspectReport) : null;
}

export function captureViewport(
  outUri = "internal://screenshots/viewport.png"
): ViewportCaptureResult {
  const ofMod = getNativeModule("openfalcon");
  const res = ofMod?.captureViewport?.(outUri);
  if (!res || typeof res !== "object") {
    return { ok: false, path: "", error: "captureViewport unavailable" };
  }
  return {
    ok: Boolean(res.ok),
    path: String(res.path ?? ""),
    uri: typeof res.uri === "string" ? res.uri : undefined,
    error: typeof res.error === "string" && res.error ? res.error : undefined,
  };
}

export function installAmr(amrUri: string): InstallPackageResult {
  return installPackage(amrUri);
}

/** Must stay aligned with `SUPPORTED_STRIP_STYLE_KEYS` in `@openfalcon/vite-plugin/src/sfc.ts`. */
export const SUPPORTED_STRIP_CSS_KEYS: ReadonlySet<string> = new Set([
  "display",
  "position",
  "flexDirection",
  "flexWrap",
  "flex",
  "flexGrow",
  "flexShrink",
  "flexBasis",
  "justifyContent",
  "alignItems",
  "alignSelf",
  "width",
  "height",
  "minWidth",
  "minHeight",
  "maxWidth",
  "maxHeight",
  "left",
  "top",
  "right",
  "bottom",
  "padding",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "paddingHorizontal",
  "paddingVertical",
  "margin",
  "marginTop",
  "marginRight",
  "marginBottom",
  "marginLeft",
  "marginHorizontal",
  "marginVertical",
  "gap",
  "rowGap",
  "columnGap",
  "border",
  "borderWidth",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "borderColor",
  "borderTopColor",
  "borderBottomColor",
  "borderRadius",
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "background",
  "backgroundColor",
  "backgroundImage",
  "color",
  "opacity",
  "zIndex",
  "pointerEvents",
  "overflow",
  "overflowX",
  "overflowY",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "textDecoration",
  "textOverflow",
  "textAlign",
  "lines",
  "maxLines",
  "webkitLineClamp",
  "lineHeight",
  "letterSpacing",
  "transform",
]);

function kebabToCamelCss(prop: string): string {
  const s = prop.replace(/^-webkit-/, "webkit-");
  return s.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

/**
 * Validates a Strip-CSS stylesheet string or inline style object against the
 * OpenFalcon Flexbox + Cairo subset (reports unsupported Grid, shadow, filter,
 * fixed positioning, CSS variables, or relative viewport/em units).
 */
export function validateStripCss(
  input: string | Record<string, string | number>
): StripCssValidationResult {
  const issues: StripCssValidationIssue[] = [];
  const warnings: StripCssValidationIssue[] = [];

  const checkPair = (rawProp: string, rawVal: string, line?: number) => {
    const prop = rawProp.trim();
    const val = rawVal.trim();
    if (!prop) return;

    if (prop.startsWith("--")) {
      issues.push({
        property: prop,
        value: val,
        reason: "CSS custom properties (--var) are not supported at runtime",
        line,
      });
      return;
    }

    const camel = kebabToCamelCss(prop);
    if (!SUPPORTED_STRIP_CSS_KEYS.has(camel)) {
      issues.push({
        property: prop,
        value: val,
        reason: `Unsupported Strip CSS property '${prop}'`,
        line,
      });
      return;
    }

    const lowerVal = val.toLowerCase();
    if (camel === "display" && (lowerVal === "grid" || lowerVal === "inline-grid" || lowerVal === "table")) {
      issues.push({
        property: prop,
        value: val,
        reason: `display: ${val} is not supported; use flex`,
        line,
      });
    } else if (camel === "position" && (lowerVal === "fixed" || lowerVal === "sticky")) {
      issues.push({
        property: prop,
        value: val,
        reason: `position: ${val} is not supported; use relative or absolute`,
        line,
      });
    }

    if (/(?:^|\s|\d)(rem|em|vw|vh|vmin|vmax)\b/i.test(lowerVal)) {
      warnings.push({
        property: prop,
        value: val,
        reason: "Units rem/em/vw/vh may not resolve as expected; use px (spx at 240p)",
        line,
      });
    }
    if (/var\s*\(/i.test(lowerVal) || /calc\s*\(/i.test(lowerVal)) {
      warnings.push({
        property: prop,
        value: val,
        reason: "var()/calc() expressions are unsupported in runtime Strip CSS",
        line,
      });
    }
  };

  if (typeof input === "object" && input !== null) {
    for (const [k, v] of Object.entries(input)) {
      checkPair(k, String(v ?? ""));
    }
    return { valid: issues.length === 0, issues, warnings };
  }

  const stripped = String(input ?? "").replace(/\/\*[\s\S]*?\*\//g, "");
  const lines = stripped.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i].trim();
    if (/^@(media|keyframes|supports|import)\b/i.test(ln)) {
      warnings.push({
        property: ln.split(/\s+/)[0],
        reason: "CSS at-rules are ignored or unsupported in Strip SFC styles",
        line: i + 1,
      });
    }
  }

  const declChunks: Array<{ body: string; baseLine: number }> = [];
  if (stripped.includes("{")) {
    const blockRe = /\{([^{}]*)\}/g;
    let m: RegExpExecArray | null;
    while ((m = blockRe.exec(stripped)) !== null) {
      const prefix = stripped.slice(0, m.index);
      const baseLine = prefix.split("\n").length;
      declChunks.push({ body: m[1], baseLine });
    }
  } else {
    declChunks.push({ body: stripped, baseLine: 1 });
  }

  for (const chunk of declChunks) {
    const parts = chunk.body.split(";");
    let offsetLines = 0;
    for (const part of parts) {
      const cleaned = part.trim();
      if (cleaned) {
        const colon = cleaned.indexOf(":");
        if (colon > 0) {
          checkPair(cleaned.slice(0, colon), cleaned.slice(colon + 1), chunk.baseLine + offsetLines);
        }
      }
      offsetLines += part.split("\n").length - 1;
    }
  }

  return { valid: issues.length === 0, issues, warnings };
}
