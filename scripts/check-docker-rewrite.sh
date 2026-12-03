#!/bin/sh
set -eu

image=${1:?usage: scripts/check-docker-rewrite.sh <image>}
dist=.vitepress/dist
originals='ghcr\.io/kloudkit/(workspace|ws-feature-store|charts/workspace)|https://(ws|charts)\.kloudkit\.com'
name=ws-docs-rewrite-check

trap 'docker rm -f "$name" "$name-bad" >/dev/null 2>&1 || true' EXIT

docker run -d --name "$name" --read-only --tmpfs /var/cache/nginx --tmpfs /var/run \
  -e WS_DOCS_WORKSPACE_IMAGE=registry.test/kloudkit/workspace \
  -e WS_DOCS_FEATURE_STORE_IMAGE=registry.test/kloudkit/ws-feature-store \
  -e WS_DOCS_HELM_CHART=oci://registry.test/kloudkit/charts/workspace \
  -e WS_DOCS_HELM_REPO=https://charts.test \
  -e WS_DOCS_URL=https://docs.test \
  "$image" >/dev/null

tries=0
until docker exec "$name" wget -qO /dev/null http://127.0.0.1/; do
  tries=$((tries + 1))
  [ "$tries" -lt 20 ] || { docker logs "$name" >&2; exit 1; }
  sleep 1
done

checked=0
failed=0
for file in $(cd "$dist" && grep -rlE "$originals" .); do
  path=/${file#./}
  case "$path" in
    /index.html) path=/ ;;
    *.html) path=${path%.html} ;;
  esac
  checked=$((checked + 1))
  if docker exec "$name" wget -qO- "http://127.0.0.1$path" | grep -qE "$originals"; then
    echo "not rewritten: $path" >&2
    failed=1
  fi
done

[ "$checked" -gt 0 ] || { echo "no file in $dist names an original reference" >&2; exit 1; }
echo "checked $checked files"

docker run -d --name "$name-bad" -e 'WS_DOCS_URL=https://docs.test/"' "$image" >/dev/null
code=$(timeout 20 docker wait "$name-bad" || echo running)
if [ "$code" != 1 ]; then
  echo "a WS_DOCS_URL with a quote did not stop the container (exit: $code)" >&2
  failed=1
fi

exit "$failed"
