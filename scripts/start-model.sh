#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
exec .local-ai/runtime/llama-server --model .local-ai/invitation.gguf --alias Qwen3-1.7B --host 127.0.0.1 --port 8176 --ctx-size 4096 --parallel 1 --no-webui --reasoning off --log-disable
