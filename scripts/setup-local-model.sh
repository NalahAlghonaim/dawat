#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
[ "$(uname -sm)" = "Darwin arm64" ] || { echo 'Use llama-server on port 8176 or configure Nebius on this platform.'; exit 1; }
mkdir -p .local-ai
cd .local-ai
fetch_checked() {
  target=$1
  checksum=$2
  url=$3
  if [ ! -f "$target" ]; then
    curl --fail --location --retry 2 --continue-at - --output "$target.part" "$url"
    echo "$checksum  $target.part" | shasum -a 256 -c -
    mv "$target.part" "$target"
  else
    echo "$checksum  $target" | shasum -a 256 -c -
  fi
}
fetch_checked llama.tar.gz 2aabc6be47f7287c30c734c6af2118a765b8e1db17bde84af3a34c134561d84b https://github.com/ggml-org/llama.cpp/releases/download/b13171/llama-b13171-bin-macos-arm64.tar.gz
mkdir -p runtime
tar -xzf llama.tar.gz -C runtime --strip-components=1
fetch_checked invitation.gguf b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897 https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/d7f544eead698dbd1f15126ef60b45a1e1933222/Qwen3-1.7B-Q4_K_M.gguf
