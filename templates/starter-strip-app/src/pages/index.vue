<template>
  <StripPage>
    <StripTopBar title="OpenFalcon SDK" :subtitle="modelBadge" :showBack="true">
      <StripPill :label="tierLabel" :tone="isLite ? 'amber' : 'green'" />
      <StripPill :label="resolutionLabel" tone="blue" />
    </StripTopBar>

    <StripScroller direction="horizontal">
      <StripCard :active="true" width="240spx">
        <div class="cardHeader">
          <text class="cardTitle">跨机型弹性视口</text>
          <text class="cardDesc">240spx 高度基准自动适配 172px~280px 条形屏</text>
        </div>
        <StripButton :label="'计数: ' + count" variant="primary" @click="increment" />
      </StripCard>

      <StripCard width="240spx">
        <div class="cardHeader">
          <text class="cardTitle">虚拟存储协议</text>
          <text class="cardDesc">{{ storageStatus }}</text>
        </div>
        <StripButton label="写入 data://" variant="secondary" @click="saveNote" />
      </StripCard>

      <StripCard width="240spx">
        <div class="cardHeader">
          <text class="cardTitle">笔尖扫描监听</text>
          <text class="cardDesc">{{ lastScan }}</text>
        </div>
        <StripPill :label="leftHandSupport" tone="neutral" />
      </StripCard>
    </StripScroller>
  </StripPage>
</template>

<script lang="ts">
import {
  definePage,
  definePageState,
  getRuntimeInfo,
  hasCapability,
  onScanResult,
  readTextSync,
  toast,
  writeTextSync,
} from "@openfalcon/sdk";
import { StripButton, StripCard, StripPage, StripPill, StripScroller, StripTopBar } from "@openfalcon/ui";

const pageState = definePageState("starter-index", { count: 0 });

export default definePage({
  name: "StarterIndexPage",
  components: {
    StripPage,
    StripTopBar,
    StripScroller,
    StripCard,
    StripPill,
    StripButton,
  },
  data() {
    const rt = getRuntimeInfo();
    const restored = pageState.load();
    return {
      count: restored.count,
      modelBadge: rt.shortModel,
      isLite: rt.tier === "lite",
      tierLabel: rt.tier.toUpperCase() + " · API " + rt.apiLevel,
      resolutionLabel: rt.screenWidth + "×" + rt.screenHeight,
      leftHandSupport: hasCapability("hand.left") ? "支持左右手翻转" : "固定握持方向",
      storageStatus: "点击测试虚拟 URI 读写",
      lastScan: "按下笔头即可接收 OCR 结果",
      offScan: null as null | (() => void),
    };
  },
  mounted() {
    this.offScan = onScanResult((ev) => {
      if (ev.text) {
        this.lastScan = ev.text;
      }
    });
  },
  onHide() {
    pageState.save({ count: this.count });
  },
  beforeDestroy() {
    pageState.save({ count: this.count });
    if (this.offScan) this.offScan();
  },
  methods: {
    increment() {
      this.count += 1;
      pageState.save({ count: this.count });
    },
    saveNote() {
      const ok = writeTextSync("data://hello.txt", "OpenFalcon SDK #" + this.count);
      if (ok) {
        this.storageStatus = "已读回: " + readTextSync("data://hello.txt");
        toast("已保存至 data://hello.txt");
      }
    },
  },
});
</script>

<style>
.cardHeader {
  flex-direction: column;
  row-gap: 6spx;
}
.cardTitle {
  font-size: 17spx;
  font-weight: bold;
  color: #f5f5f7;
  max-lines: 1;
}
.cardDesc {
  font-size: 13spx;
  color: #8e8e98;
  max-lines: 2;
}
</style>
