# n8n on CMO Studio: the official n8n image, pinned to one release (tag and digest), plus a small start script that maps
# CMO Studio's settings (DATABASE_URL, the project's address) to n8n's own. To update n8n, change the tag and the digest.
FROM docker.io/n8nio/n8n:2.49.9@sha256:ad0b4e4601b7bdc1bcf21aa19532001536e6db37410854a5bd8558351f08eeea

COPY studio/ /studio/

# n8n's own defaults for running behind CMO Studio's HTTPS front. Any of them can be changed in the project's variables.
ENV N8N_PORT=5678 \
    N8N_LISTEN_ADDRESS=0.0.0.0 \
    N8N_PROXY_HOPS=1 \
    N8N_REINSTALL_MISSING_PACKAGES=true \
    N8N_DIAGNOSTICS_ENABLED=false

EXPOSE 5678

# Through sh, so the script needs no executable bit; then the image's own entrypoint starts n8n as usual.
ENTRYPOINT ["tini", "--", "/bin/sh", "/studio/entrypoint.sh"]
