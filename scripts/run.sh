#!/usr/bin/env bash
# Runs scrape-alert in Docker against a config file on the host.
# Results are written to $DATA_DIR/results.json so they survive the container.
# SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and TZ are passed on when set.
# Extra arguments are passed to scrape-alert, e.g. ./scripts/run.sh --test-smtp
set -euo pipefail

CONFIG_PATH=${CONFIG_PATH:-"$(pwd)/config.mjs"}
DATA_DIR=${DATA_DIR:-"$(pwd)/data"}
IMAGE=${IMAGE:-scrape-alert:latest}

CONFIG_NAME=$(basename "$CONFIG_PATH")

mkdir -p "$DATA_DIR"

docker run \
	--rm \
	--init \
	--user "$(id -u):$(id -g)" \
	--env SMTP_HOST --env SMTP_PORT --env SMTP_USER --env SMTP_PASS --env TZ \
	--mount type=bind,source="$CONFIG_PATH",target="/home/node/app/$CONFIG_NAME",readonly \
	--mount type=bind,source="$DATA_DIR",target=/home/node/app/data \
	"$IMAGE" \
	scrape-alert --results ./data/results.json "$@" "./$CONFIG_NAME"
