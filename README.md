# OpenFalcon SDK

Official TypeScript SDK, pure-black Strip-UI library, Vite `.vue` SFC compiler, dual-entry `.amr` packager, and multi-device desktop simulator CLI for [OpenFalcon](https://github.com/POSC-PMC/OpenFalcon) & [OpenPenOS](https://github.com/POSC-PMC/OpenPenOS).

## Workspace Packages

| Package | Description |
| :--- | :--- |
| `@openfalcon/types` | TypeScript declarations for OpenFalcon runtime capabilities, virtual storage URIs (`app://`, `data://`, `tmp://`, `shared://`), `manifest.json` v2 schema, and native C modules. |
| `@openfalcon/sdk` | Unified Promise-based APIs (`runtime`, `fs`, `kv` + `definePageState` across 128 MB Lite / 1 GB Pro tiers, `net`, `ai`, `device`, `defineApp`, `definePage`). |
| `@openfalcon/ui` | Material Design 3 Pure-Black (`#000000`) strip-display component library (`MdScaffold`, `MdNavRail`, `MdTopAppBar`, `MdCard`, `MdButton`, `MdIconButton`, `MdChip`, `MdSwitch`, `MdListItem`, `MdLinearProgress`, `MdDivider`, `MdScroller`, `MdIcon`) powered by Google's `@material/material-color-utilities` HCT dynamic color engine and `240spx` units. |
| `@openfalcon/vite-plugin` | Compiles `.vue` Single-File Components (`<template>` + `<script lang="ts">` + `<style>`), extracts on-demand Google Material Symbols into `assets/md-icons/`, tree-shakes HCT color math, precompiles `of_app/*.js` to QuickJS `BC_VERSION=5` `.js.bin` with `JS_STRIP_DEBUG` when `openfalcon.openSource` is `false`, injects the `BC_VERSION=1` stock fallback stub (`请先安装 OpenFalcon`), and packages universal `.amr` archives. |
| `@openfalcon/cli` (`falcon`) | Project scaffolder (`falcon create` / `falcon init` with one-time source-visibility prompt), multi-device simulator launcher (`r3` `640×172`, `x3s` `800×254`, `x7pro` `936×280`, `p5` `960×280`), `.amr` builder, and UI capture/touch inspection helper. |
| `templates/starter-strip-app` | Starter application written with TypeScript, `.vue` SFCs, `spx` responsive layout, `@openfalcon/sdk`, and `@openfalcon/ui`. |
| `templates/starter-launcher` | Third-party desktop (`openfalcon.role: "launcher"`) starter using `listLauncherApps`, `getRunningApps`, `openControlShade`, and `switchDesktop`. |
| `templates/starter-sysui` | Third-party SysUI (`openfalcon.role: "sysui"`) starter taking over `shade` & `tasks` with automatic fallback to built-in `settings`. |

## Quick Start

```bash
# 1. Install dependencies & build all SDK packages
pnpm install
pnpm build

# 2. Create a new project (app | launcher | sysui)
npx falcon create my-pen-app
npx falcon create my-launcher --template launcher
npx falcon create my-sysui --template sysui

# 3. Build the starter templates into dual-entry .amr packages
pnpm build:template

# 4. Preview in OpenFalcon Host simulator under any hardware profile (r3 | x3s | p5 | x7pro)
npx falcon dev --cwd templates/starter-strip-app --profile r3
```

## Third-Party Desktop & SysUI Decoupling

Third-party developers can build custom Launchers (`openfalcon.role: "launcher"`) and SysUIs (`openfalcon.role: "sysui"`) in either TypeScript (`@openfalcon/sdk`) or Flutter (`openfalcon_flutter`):

- **Desktop Switching**: `switchDesktop("toggle")` switches between Stock Desktop (`stock`) and the user-selected third-party desktop (`selectedHomeAppId`, defaulting to built-in `openpen-home`).
- **Granular SysUI Takeover**: Declare `openfalcon.sysui: { shade?: string, tasks?: string, settings?: string }`. Any omitted sub-page automatically falls back to built-in `openfalcon-sysui`.
- **Permissions**: Declare `openfalcon.permissions` (`"shell.launcher"`, `"shell.sysui"`, `"shell.settings"`) in `manifest.json`. Shell providers are automatically excluded from normal app grids and stock desktop icons (`props.addDesktop: false`).

## Source Visibility (`openfalcon.openSource`)

At `falcon create` or the first interactive production build (`vite build` / `falcon build`), the SDK asks once whether you want to keep readable JS source in the `.amr` archive (which helps other developers—including OpenFalcon maintainers—debug your app), and records your choice in `manifest.json` (`openfalcon.openSource`):

- **`openSource: true`**: Keeps readable `of_app/app.js` in the `.amr` package.
- **`openSource: false`** (or non-interactive CI builds without `openSource` set): Runs esbuild minification, compiles `of_app/*.js` into QuickJS `BC_VERSION=5` bytecode (`of_app/*.js.bin`) with `JS_STRIP_DEBUG`, and strips `.js` / `.map` source files before packing `.amr`. You can change this anytime via `falcon init --open-source` / `--closed-source` or `--open-source` / `--closed-source` on `falcon build`.

## License

MIT License.
