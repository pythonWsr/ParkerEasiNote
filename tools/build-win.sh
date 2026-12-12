#!/bin/bash
# 一键出 Windows 单文件 exe（在 Linux 上完成，不需要 wine）
set -e
cd "$(dirname "$0")/.."

ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ \
ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/ \
npx electron-builder --win --dir --x64

node tools/patch-icon.js "dist/win-unpacked/快捷白板.exe" assets/icon.ico

mkdir -p out
rm -f "out/快捷白板.exe"
NSISDIR="$HOME/.cache/electron-builder/nsis/nsis-3.0.4.1" \
  "$HOME/.cache/electron-builder/nsis/nsis-3.0.4.1/linux/makensis" -NOCD -V2 \
  -DBUILD_DIR="$PWD/dist/win-unpacked" \
  -DOUT_FILE="$PWD/out/快捷白板.exe" \
  -DICON_FILE="$PWD/assets/icon.ico" \
  installer/portable.nsi

ls -lh "out/快捷白板.exe"

# 安装版：可选安装路径、检测到旧版先卸载、存档在 %APPDATA% 不受影响
ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ \
ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/ \
npx electron-builder --win nsis --x64 --prepackaged dist/win-unpacked || echo "[warn] nsis 打包失败，仅保留便携版"
ls -lh out/
