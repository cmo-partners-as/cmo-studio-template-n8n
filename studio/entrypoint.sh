#!/bin/sh
# CMO Studio start for n8n: turns the project's settings into n8n's own (studio/env.mjs prints them as export lines,
# safely quoted), then hands over to the official image's entrypoint, which starts n8n.
set -e
eval "$(node /studio/env.mjs)"
exec /docker-entrypoint.sh "$@"
