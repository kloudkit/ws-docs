ARG tag=1.31.11-alpine

FROM nginx:${tag}

ENV NGINX_ENVSUBST_OUTPUT_DIR=/var/cache/nginx \
    WS_DOCS_WORKSPACE_IMAGE=ghcr.io/kloudkit/workspace \
    WS_DOCS_FEATURE_STORE_IMAGE=ghcr.io/kloudkit/ws-feature-store \
    WS_DOCS_HELM_CHART=oci://ghcr.io/kloudkit/charts/workspace \
    WS_DOCS_HELM_REPO=https://charts.kloudkit.com \
    WS_DOCS_URL=https://ws.kloudkit.com

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/rewrite.conf.template /etc/nginx/templates/ws-docs/rewrite.conf.template
COPY --chmod=755 docker/check-env.sh /docker-entrypoint.d/19-ws-docs-check-env.sh
COPY .vitepress/dist /usr/share/nginx/html
