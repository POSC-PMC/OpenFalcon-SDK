// SPDX-License-Identifier: MIT
import { navigateBack } from "@openfalcon/sdk";
import type { CreateElementFn } from "@openfalcon/types";
import { StripColors, StripMetrics } from "./tokens.js";

export const StripPage = {
  name: "StripPage",
  style: {
    pageRoot: {
      width: "100%",
      height: "100%",
      flexDirection: "column",
      backgroundColor: StripColors.bgPureBlack,
      paddingLeft: StripMetrics.pagePaddingX,
      paddingRight: StripMetrics.pagePaddingX,
      paddingTop: StripMetrics.pagePaddingY,
      paddingBottom: StripMetrics.pagePaddingY,
    },
  },
  render(this: any, h: CreateElementFn) {
    return h("div", { staticClass: ["pageRoot"] }, this.$slots.default || []);
  },
};

export const StripTopBar = {
  name: "StripTopBar",
  props: {
    title: { type: String, default: "" },
    subtitle: { type: String, default: "" },
    showBack: { type: Boolean, default: false },
  },
  style: {
    bar: {
      width: "100%",
      height: StripMetrics.topBarHeight,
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
    backBtn: {
      height: "30spx",
      paddingLeft: "12spx",
      paddingRight: "12spx",
      borderRadius: "15spx",
      backgroundColor: StripColors.bgPill,
      borderWidth: "1px",
      borderColor: StripColors.borderSubtle,
      alignItems: "center",
      justifyContent: "center",
    },
    backTxt: {
      fontSize: "14spx",
      fontWeight: "bold",
      color: StripColors.textPrimary,
    },
    titleTxt: {
      fontSize: "20spx",
      fontWeight: "bold",
      color: StripColors.textPrimary,
      maxLines: 1,
    },
    subTxt: {
      fontSize: "13spx",
      color: StripColors.textSecondary,
      maxLines: 1,
    },
    rightRow: {
      flexDirection: "row",
      alignItems: "center",
      columnGap: "8spx",
    },
  },
  methods: {
    handleBack(this: any) {
      if (this.$listeners && typeof this.$listeners.back === "function") {
        this.$emit("back");
      } else {
        navigateBack();
      }
    },
  },
  render(this: any, h: CreateElementFn) {
    const leftItems: any[] = [];
    if (this.showBack) {
      leftItems.push(
        h(
          "div",
          { staticClass: ["backBtn"], on: { click: () => this.handleBack() } },
          [h("text", { staticClass: ["backTxt"] }, ["‹ 返回"])]
        )
      );
    }
    leftItems.push(h("text", { staticClass: ["titleTxt"] }, [this.title]));
    if (this.subtitle) {
      leftItems.push(h("text", { staticClass: ["subTxt"] }, [this.subtitle]));
    }
    return h("div", { staticClass: ["bar"] }, [
      h("div", { staticClass: ["leftRow"] }, leftItems),
      h("div", { staticClass: ["rightRow"] }, this.$slots.right || this.$slots.default || []),
    ]);
  },
};

export const StripCard = {
  name: "StripCard",
  props: {
    active: { type: Boolean, default: false },
    width: { type: String, default: "210spx" },
  },
  style: {
    card: {
      height: "100%",
      padding: "14spx",
      borderRadius: StripMetrics.cardRadius,
      backgroundColor: StripColors.bgSurface,
      borderWidth: "1px",
      borderColor: StripColors.borderSubtle,
      flexDirection: "column",
      justifyContent: "space-between",
    },
    cardActive: {
      height: "100%",
      padding: "14spx",
      borderRadius: StripMetrics.cardRadius,
      backgroundColor: StripColors.bgSurfaceElevated,
      borderWidth: "1px",
      borderColor: StripColors.borderActive,
      flexDirection: "column",
      justifyContent: "space-between",
    },
  },
  render(this: any, h: CreateElementFn) {
    const on: Record<string, any> = {};
    if (this.$listeners?.click) {
      on.click = (e: any) => this.$emit("click", e);
    }
    return h(
      "div",
      {
        staticClass: [this.active ? "cardActive" : "card"],
        style: this.width ? { width: this.width } : undefined,
        on,
      },
      this.$slots.default || []
    );
  },
};

export const StripPill = {
  name: "StripPill",
  props: {
    label: { type: String, default: "" },
    tone: { type: String, default: "neutral" }, // "neutral" | "green" | "blue" | "amber"
  },
  style: {
    pill: {
      height: "26spx",
      paddingLeft: "10spx",
      paddingRight: "10spx",
      borderRadius: StripMetrics.pillRadius,
      backgroundColor: StripColors.bgPill,
      borderWidth: "1px",
      borderColor: StripColors.borderSubtle,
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
    const colorMap: Record<string, string> = {
      neutral: StripColors.textSecondary,
      green: StripColors.accentGreen,
      blue: StripColors.accentBlue,
      amber: StripColors.accentAmber,
    };
    const on: Record<string, any> = {};
    if (this.$listeners?.click) {
      on.click = (e: any) => this.$emit("click", e);
    }
    return h("div", { staticClass: ["pill"], on }, [
      h(
        "text",
        {
          staticClass: ["txt"],
          style: { color: colorMap[this.tone] ?? StripColors.textSecondary },
        },
        [this.label]
      ),
    ]);
  },
};

export const StripButton = {
  name: "StripButton",
  props: {
    label: { type: String, default: "" },
    variant: { type: String, default: "primary" }, // "primary" | "secondary" | "danger"
  },
  style: {
    btn: {
      height: "36spx",
      paddingLeft: "16spx",
      paddingRight: "16spx",
      borderRadius: StripMetrics.buttonRadius,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: "1px",
    },
    txt: {
      fontSize: "14spx",
      fontWeight: "bold",
      color: StripColors.textPrimary,
      textAlign: "center",
      maxLines: 1,
    },
  },
  render(this: any, h: CreateElementFn) {
    const bg =
      this.variant === "primary"
        ? StripColors.accentBlue
        : this.variant === "danger"
          ? "#3a161a"
          : StripColors.bgSurfaceElevated;
    const border =
      this.variant === "primary"
        ? StripColors.accentBlue
        : this.variant === "danger"
          ? StripColors.accentRed
          : StripColors.borderSubtle;
    return h(
      "div",
      {
        staticClass: ["btn"],
        style: { backgroundColor: bg, borderColor: border },
        on: { click: (e: any) => this.$emit("click", e) },
      },
      [h("text", { staticClass: ["txt"] }, [this.label])]
    );
  },
};

export const StripScroller = {
  name: "StripScroller",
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
      rowGap: "10spx",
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
