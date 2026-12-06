<template>
  <MdScaffold>
    <template #rail>
      <MdNavRail
        :items="navItems"
        :activeKey="activeTab"
        :showBack="true"
        @change="switchTab"
      />
    </template>

    <MdTopAppBar :title="tabTitle" :subtitle="modelBadge">
      <MdChip :label="tierLabel" :tone="isLite ? 'amber' : 'primary'" />
      <MdChip :label="resolutionLabel" />
    </MdTopAppBar>

    <!-- Tab 1: M3 Cards, Buttons & Progress -->
    <MdScroller v-if="activeTab === 'home'" key="home" direction="horizontal">
      <MdCard variant="tonal" :active="true" width="236spx">
        <div class="cardHead">
          <div class="titleRow">
            <MdIcon name="translate" size="18spx" />
            <text class="cardTitle">Material 3 条形屏</text>
          </div>
          <text class="cardSub">240spx 等高基准 · 纯黑 Tonal 层级</text>
          <MdLinearProgress :value="progressPct" />
        </div>
        <MdButton
          :label="'计数 ' + count"
          icon="md:add"
          variant="filled"
          @click="increment"
        />
      </MdCard>

      <MdCard variant="elevated" width="236spx">
        <div class="cardHead">
          <div class="titleRow">
            <MdIcon name="folder" size="18spx" />
            <text class="cardTitle">虚拟存储协议</text>
          </div>
          <text class="cardSub">{{ storageStatus }}</text>
        </div>
        <MdButton
          label="写入 data://"
          icon="md:save"
          variant="tonal"
          @click="saveNote"
        />
      </MdCard>

      <MdCard variant="outlined" width="236spx">
        <div class="cardHead">
          <div class="titleRow">
            <MdIcon name="document-scanner" size="18spx" />
            <text class="cardTitle">笔尖扫描监听</text>
          </div>
          <text class="cardSub">{{ lastScan }}</text>
        </div>
        <MdButton label="测试提示" variant="outlined" @click="pingToast" />
      </MdCard>
    </MdScroller>

    <!-- Tab 2: Live Google HCT Dynamic Theme & M3 Switch -->
    <MdScroller v-else-if="activeTab === 'theme'" key="theme" direction="vertical">
      <div class="chipBar">
        <MdChip
          label="Pixel 蓝"
          :selected="paletteKey === 'googleBlue'"
          @click="applyPreset('googleBlue')"
        />
        <MdChip
          label="M3 基准紫"
          :selected="paletteKey === 'baselinePurple'"
          @click="applyPreset('baselinePurple')"
        />
        <MdChip
          label="翡翠青"
          :selected="paletteKey === 'emeraldTeal'"
          @click="applyPreset('emeraldTeal')"
        />
        <MdChip
          label="琥珀金"
          :selected="paletteKey === 'warmAmber'"
          @click="applyPreset('warmAmber')"
        />
        <MdChip
          label="珊瑚粉 HCT"
          :selected="paletteKey === 'coralSeed'"
          @click="applyCustomSeed"
        />
      </div>

      <MdListItem
        headline="高对比度纯黑基底 (#000000)"
        supportingText="无缝融合词典笔窄边框，省电且消除边缘割裂"
      >
        <template #leading>
          <MdIcon name="contrast" size="20spx" />
        </template>
        <template #trailing>
          <MdSwitch :checked="pureBlackOn" @change="togglePureBlack" />
        </template>
      </MdListItem>
    </MdScroller>

    <!-- Tab 3: Hardware & Runtime Introspection -->
    <MdScroller v-else key="sys" direction="vertical">
      <MdListItem
        :headline="deviceTitle"
        :supportingText="'渲染后端: ' + rendererName"
        :trailingText="'JS 堆 ' + heapMB + ' MB'"
      >
        <template #leading>
          <MdIcon name="memory" size="20spx" />
        </template>
      </MdListItem>

      <MdListItem
        headline="握笔翻转能力"
        :supportingText="leftHandDesc"
        :trailingText="bgPolicyText"
      >
        <template #leading>
          <MdIcon name="screen-rotation" size="20spx" />
        </template>
      </MdListItem>
    </MdScroller>
  </MdScaffold>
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
import {
  MdButton,
  MdCard,
  MdChip,
  MdIcon,
  MdLinearProgress,
  MdListItem,
  MdNavRail,
  MdScaffold,
  MdScroller,
  MdSwitch,
  MdTopAppBar,
  setMdPalette,
  setMdSeedColor,
  type MdPaletteName,
} from "@openfalcon/ui";

const pageState = definePageState("starter-m3", {
  activeTab: "home",
  paletteKey: "googleBlue",
  pureBlackOn: true,
  count: 3,
});

const SEED_MAP: Record<string, string> = {
  googleBlue: "#1A73E8",
  baselinePurple: "#6750A4",
  emeraldTeal: "#00897B",
  warmAmber: "#FB8C00",
  coralSeed: "#FF5252",
};

export default definePage({
  name: "StarterM3Page",
  components: {
    MdScaffold,
    MdNavRail,
    MdTopAppBar,
    MdScroller,
    MdCard,
    MdButton,
    MdChip,
    MdIcon,
    MdSwitch,
    MdListItem,
    MdLinearProgress,
  },
  data() {
    const rt = getRuntimeInfo();
    const restored = pageState.load();
    setMdSeedColor(SEED_MAP[restored.paletteKey] ?? "#1A73E8", {
      name: restored.paletteKey,
      pureBlack: restored.pureBlackOn,
    });

    return {
      navItems: [
        { key: "home", icon: "md:dashboard", label: "概览" },
        { key: "theme", icon: "md:palette", label: "主题" },
        { key: "sys", icon: "md:tune", label: "硬件" },
      ],
      activeTab: restored.activeTab,
      paletteKey: restored.paletteKey,
      pureBlackOn: restored.pureBlackOn,
      count: restored.count,
      modelBadge: rt.shortModel,
      deviceTitle: rt.deviceModel,
      rendererName: rt.renderer,
      heapMB: Math.round(rt.jsHeapLimitBytes / (1024 * 1024)),
      bgPolicyText: rt.maxIdleBackgroundApps > 0 ? `常驻 ${rt.maxIdleBackgroundApps} 应用` : "单任务快照",
      isLite: rt.tier === "lite",
      tierLabel: rt.tier.toUpperCase() + " · API " + rt.apiLevel,
      resolutionLabel: rt.screenWidth + "×" + rt.screenHeight,
      leftHandDesc: hasCapability("hand.left") ? "支持左/右手 180° 翻转" : "固定握持方向 (无翻转)",
      storageStatus: "安全映射 app:// · data:// · tmp://",
      lastScan: "按下笔头即可触发端侧 OCR",
      offScan: null as null | (() => void),
    };
  },
  computed: {
    tabTitle(): string {
      if (this.activeTab === "theme") return "Material 3 动态配色";
      if (this.activeTab === "sys") return "硬件能力自省";
      return "OpenFalcon M3";
    },
    progressPct(): number {
      return Math.min(100, (this.count % 10) * 10 + 10);
    },
  },
  mounted() {
    this.offScan = onScanResult((ev) => {
      if (ev.text) this.lastScan = ev.text;
    });
  },
  onHide() {
    this.persist();
  },
  beforeDestroy() {
    this.persist();
    if (this.offScan) this.offScan();
  },
  methods: {
    persist() {
      pageState.save({
        activeTab: this.activeTab,
        paletteKey: this.paletteKey,
        pureBlackOn: this.pureBlackOn,
        count: this.count,
      });
    },
    switchTab(key: string) {
      this.activeTab = key;
      this.persist();
    },
    increment() {
      this.count += 1;
      this.persist();
    },
    saveNote() {
      if (writeTextSync("data://hello.txt", "M3 #" + this.count)) {
        this.storageStatus = "已读回: " + readTextSync("data://hello.txt");
        toast("已写入 data://hello.txt");
      }
    },
    pingToast() {
      toast("Material 3 Strip UI · " + this.resolutionLabel);
    },
    applyPreset(name: MdPaletteName) {
      this.paletteKey = name;
      if (this.pureBlackOn) {
        setMdPalette(name);
      } else {
        setMdSeedColor(SEED_MAP[name], { name, pureBlack: false });
      }
      this.persist();
    },
    applyCustomSeed() {
      this.paletteKey = "coralSeed";
      setMdSeedColor("#FF5252", { name: "coralSeed", pureBlack: this.pureBlackOn });
      this.persist();
    },
    togglePureBlack(val: boolean) {
      this.pureBlackOn = val;
      const seed = SEED_MAP[this.paletteKey] ?? "#1A73E8";
      setMdSeedColor(seed, { name: this.paletteKey, pureBlack: val });
      this.persist();
    },
  },
});
</script>

<style>
.cardHead {
  flex-direction: column;
  row-gap: 8spx;
}
.titleRow {
  flex-direction: row;
  align-items: center;
  column-gap: 8spx;
}
.cardTitle {
  font-size: 16spx;
  font-weight: bold;
  color: #e6e8ee;
  max-lines: 1;
}
.cardSub {
  font-size: 12spx;
  color: #c4c6d0;
  max-lines: 2;
}
.chipBar {
  flex-direction: row;
  flex-wrap: wrap;
  column-gap: 8spx;
  row-gap: 8spx;
  margin-bottom: 4spx;
}
</style>
