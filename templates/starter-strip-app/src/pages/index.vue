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

    <!-- Tab 1: UI Showcase (MdBadge, MdTextField, MdPromptBar, MdDialog, MdEmptyState) -->
    <MdScroller v-if="activeTab === 'home'" key="home" direction="horizontal">
      <MdCard variant="tonal" :active="true" width="244spx">
        <div class="cardHead">
          <div class="titleRowBetween">
            <div class="titleRow">
              <MdIcon name="translate" size="18spx" />
              <text class="cardTitle">Strip UI v0.3</text>
            </div>
            <MdBadge :count="count" tone="primary" />
          </div>
          <text class="cardSub">240spx 基准 · 弹窗高度适配 R3/P5</text>
          <MdLinearProgress :value="progressPct" />
        </div>
        <div class="btnRow">
          <MdButton
            :label="'计数 ' + count"
            icon="md:add"
            variant="filled"
            @click="increment"
          />
          <MdButton
            label="弹窗"
            variant="tonal"
            @click="dialogOpen = true"
          />
        </div>
      </MdCard>

      <MdCard variant="elevated" width="286spx">
        <div class="cardHead">
          <MdTextField
            :value="textInput"
            placeholder="点此调用 Promise IME"
            @input="onTextFieldInput"
          />
          <MdPromptBar
            :value="promptText"
            placeholder="指令 / 提问..."
            :showMic="true"
            :showScan="true"
            @input="onPromptInput"
            @submit="onPromptSubmit"
            @mic="onPromptMic"
            @scan="onPromptScan"
          />
        </div>
      </MdCard>

      <MdCard variant="outlined" width="236spx">
        <MdEmptyState
          title="空状态组件"
          :subtitle="emptyTip"
          actionText="点按响应"
          :compact="true"
          @action="onEmptyAction"
        />
      </MdCard>
    </MdScroller>

    <!-- Tab 2: Live On-Device SDK v0.3.0 Capabilities -->
    <MdScroller v-else-if="activeTab === 'lab'" key="lab" direction="horizontal">
      <MdCard variant="tonal" width="256spx">
        <div class="cardHead">
          <div class="titleRow">
            <MdIcon name="memory" size="18spx" />
            <text class="cardTitle">SQLite · Crypto · ZIP</text>
          </div>
          <text class="cardSub3">{{ labSummary }}</text>
        </div>
        <MdButton
          label="运行真机自检"
          icon="md:check"
          variant="filled"
          @click="runLocalLab"
        />
      </MdCard>

      <MdCard variant="elevated" width="290spx">
        <div class="cardHead">
          <MdCodeView
            filename="demo.ts"
            :code="sampleCode"
            maxHeight="76spx"
            @copy="onCodeCopied"
          />
        </div>
        <MdButton
          label="读剪贴板"
          icon="md:content-copy"
          variant="tonal"
          @click="readClipboard"
        />
      </MdCard>

      <MdCard variant="outlined" width="256spx">
        <div class="cardHead">
          <div class="titleRowBetween">
            <text class="cardTitle">屏幕常亮锁</text>
            <MdSwitch :checked="keepScreenOn" @change="toggleWakeLock" />
          </div>
          <text class="cardSub">{{ devStatus }}</text>
        </div>
        <div class="btnRow">
          <MdButton label="DOM检查" variant="tonal" @click="runDomInspect" />
          <MdButton label="截屏" variant="outlined" @click="runCapture" />
        </div>
      </MdCard>
    </MdScroller>

    <!-- Tab 3: Theme + Hardware & Memory Introspection -->
    <MdScroller v-else key="sys" direction="vertical">
      <div class="chipBar">
        <MdChip
          label="Pixel 蓝"
          :selected="paletteKey === 'googleBlue'"
          @click="applyPreset('googleBlue')"
        />
        <MdChip
          label="M3 紫"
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
          label="珊瑚粉"
          :selected="paletteKey === 'coralSeed'"
          @click="applyCustomSeed"
        />
      </div>

      <MdListItem
        headline="高对比度纯黑基底 (#000000)"
        supportingText="无缝融合词典笔窄边框"
      >
        <template #leading>
          <MdIcon name="contrast" size="20spx" />
        </template>
        <template #trailing>
          <MdSwitch :checked="pureBlackOn" @change="togglePureBlack" />
        </template>
      </MdListItem>

      <MdListItem
        :headline="deviceTitle"
        :supportingText="runtimeDesc"
        :trailingText="capCountText"
      >
        <template #leading>
          <MdIcon name="tune" size="20spx" />
        </template>
      </MdListItem>

      <MdListItem
        headline="内存与存储状态"
        :supportingText="memSummary"
        :trailingText="storageFreeText"
      >
        <template #leading>
          <MdIcon name="folder" size="20spx" />
        </template>
      </MdListItem>

      <MdListItem
        headline="握笔翻转与笔尖扫描"
        :supportingText="lastScan"
        :trailingText="leftHandDesc"
      >
        <template #leading>
          <MdIcon name="screen-rotation" size="20spx" />
        </template>
      </MdListItem>
    </MdScroller>

    <MdDialog
      :visible="dialogOpen"
      title="OpenFalcon v0.3.0"
      :message="'当前运行时 ' + runtimeVer + ' (API ' + apiLevel + ') · 已集成 SQLite / SSE / ZIP / Crypto / WakeLock / Strip UI'"
      confirmText="好的"
      cancelText="关闭"
      @confirm="onDialogConfirm"
      @cancel="dialogOpen = false"
      @close="dialogOpen = false"
    />
  </MdScaffold>
</template>

<script lang="ts">
import {
  captureViewport,
  definePage,
  definePageState,
  getCapabilities,
  getClipboardText,
  getMemoryInfo,
  getRuntimeInfo,
  getStorageSpace,
  hasCapability,
  inspectAppDom,
  isKeepScreenOn,
  listZip,
  mkdirSync,
  onScanResult,
  openDatabase,
  packDir,
  sha256,
  setKeepScreenOn,
  statSync,
  toast,
  writeTextSync,
} from "@openfalcon/sdk";
import {
  MdBadge,
  MdButton,
  MdCard,
  MdChip,
  MdCodeView,
  MdDialog,
  MdEmptyState,
  MdIcon,
  MdLinearProgress,
  MdListItem,
  MdNavRail,
  MdPromptBar,
  MdScaffold,
  MdScroller,
  MdSwitch,
  MdTextField,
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
    MdBadge,
    MdTextField,
    MdPromptBar,
    MdCodeView,
    MdDialog,
    MdEmptyState,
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
        { key: "home", icon: "md:dashboard", label: "组件" },
        { key: "lab", icon: "md:tune", label: "能力" },
        { key: "sys", icon: "md:memory", label: "系统" },
      ],
      activeTab: restored.activeTab,
      paletteKey: restored.paletteKey,
      pureBlackOn: restored.pureBlackOn,
      count: restored.count,
      modelBadge: rt.shortModel,
      deviceTitle: rt.deviceModel,
      runtimeVer: rt.version,
      apiLevel: rt.apiLevel,
      runtimeDesc: `OpenFalcon ${rt.version} · ${rt.renderer}`,
      capCountText: `${getCapabilities().length} caps`,
      isLite: rt.tier === "lite",
      tierLabel: `${rt.tier.toUpperCase()} · API ${rt.apiLevel}`,
      resolutionLabel: `${rt.screenWidth}×${rt.screenHeight}`,
      leftHandDesc: hasCapability("hand.left") ? "左/右手翻转" : "固定方向",
      lastScan: "按下笔头即可触发端侧 OCR",
      textInput: "",
      promptText: "",
      emptyTip: "点击下方按钮验证事件回调",
      dialogOpen: false,
      keepScreenOn: isKeepScreenOn(),
      labSummary: "点击按钮在本地运行事务/哈希/ZIP 验证",
      devStatus: "切换常亮或自检 DOM / 截屏",
      sampleCode: "import { sha256, openDatabase } from '@openfalcon/sdk';\nconst digest = sha256('OpenFalcon');\nconsole.log(digest.slice(0, 12));",
      memSummary: "正在读取...",
      storageFreeText: "-- MB",
      offScan: null as null | (() => void),
    };
  },
  computed: {
    tabTitle(): string {
      if (this.activeTab === "lab") return "SDK v0.3 能力实验室";
      if (this.activeTab === "sys") return "系统与硬件自省";
      return "OpenFalcon M3";
    },
    progressPct(): number {
      return Math.min(100, (this.count % 10) * 10 + 10);
    },
  },
  mounted() {
    this.refreshSysStats();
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
    refreshSysStats() {
      const mem = getMemoryInfo();
      if (mem) {
        const heapMb = (mem.jsHeapUsedBytes / (1024 * 1024)).toFixed(1);
        const rssMb = (mem.processRssBytes / (1024 * 1024)).toFixed(1);
        this.memSummary = `JS堆 ${heapMb}MB · RSS ${rssMb}MB · RAM ${mem.deviceRamMb}MB`;
      }
      const sp = getStorageSpace("data://");
      if (sp) {
        const freeMb = Math.round(sp.availableBytes / (1024 * 1024));
        this.storageFreeText = `剩余 ${freeMb}MB`;
      }
    },
    switchTab(key: string) {
      this.activeTab = key;
      if (key === "sys") this.refreshSysStats();
      this.persist();
    },
    increment() {
      this.count += 1;
      this.persist();
    },
    onTextFieldInput(val: string) {
      this.textInput = val;
      if (val) toast(`已输入: ${val}`);
    },
    onPromptInput(val: string) {
      this.promptText = val;
    },
    onPromptSubmit(val: string) {
      toast(`发送指令: ${val}`);
      this.promptText = "";
    },
    onPromptMic() {
      toast("点击了语音按钮 (mic)");
    },
    onPromptScan() {
      toast("请按笔头触发扫描");
    },
    onEmptyAction() {
      this.emptyTip = `已触发 @action (${new Date().toLocaleTimeString()})`;
      toast("MdEmptyState 回调成功");
    },
    onDialogConfirm() {
      this.dialogOpen = false;
      toast("已确认 MdDialog");
    },
    async runLocalLab() {
      const t0 = (globalThis as any).performance?.now?.() ?? Date.now();
      try {
        const db = openDatabase("data://starter_v2.db");
        db.exec("CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, body TEXT, hash TEXT);");
        const digest = sha256("OpenFalcon-v0.3-" + this.count) as string;
        db.transaction((tx) => {
          tx.run("INSERT INTO notes (body, hash) VALUES (?, ?)", [`note-${this.count}`, digest]);
        });
        const rows = db.all("SELECT id FROM notes");
        db.close();

        mkdirSync("tmp://lab_pack", true);
        writeTextSync("tmp://lab_pack/hash.txt", digest);
        const zipRes = await packDir("tmp://lab_pack", "tmp://lab_pack.zip");
        const entries = await listZip("tmp://lab_pack.zip");
        const ms = Math.round(((globalThis as any).performance?.now?.() ?? Date.now()) - t0);
        this.labSummary = `DB ${rows.length} 行 · SHA256 ${digest.slice(0, 8)} · ZIP ${entries.length}项/${zipRes.bytesWritten}B (${ms}ms)`;
        toast("SQLite + Crypto + ZIP 通过");
      } catch (err: any) {
        this.labSummary = `失败: ${err?.message ?? err}`;
      }
    },
    onCodeCopied() {
      toast("代码已写入系统剪贴板");
    },
    async readClipboard() {
      const txt = await getClipboardText();
      toast(txt ? `剪贴板(${txt.length}字): ${txt.slice(0, 24)}` : "剪贴板为空");
    },
    toggleWakeLock(val: boolean) {
      const ok = setKeepScreenOn(val);
      this.keepScreenOn = isKeepScreenOn();
      this.devStatus = ok ? (this.keepScreenOn ? "常亮锁已开启" : "常亮锁已关闭") : "常亮锁调用失败";
      toast(this.devStatus);
    },
    runDomInspect() {
      const rep = inspectAppDom();
      if (!rep || rep.error) {
        this.devStatus = rep?.error ?? "DOM自检失败";
        return;
      }
      const ov = rep.overflowNodes?.length ?? 0;
      this.devStatus = `视口 ${rep.screenWidth}×${rep.screenHeight} · 越界节点 ${ov}`;
      toast(this.devStatus);
    },
    runCapture() {
      const cap = captureViewport("data://starter_shot.png");
      if (!cap.ok) {
        this.devStatus = `截屏失败: ${cap.error ?? "unknown"}`;
        return;
      }
      const st = statSync("data://starter_shot.png");
      this.devStatus = `已保存 shot.png (${st ? st.size : 0} B)`;
      toast(this.devStatus);
    },
    applyPreset(name: MdPaletteName) {
      this.paletteKey = name;
      if (this.pureBlackOn) setMdPalette(name);
      else setMdSeedColor(SEED_MAP[name], { name, pureBlack: false });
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
  row-gap: 6spx;
}
.titleRow {
  flex-direction: row;
  align-items: center;
  column-gap: 6spx;
}
.titleRowBetween {
  width: 100%;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}
.btnRow {
  width: 100%;
  flex-direction: row;
  align-items: center;
  column-gap: 6spx;
}
.cardTitle {
  font-size: 15spx;
  font-weight: bold;
  color: #e6e8ee;
  max-lines: 1;
}
.cardSub {
  font-size: 12spx;
  color: #c4c6d0;
  max-lines: 2;
}
.cardSub3 {
  font-size: 12spx;
  color: #c4c6d0;
  max-lines: 3;
}
.chipBar {
  flex-direction: row;
  flex-wrap: wrap;
  column-gap: 8spx;
  row-gap: 8spx;
  margin-bottom: 4spx;
}
</style>
