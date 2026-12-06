#!/bin/sh
# CMO Studio start for n8n: turns the project's settings into n8n's own (studio/env.mjs prints them as export lines,
# safely quoted); while n8n has no owner account yet, studio/owner.mjs adds the lines that make n8n create it from
# ADMIN_EMAIL and ADMIN_PASSWORD before it listens. Then it hands over to the official image's entrypoint, which starts n8n.
# If the owner check fails, n8n does not start, so a new n8n is never open to whoever finds it first.
set -e
eval "$(node /studio/env.mjs)"
owner_env="$(node /studio/owner.mjs)" || exit 1
eval "$owner_env"
exec /docker-entrypoint.sh "$@"
