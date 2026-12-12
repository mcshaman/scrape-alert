#!/usr/bin/env bash
set -euo pipefail

CONFIG_PATH="$(pwd)/config-demo.ts" exec ./scripts/run.sh --test-smtp
