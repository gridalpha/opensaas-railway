#!/bin/sh
# Rewrite the build-time API URL placeholder to the server URL this deployment
# actually got. Railway recreates the container on every deploy, so this always
# runs against a pristine copy of the build output and is idempotent by construction.
set -eu

SERVER_URL_PLACEHOLDER="https://wasp-server-url.invalid"
TARGET="${REACT_APP_API_URL:-}"

if [ -z "$TARGET" ]; then
  echo "railway-entrypoint: WARNING REACT_APP_API_URL is unset; the client cannot reach the API server."
else
  # Wasp builds API URLs as `${REACT_APP_API_URL}/path`, so a trailing slash doubles up.
  TARGET="${TARGET%/}"
  MATCHES="$(grep -rl "$SERVER_URL_PLACEHOLDER" /srv 2>/dev/null || true)"
  if [ -z "$MATCHES" ]; then
    echo "railway-entrypoint: WARNING placeholder $SERVER_URL_PLACEHOLDER not found in /srv;"
    echo "railway-entrypoint: the client bundle will not reach $TARGET. Check the Wasp version."
  else
    echo "$MATCHES" | while IFS= read -r f; do
      [ -n "$f" ] && sed -i "s|$SERVER_URL_PLACEHOLDER|$TARGET|g" "$f"
    done
    echo "railway-entrypoint: API URL set to $TARGET in $(echo "$MATCHES" | wc -l | tr -d ' ') file(s)"
  fi
fi

exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
