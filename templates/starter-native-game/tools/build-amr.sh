#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SDK_DIR="$(cd "${ROOT_DIR}/../.." && pwd)"
STAGE="${ROOT_DIR}/build/amr_stage"
OUT_AMR="${ROOT_DIR}/dist/org.openpen.starter-native-game.amr"

rm -rf "${STAGE}"
mkdir -p "${STAGE}/of_game/bin" "$(dirname "${OUT_AMR}")"

# 1. Host x86_64 binary (for OpenFalcon host simulator)
if [[ "$(uname -m)" == "x86_64" ]] && command -v cmake >/dev/null 2>&1; then
    cmake -S "${ROOT_DIR}" -B "${ROOT_DIR}/build/x64" -DCMAKE_BUILD_TYPE=Release >/dev/null
    cmake --build "${ROOT_DIR}/build/x64" -j"$(nproc)"
    cp -f "${ROOT_DIR}/build/x64/starter_native_game" "${STAGE}/of_game/bin/game_x64"
    strip --strip-unneeded "${STAGE}/of_game/bin/game_x64" || true
    chmod 0755 "${STAGE}/of_game/bin/game_x64"
fi

# 2. Optional aarch64 binary (baseline glibc 2.29 when P5 sysroot is present)
P5_SYSROOT="${SDK_DIR}/../build/p5-sysroot"
if command -v aarch64-linux-gnu-g++ >/dev/null 2>&1; then
    CXX_FLAGS=(-std=c++17 -O2 -I"${SDK_DIR}/native/include" -Wl,--as-needed)
    EXTRA_SRCS=()
    if [[ -d "${P5_SYSROOT}/lib" ]]; then
        GCC_FULL="$(aarch64-linux-gnu-g++ -dumpfullversion)"
        GCC_SHORT="$(aarch64-linux-gnu-g++ -dumpversion)"
        GCC_INC="$(aarch64-linux-gnu-gcc -print-file-name=include)"
        CXX_INC=""
        for cv in "${GCC_FULL}" "${GCC_SHORT}"; do
            if [[ -d "/usr/aarch64-linux-gnu/include/c++/${cv}" ]]; then
                CXX_INC="/usr/aarch64-linux-gnu/include/c++/${cv}"
                break
            fi
        done
        CXX_FLAGS+=(-DOF_GLIBC_COMPAT_229=1 -DOF_GLIBC_COMPAT_229_WRAP_START_MAIN=1 -fno-semantic-interposition -mno-outline-atomics -nostdinc -nostdinc++ -D_GLIBCXX_USE_CXX11_ABI=1)
        if [[ -n "${CXX_INC}" ]]; then
            CXX_FLAGS+=(-isystem "${CXX_INC}")
            [[ -d "${CXX_INC}/aarch64-linux-gnu" ]] && CXX_FLAGS+=(-isystem "${CXX_INC}/aarch64-linux-gnu")
        fi
        CXX_FLAGS+=(-isystem "${GCC_INC}")
        [[ -d "${P5_SYSROOT}/usr/include/aarch64-linux-gnu" ]] && CXX_FLAGS+=(-isystem "${P5_SYSROOT}/usr/include/aarch64-linux-gnu")
        CXX_FLAGS+=(-isystem "${P5_SYSROOT}/usr/include"
            -B"${P5_SYSROOT}/usr/lib"
            -L"${P5_SYSROOT}/usr/lib/aarch64-linux-gnu" -L"${P5_SYSROOT}/lib/aarch64-linux-gnu"
            -L"${P5_SYSROOT}/usr/lib" -L"${P5_SYSROOT}/lib"
            -Wl,-rpath-link,"${P5_SYSROOT}/usr/lib/aarch64-linux-gnu:${P5_SYSROOT}/lib/aarch64-linux-gnu:${P5_SYSROOT}/usr/lib:${P5_SYSROOT}/lib"
            -Wl,--wrap=__libc_start_main)
        EXTRA_SRCS+=("${SDK_DIR}/native/compat/glibc_229_compat.cpp")
    else
        CXX_FLAGS+=(-static-libstdc++ -static-libgcc)
    fi
    aarch64-linux-gnu-g++ "${CXX_FLAGS[@]}" "${ROOT_DIR}/src/main.cpp" "${EXTRA_SRCS[@]}" -o "${STAGE}/of_game/bin/game_arm64" -lm -lpthread -ldl
    aarch64-linux-gnu-strip --strip-unneeded "${STAGE}/of_game/bin/game_arm64" || true
    chmod 0755 "${STAGE}/of_game/bin/game_arm64"
fi

cp -f "${ROOT_DIR}/manifest.json" "${STAGE}/manifest.json"

# 3. Generate BC_VERSION=1 stock firmware fallback stub
STUB_JS="${SDK_DIR}/packages/vite-plugin/dist/stub-bc-v1.js"
if [[ -f "${STUB_JS}" ]] && command -v node >/dev/null 2>&1; then
    node --input-type=module -e "
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const stub = await import(pathToFileURL('${STUB_JS}').href);
fs.writeFileSync('${STAGE}/app.js.bin', stub.encodeQuickJsV1EvalModule('app.js', stub.buildStockFallbackAppScript('Native Strip Arena')));
fs.writeFileSync('${STAGE}/index.js.bin', stub.encodeQuickJsV1EvalModule('index.js', stub.buildStockFallbackIndexScript()));
"
fi

# 4. Pack .amr archive
python3 - "${STAGE}" "${OUT_AMR}" <<'PYEOF'
import os, sys, zipfile
src, out = sys.argv[1:3]
with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for root, _, files in os.walk(src):
        for f in sorted(files):
            fp = os.path.join(root, f)
            z.write(fp, os.path.relpath(fp, src))
print(f"[starter-native-game] Packaged {out} ({os.path.getsize(out) / 1024:.1f} KB)")
PYEOF
