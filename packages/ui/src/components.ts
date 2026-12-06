// SPDX-License-Identifier: MIT
import { navigateBack } from "@openfalcon/sdk";
import type { CreateElementFn } from "@openfalcon/types";
import { MdShape, useMdColors } from "./tokens.js";

export interface MdNavItem {
  key: string;
  /** Material Symbol name prefixed with `md:` (e.g. `"md:dashboard"`) or plain glyph string. */
  icon: string;
  label: string;
}

export function resolveMdIconUri(iconName: string, tone: "light" | "muted" | "dark" = "light"): string {
  const clean = iconName.trim().replace(/^md:/, "").replace(/_/g, "-").toLowerCase();
  const suffix = tone === "dark" ? "__dark" : tone === "muted" ? "__muted" : "";
  return `app://assets/md-icons/${clean}${suffix}.png`;
}

function resolveSlotNodes(vm: any, name: string): any[] {
  const rawScoped = vm?.$vnode?.data?.scopedSlots;
  if (rawScoped && typeof rawScoped[name] === "function") {
    const res = rawScoped[name]({});
    return Array.isArray(res) ? res : res ? [res] : [];
  }
  const renderChildren: any[] = vm?.$options?._renderChildren || [];
  return renderChildren.filter((n: any) => (n?.data?.slot || "default") === name);
}

function renderIconOrGlyph(
  h: CreateElementFn,
  icon: string,
  size: string,
  tone: "light" | "muted" | "dark",
  textColor: string
) {
  if (icon.startsWith("md:")) {
    return h("image", {
      style: { width: size, height: size },
      attrs: { src: resolveMdIconUri(icon, tone), resize: "contain" },
    });
  }
  return h(
    "text",
    {
      style: { fontSize: size, fontWeight: "bold", color: textColor, textAlign: "center" },
    },
    [icon]
  );
}

/**
 * Material 3 Symbol Icon (`<MdIcon name="translate" size="18spx" />`).
 * Automatically extracted from `@iconify-json/material-symbols` at build time by `@openfalcon/vite-plugin`.
 */
export const MdIcon = {
  name: "MdIcon",
  props: {
    name: { type: String, default: "" },
    size: { type: String, default: "18spx" },
    tone: { type: String, default: "light" }, // "light" | "muted" | "dark"
  },
  render(this: any, h: CreateElementFn) {
    if (!this.name) return null;
    const t = this.tone === "dark" ? "dark" : this.tone === "muted" ? "muted" : "light";
    return h("image", {
      style: { width: this.size, height: this.size },
      attrs: { src: resolveMdIconUri(this.name, t), resize: "contain" },
    });
  },
};

/**
 * Material 3 Pure-Black Scaffold.
 * Automatically arranges a horizontal split layout when `<template #rail>` (`MdNavRail`) is provided,
 * or a standard vertical stack otherwise.
 */
export const MdScaffold = {
  name: "MdScaffold",
  props: {
    padded: { type: Boolean, default: true },
  },
  style: {
    scaffoldRow: {
      width: "100%",
      height: "100%",
      flexDirection: "row",
      backgroundColor: "#000000",
    },
    bodyCol: {
      flex: 1,
      height: "100%",
      flexDirection: "column",
    },
    bodyPadded: {
      flex: 1,
      height: "100%",
      flexDirection: "column",
      paddingLeft: "16spx",
      paddingRight: "16spx",
      paddingTop: "10spx",
      paddingBottom: "10spx",
    },
  },
  render(this: any, h: CreateElementFn) {
    const c = useMdColors();
    const railSlot = resolveSlotNodes(this, "rail");
    const defaultSlot = resolveSlotNodes(this, "default");
    const mainBody = h(
      "div",
      { staticClass: [this.padded ? "bodyPadded" : "bodyCol"] },
      defaultSlot
    );
    if (railSlot.length > 0) {
      return h(
        "div",
        { staticClass: ["scaffoldRow"], style: { backgroundColor: c.background } },
        [...railSlot, mainBody]
      );
    }
    return h(
      "div",
      {
        staticClass: [this.padded ? "bodyPadded" : "bodyCol"],
        style: { width: "100%", backgroundColor: c.background },
      },
      defaultSlot
    );
  },
};

/**
 * Material 3 Compact Vertical Navigation Rail designed for wide strip displays (640x172 ~ 960x280).
 * Features M3's iconic stadium pill active indicator (`secondaryContainer`).
 */
export const MdNavRail = {
  name: "MdNavRail",
  props: {
    items: { type: Array, default: () => [] as MdNavItem[] },
    activeKey: { type: String, default: "" },
    showBack: { type: Boolean, default: false },
  },
  style: {
    rail: {
      width: "70spx",
      height: "100%",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: "8spx",
      paddingBottom: "8spx",
      borderRightWidth: "1px",
    },
    itemsWrap: {
      flex: 1,
      width: "100%",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      rowGap: "6spx",
    },
    destItem: {
      width: "62spx",
      alignItems: "center",
      justifyContent: "center",
      rowGap: "2spx",
    },
    indicator: {
      width: "46spx",
      height: "26spx",
      borderRadius: MdShape.full,
      alignItems: "center",
      justifyContent: "center",
    },
    iconTxt: {
      fontSize: "15spx",
      fontWeight: "bold",
      textAlign: "center",
    },
    labelTxt: {
      fontSize: "11spx",
      fontWeight: "bold",
      textAlign: "center",
      maxLines: 1,
    },
    backFab: {
      width: "40spx",
      height: "28spx",
      borderRadius: MdShape.medium,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: "4spx",
    },
  },
  render(this: any, h: CreateElementFn) {
    const c = useMdColors();
    const navNodes = (this.items as MdNavItem[]).map((item) => {
      const selected = item.key === this.activeKey;
      return h(
        "div",
        {
          key: item.key,
          staticClass: ["destItem"],
          on: { click: () => this.$emit("change", item.key) },
        },
        [
          h(
            "div",
            {
              staticClass: ["indicator"],
              style: {
                backgroundColor: selected ? c.secondaryContainer : "transparent",
              },
            },
            [
              renderIconOrGlyph(
                h,
                item.icon,
                "17spx",
                selected ? "light" : "muted",
                selected ? c.onSecondaryContainer : c.onSurfaceVariant
              ),
            ]
          ),
          h(
            "text",
            {
              staticClass: ["labelTxt"],
              style: { color: selected ? c.onSurface : c.onSurfaceVariant },
            },
            [item.label]
          ),
        ]
      );
    });

    const children: any[] = [];
    if (this.showBack) {
      children.push(
        h(
          "div",
          {
            staticClass: ["backFab"],
            style: { backgroundColor: c.surfaceContainerHigh },
            on: {
              click: () => {
                if (this.$listeners?.back) this.$emit("back");
                else navigateBack();
              },
            },
          },
          [renderIconOrGlyph(h, "md:arrow-back", "17spx", "light", c.onSurface)]
        )
      );
    }
    children.push(h("div", { staticClass: ["itemsWrap"] }, navNodes));

    return h(
      "div",
      {
        staticClass: ["rail"],
        style: {
          backgroundColor: c.surfaceContainerLowest,
          borderColor: c.outlineVariant,
        },
      },
      children
    );
  },
};

/**
 * Material 3 Small Top App Bar (`40spx`).
 */
export const MdTopAppBar = {
  name: "MdTopAppBar",
  props: {
    title: { type: String, default: "" },
    subtitle: { type: String, default: "" },
    showBack: { type: Boolean, default: false },
  },
  style: {
    bar: {
      width: "100%",
      height: "40spx",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: "8spx",
    },
    leftRow: {
      flexDirection: "row",
      alignItems: "center",
      columnGap: "10spx",
    },
    backCircle: {
      width: "34spx",
      height: "34spx",
      borderRadius: MdShape.full,
      alignItems: "center",
      justifyContent: "center",
    },
    backIcon: {
      fontSize: "16spx",
      fontWeight: "bold",
    },
    titleTxt: {
      fontSize: "19spx",
      fontWeight: "bold",
      maxLines: 1,
    },
    subTxt: {
      fontSize: "13spx",
      maxLines: 1,
    },
    actionsRow: {
      flexDirection: "row",
      alignItems: "center",
      columnGap: "8spx",
    },
  },
  render(this: any, h: CreateElementFn) {
    const c = useMdColors();
    const leftItems: any[] = [];
    if (this.showBack) {
      leftItems.push(
        h(
          "div",
          {
            staticClass: ["backCircle"],
            style: { backgroundColor: c.surfaceContainerHigh },
            on: {
              click: () => {
                if (this.$listeners?.back) this.$emit("back");
                else navigateBack();
              },
            },
          },
          [renderIconOrGlyph(h, "md:arrow-back", "18spx", "light", c.onSurface)]
        )
      );
    }
    leftItems.push(
      h("text", { staticClass: ["titleTxt"], style: { color: c.onSurface } }, [this.title])
    );
    if (this.subtitle) {
      leftItems.push(
        h("text", { staticClass: ["subTxt"], style: { color: c.onSurfaceVariant } }, [this.subtitle])
      );
    }

    const actionsSlot = resolveSlotNodes(this, "actions");
    const rightSlot = resolveSlotNodes(this, "right");
    const trailing =
      actionsSlot.length > 0
        ? actionsSlot
        : rightSlot.length > 0
          ? rightSlot
          : resolveSlotNodes(this, "default");
    return h("div", { staticClass: ["bar"] }, [
      h("div", { staticClass: ["leftRow"] }, leftItems),
      h("div", { staticClass: ["actionsRow"] }, trailing),
    ]);
  },
};

/**
 * Material 3 Card supporting official `"elevated"`, `"filled"`, `"outlined"`, and `"tonal"` variants.
 */
export const MdCard = {
  name: "MdCard",
  props: {
    variant: { type: String, default: "elevated" }, // "elevated" | "filled" | "outlined" | "tonal"
    active: { type: Boolean, default: false },
    width: { type: String, default: "" },
    height: { type: String, default: "100%" },
  },
  data() {
    return { pressed: false };
  },
  style: {
    card: {
      padding: "14spx",
      borderRadius: MdShape.large,
      flexDirection: "column",
      justifyContent: "space-between",
    },
  },
  render(this: any, h: CreateElementFn) {
    const c = useMdColors();
    let bg = c.surfaceContainerLow;
    let borderW = "0px";
    let borderCol = "transparent";

    if (this.active || this.variant === "tonal") {
      bg = this.pressed ? c.surfaceContainerHighest : c.secondaryContainer;
      if (this.active) {
        borderW = "1px";
        borderCol = c.primary;
      }
    } else if (this.variant === "filled") {
      bg = this.pressed ? c.outlineVariant : c.surfaceContainerHighest;
    } else if (this.variant === "outlined") {
      bg = this.pressed ? c.surfaceContainerLow : c.surfaceContainerLowest;
      borderW = "1px";
      borderCol = c.outlineVariant;
    } else {
      // elevated (M3 Dark uses tonal surfaceContainerLow + subtle outline)
      bg = this.pressed ? c.surfaceContainerHigh : c.surfaceContainerLow;
      borderW = "1px";
      borderCol = "#23252E";
    }

    const interactive = Boolean(this.$listeners?.click);
    const on: Record<string, any> = {};
    if (interactive) {
      on.touchstart = () => {
        this.pressed = true;
      };
      on.touchend = () => {
        this.pressed = false;
      };
      on.touchcancel = () => {
        this.pressed = false;
      };
      on.click = (e: any) => this.$emit("click", e);
    }

    const dynStyle: Record<string, string> = {
      backgroundColor: bg,
      borderWidth: borderW,
      borderColor: borderCol,
    };
    if (this.width) dynStyle.width = this.width;
    if (this.height) dynStyle.height = this.height;

    return h("div", { staticClass: ["card"], style: dynStyle, on }, this.$slots.default || []);
  },
};

/**
 * Material 3 Common Button (`"filled" | "tonal" | "outlined" | "text" | "danger"`).
 * Stadium pill shape (`999spx`), M3 `labelLarge` typography, and pressed state layer.
 */
export const MdButton = {
  name: "MdButton",
  props: {
    label: { type: String, default: "" },
    icon: { type: String, default: "" },
    variant: { type: String, default: "filled" }, // "filled" | "tonal" | "outlined" | "text" | "danger" | "primary" | "secondary"
    disabled: { type: Boolean, default: false },
  },
  data() {
    return { pressed: false };
  },
  style: {
    btn: {
      height: "36spx",
      paddingLeft: "18spx",
      paddingRight: "18spx",
      borderRadius: MdShape.full,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      columnGap: "6spx",
    },
    txt: {
      fontSize: "14spx",
      fontWeight: "bold",
      textAlign: "center",
      maxLines: 1,
    },
  },
  render(this: any, h: CreateElementFn) {
    const c = useMdColors();
    const v = this.variant === "primary" ? "filled" : this.variant === "secondary" ? "tonal" : this.variant;

    let bg = c.primary;
    let fg = c.onPrimary;
    let bw = "0px";
    let bc = "transparent";

    if (this.disabled) {
      bg = v === "outlined" || v === "text" ? "transparent" : c.disabledContainer;
      fg = c.onDisabled;
      if (v === "outlined") {
        bw = "1px";
        bc = c.disabledContainer;
      }
    } else if (v === "tonal") {
      bg = c.secondaryContainer;
      fg = c.onSecondaryContainer;
    } else if (v === "outlined") {
      bg = this.pressed ? c.surfaceContainerHigh : "transparent";
      fg = c.primary;
      bw = "1px";
      bc = c.outline;
    } else if (v === "text") {
      bg = this.pressed ? c.surfaceContainerHigh : "transparent";
      fg = c.primary;
    } else if (v === "danger") {
      bg = c.errorContainer;
      fg = c.onErrorContainer;
    } else {
      bg = c.primary;
      fg = c.onPrimary;
    }

    const on: Record<string, any> = {};
    if (!this.disabled) {
      on.touchstart = () => {
        this.pressed = true;
      };
      on.touchend = () => {
        this.pressed = false;
      };
      on.touchcancel = () => {
        this.pressed = false;
      };
      on.click = (e: any) => this.$emit("click", e);
    }

    const content: any[] = [];
    if (this.icon) {
      const iconTone = !this.disabled && v === "filled" ? "dark" : this.disabled ? "muted" : "light";
      content.push(renderIconOrGlyph(h, this.icon, "16spx", iconTone, fg));
    }
    content.push(h("text", { staticClass: ["txt"], style: { color: fg } }, [this.label]));

    return h(
      "div",
      {
        staticClass: ["btn"],
        style: {
          backgroundColor: bg,
          borderWidth: bw,
          borderColor: bc,
          opacity: !this.disabled && this.pressed ? 0.86 : 1,
        },
        on,
      },
      content
    );
  },
};

/**
 * Material 3 Circular Icon Button (`36spx`).
 */
export const MdIconButton = {
  name: "MdIconButton",
  props: {
    icon: { type: String, default: "•" },
    variant: { type: String, default: "standard" }, // "standard" | "filled" | "tonal" | "outlined"
  },
  style: {
    circle: {
      width: "36spx",
      height: "36spx",
      borderRadius: MdShape.full,
      alignItems: "center",
      justifyContent: "center",
    },
    glyph: {
      fontSize: "16spx",
      fontWeight: "bold",
      textAlign: "center",
    },
  },
  render(this: any, h: CreateElementFn) {
    const c = useMdColors();
    let bg = "transparent";
    let fg = c.onSurfaceVariant;
    let bw = "0px";
    let bc = "transparent";

    if (this.variant === "filled") {
      bg = c.primary;
      fg = c.onPrimary;
    } else if (this.variant === "tonal") {
      bg = c.secondaryContainer;
      fg = c.onSecondaryContainer;
    } else if (this.variant === "outlined") {
      bw = "1px";
      bc = c.outlineVariant;
      fg = c.onSurfaceVariant;
    }

    return h(
      "div",
      {
        staticClass: ["circle"],
        style: { backgroundColor: bg, borderWidth: bw, borderColor: bc },
        on: { click: (e: any) => this.$emit("click", e) },
      },
      [renderIconOrGlyph(h, this.icon, "18spx", this.variant === "filled" ? "dark" : "light", fg)]
    );
  },
};

/**
 * Material 3 Assist / Filter Chip (`8spx` M3 small corner radius).
 */
export const MdChip = {
  name: "MdChip",
  props: {
    label: { type: String, default: "" },
    selected: { type: Boolean, default: false },
    tone: { type: String, default: "" }, // optional semantic override: "primary" | "tertiary" | "error"
  },
  style: {
    chip: {
      height: "28spx",
      paddingLeft: "11spx",
      paddingRight: "11spx",
      borderRadius: MdShape.small,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },
    txt: {
      fontSize: "12spx",
      fontWeight: "bold",
      maxLines: 1,
    },
  },
  render(this: any, h: CreateElementFn) {
    const c = useMdColors();
    let bg = "transparent";
    let fg = c.onSurfaceVariant;
    let bw = "1px";
    let bc = c.outlineVariant;

    if (this.selected || this.tone === "blue" || this.tone === "primary") {
      bg = c.secondaryContainer;
      fg = c.onSecondaryContainer;
      bw = "0px";
      bc = "transparent";
    } else if (this.tone === "green" || this.tone === "tertiary") {
      bg = c.tertiaryContainer;
      fg = c.onTertiaryContainer;
      bw = "0px";
    } else if (this.tone === "amber" || this.tone === "error") {
      bg = c.primaryContainer;
      fg = c.onPrimaryContainer;
      bw = "0px";
    }

    const on: Record<string, any> = {};
    if (this.$listeners?.click) {
      on.click = (e: any) => this.$emit("click", e);
    }

    const children: any[] = [];
    if (this.selected) {
      children.push(renderIconOrGlyph(h, "md:check", "14spx", "light", fg));
    }
    children.push(h("text", { staticClass: ["txt"], style: { color: fg } }, [this.label]));
    return h(
      "div",
      {
        staticClass: ["chip"],
        style: { backgroundColor: bg, borderWidth: bw, borderColor: bc, columnGap: "4spx" },
        on,
      },
      children
    );
  },
};

/**
 * Authentic Material 3 Switch (`48spx × 28spx` stadium track with expanding thumb).
 */
export const MdSwitch = {
  name: "MdSwitch",
  props: {
    checked: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
  },
  style: {
    track: {
      width: "48spx",
      height: "28spx",
      borderRadius: MdShape.full,
      flexDirection: "row",
      alignItems: "center",
      paddingLeft: "4spx",
      paddingRight: "4spx",
    },
    thumbOff: {
      width: "16spx",
      height: "16spx",
      borderRadius: MdShape.full,
      marginLeft: "2spx",
    },
    thumbOn: {
      width: "20spx",
      height: "20spx",
      borderRadius: MdShape.full,
    },
  },
  render(this: any, h: CreateElementFn) {
    const c = useMdColors();
    const isOn = Boolean(this.checked);
    const trackStyle: Record<string, string | number> = {
      backgroundColor: isOn ? c.primary : c.surfaceContainerHighest,
      borderWidth: isOn ? "0px" : "2px",
      borderColor: isOn ? "transparent" : c.outline,
      justifyContent: isOn ? "flex-end" : "flex-start",
      opacity: this.disabled ? 0.45 : 1,
    };
    const thumbColor = isOn ? c.onPrimary : c.outline;

    const on: Record<string, any> = {};
    if (!this.disabled) {
      on.click = (e: any) => {
        if (e?.stopPropagation) e.stopPropagation();
        this.$emit("change", !isOn);
        this.$emit("input", !isOn);
      };
    }

    return h("div", { staticClass: ["track"], style: trackStyle, on }, [
      h("div", {
        staticClass: [isOn ? "thumbOn" : "thumbOff"],
        style: { backgroundColor: thumbColor },
      }),
    ]);
  },
};

/**
 * Material 3 List Item (`52spx` two-line capable row for settings, history, and menus).
 */
export const MdListItem = {
  name: "MdListItem",
  props: {
    headline: { type: String, default: "" },
    supportingText: { type: String, default: "" },
    trailingText: { type: String, default: "" },
    divider: { type: Boolean, default: false },
  },
  data() {
    return { pressed: false };
  },
  style: {
    row: {
      width: "100%",
      minHeight: "52spx",
      paddingLeft: "14spx",
      paddingRight: "14spx",
      paddingTop: "8spx",
      paddingBottom: "8spx",
      borderRadius: MdShape.medium,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      columnGap: "12spx",
    },
    leftWrap: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      columnGap: "12spx",
    },
    textCol: {
      flex: 1,
      flexDirection: "column",
      rowGap: "2spx",
    },
    headlineTxt: {
      fontSize: "15spx",
      fontWeight: "bold",
      maxLines: 1,
    },
    supportTxt: {
      fontSize: "12spx",
      maxLines: 1,
    },
    trailingWrap: {
      flexDirection: "row",
      alignItems: "center",
      columnGap: "8spx",
    },
    trailingTxt: {
      fontSize: "13spx",
      fontWeight: "bold",
      maxLines: 1,
    },
  },
  render(this: any, h: CreateElementFn) {
    const c = useMdColors();
    const interactive = Boolean(this.$listeners?.click);
    const on: Record<string, any> = {};
    if (interactive) {
      on.touchstart = () => {
        this.pressed = true;
      };
      on.touchend = () => {
        this.pressed = false;
      };
      on.touchcancel = () => {
        this.pressed = false;
      };
      on.click = (e: any) => this.$emit("click", e);
    }

    const textNodes: any[] = [
      h("text", { staticClass: ["headlineTxt"], style: { color: c.onSurface } }, [this.headline]),
    ];
    if (this.supportingText) {
      textNodes.push(
        h(
          "text",
          { staticClass: ["supportTxt"], style: { color: c.onSurfaceVariant } },
          [this.supportingText]
        )
      );
    }

    const leftChildren: any[] = [...resolveSlotNodes(this, "leading")];
    leftChildren.push(h("div", { staticClass: ["textCol"] }, textNodes));

    const rightChildren: any[] = [];
    if (this.trailingText) {
      rightChildren.push(
        h("text", { staticClass: ["trailingTxt"], style: { color: c.primary } }, [this.trailingText])
      );
    }
    rightChildren.push(...resolveSlotNodes(this, "trailing"));
    rightChildren.push(...resolveSlotNodes(this, "default"));

    return h(
      "div",
      {
        staticClass: ["row"],
        style: {
          backgroundColor: this.pressed ? c.surfaceContainerHigh : c.surfaceContainerLow,
          borderBottomWidth: this.divider ? "1px" : "0px",
          borderColor: c.outlineVariant,
        },
        on,
      },
      [
        h("div", { staticClass: ["leftWrap"] }, leftChildren),
        h("div", { staticClass: ["trailingWrap"] }, rightChildren),
      ]
    );
  },
};

/**
 * Material 3 Linear Progress Indicator (`6spx` pill track).
 */
export const MdLinearProgress = {
  name: "MdLinearProgress",
  props: {
    value: { type: Number, default: 0 }, // 0..100
  },
  style: {
    track: {
      width: "100%",
      height: "6spx",
      borderRadius: MdShape.full,
      overflow: "hidden",
      flexDirection: "row",
    },
    fill: {
      height: "100%",
      borderRadius: MdShape.full,
    },
  },
  render(this: any, h: CreateElementFn) {
    const c = useMdColors();
    const pct = Math.max(0, Math.min(100, Number(this.value) || 0));
    return h(
      "div",
      { staticClass: ["track"], style: { backgroundColor: c.secondaryContainer } },
      [
        h("div", {
          staticClass: ["fill"],
          style: { width: `${pct}%`, backgroundColor: c.primary },
        }),
      ]
    );
  },
};

/**
 * Material 3 Divider (`1px` `outlineVariant`).
 */
export const MdDivider = {
  name: "MdDivider",
  props: {
    vertical: { type: Boolean, default: false },
  },
  render(this: any, h: CreateElementFn) {
    const c = useMdColors();
    return h("div", {
      style: this.vertical
        ? { width: "1px", height: "100%", backgroundColor: c.outlineVariant }
        : { width: "100%", height: "1px", backgroundColor: c.outlineVariant },
    });
  },
};

/**
 * Material 3 Strip Scroller.
 */
export const MdScroller = {
  name: "MdScroller",
  props: {
    direction: { type: String, default: "horizontal" },
  },
  style: {
    hScroll: {
      flex: 1,
      width: "100%",
      flexDirection: "row",
      columnGap: "12spx",
    },
    vScroll: {
      flex: 1,
      width: "100%",
      flexDirection: "column",
      rowGap: "8spx",
    },
  },
  render(this: any, h: CreateElementFn) {
    const isH = this.direction !== "vertical";
    return h(
      "scroller",
      {
        staticClass: [isH ? "hScroll" : "vScroll"],
        attrs: { scrollDirection: isH ? "horizontal" : "vertical" },
      },
      this.$slots.default || []
    );
  },
};

// Backwards-compatible Strip* aliases
export const StripPage = MdScaffold;
export const StripTopBar = MdTopAppBar;
export const StripCard = MdCard;
export const StripButton = MdButton;
export const StripPill = MdChip;
export const StripScroller = MdScroller;
