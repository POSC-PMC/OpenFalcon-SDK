# OpenFalcon SDK

Official TypeScript SDK, pure-black Strip-UI library, Vite `.vue` SFC compiler, dual-entry `.amr` packager, and multi-device desktop simulator CLI for [OpenFalcon](https://github.com/POSC-PMC/OpenFalcon) & [OpenPenOS](https://github.com/POSC-PMC/OpenPenOS).

## Workspace Packages

| Package | Description |
| :--- | :--- |
| `@openfalcon/types` | TypeScript declarations for OpenFalcon runtime capabilities, virtual storage URIs (`app://`, `data://`, `tmp://`, `shared://`), `manifest.json` v2 schema, and native C modules. |
| `@openfalcon/sdk` | Unified Promise-based APIs (`runtime`, `fs`, `kv` + `definePageState` across 128 MB Lite / 1 GB Pro tiers, `net`, `ai`, `device`, `defineApp`, `definePage`). |
| `@openfalcon/ui` | Material Design 3 Pure-Black (`#000000`) strip-display component library (`MdScaffold`, `MdNavRail`, `MdTopAppBar`, `MdCard`, `MdButton`, `MdIconButton`, `MdChip`, `MdSwitch`, `MdListItem`, `MdLinearProgress`, `MdDivider`, `MdScroller`, `MdIcon`) powered by Google's `@material/material-color-utilities` HCT dynamic color engine and `240spx` units. |
| `@openfalcon/vite-plugin` | Compiles `.vue` Single-File Components (`<template>` + `<script lang="ts">` + `<style>`), extracts on-demand Google Material Symbols into `assets/md-icons/`, tree-shakes HCT color math, injects the `BC_VERSION=1` stock fallback stub (`请先安装 OpenFalcon`), and packages universal `.amr` archives. |
| `@openfalcon/cli` (`falcon`) | Multi-device simulator launcher (`r3` `640×172`, `x3s` `800×254`, `x7pro` `936×280`, `p5` `960×280`), `.amr` builder, and UI capture/touch inspection helper. |
| `templates/starter-strip-app` | Starter application written with TypeScript, `.vue` SFCs, `spx` responsive layout, `@openfalcon/sdk`, and `@openfalcon/ui`. |

## Quick Start

```bash
# 1. Install dependencies & build all SDK packages
pnpm install
pnpm build

# 2. Build the starter template into a dual-entry .amr package
pnpm build:template

# 3. Preview in OpenFalcon Host simulator under any hardware profile (r3 | x3s | p5 | x7pro)
npx falcon dev --cwd templates/starter-strip-app --profile r3
```

## License

MIT License.
