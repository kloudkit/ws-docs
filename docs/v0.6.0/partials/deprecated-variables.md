| Name | Replacement | Since | Removal |
| --- | --- | :---: | :---: |
| ~~*`WS_APT_UPDATE_REPOS`*~~ | [`WS_APT_UPDATE_CACHE`](#ws-apt-update-cache) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_AUTH_GITHUB_TOKEN_FILE`*~~ | [`WS_AUTH_GITHUB_TOKEN`](#ws-auth-github-token) | *v0.3.0* | *v0.3.0* |
| ~~*`WS_AUTH_OIDC_ALLOWED_GROUPS`*~~ | *Use WS_AUTH_OIDC_ALLOWED_EMAILS; the workspace refuses to start while this is set.* | *v0.6.0* | *v0.6.0* |
| ~~*`WS_AUTH_OIDC_FORBIDDEN_MESSAGE`*~~ | *The access-denied page text is fixed.* | *v0.6.0* | *v0.6.0* |
| ~~*`WS_AUTH_OIDC_SESSION_REFRESH`*~~ | *Sessions end after WS_AUTH_SESSION_TTL; signing in again is a silent IdP round trip.* | *v0.6.0* | *v0.6.0* |
| ~~*`WS_AUTH_PASSWORD_FILE`*~~ | [`WS_AUTH_PASSWORD`](#ws-auth-password) | *v0.3.0* | *v0.3.0* |
| ~~*`WS_AUTH_PASSWORD_HASHED_FILE`*~~ | [`WS_AUTH_PASSWORD_HASHED`](#ws-auth-password-hashed) | *v0.3.0* | *v0.3.0* |
| ~~*`WS_CA_ADDITIONAL_CERT_ALLOW_INSECURE`*~~ | [`WS_CA_ADDITIONAL_CERT_INSECURE_ENDPOINTS`](#ws-ca-additional-cert-insecure-endpoints) | *v0.0.22* | *v0.1.0* |
| ~~*`WS_CLONE_WORKSPACE_REPO`*~~ | [`WS_GIT_CLONE_REPO`](#ws-git-clone-repo) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_COMMENTS_DISABLE_FONT`*~~ | [`WS_EDITOR_COMMENTS_DISABLE_FONT`](#ws-editor-comments-disable-font) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_CONFIGURE_DOCKER`*~~ | [`WS_DOCKER_ENABLE_CLIENT`](#ws-docker-enable-client) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_CONFIGURE_HELM`*~~ | [`WS_HELM_PRELOAD_CACHE`](#ws-helm-preload-cache) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_DISABLE_SUDO`*~~ | [`WS_AUTH_DISABLE_SUDO`](#ws-auth-disable-sudo) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_EDITOR_ADDITIONAL_VS_EXTENSIONS_DIR`*~~ | *place .vsix files in `~/.ws/extensions/` instead* | *v0.2.0* | *v0.3.0* |
| ~~*`WS_EXTRA_CA_CERT_ENDPOINTS`*~~ | [`WS_CA_ADDITIONAL_CERT_ENDPOINTS`](#ws-ca-additional-cert-endpoints) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_EXTRA_CA_CERT_INSECURE`*~~ | [`WS_CA_ADDITIONAL_CERT_ALLOW_INSECURE`](#ws-ca-additional-cert-allow-insecure) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_EXTRA_FEATURES`*~~ | [`WS_FEATURES_ADDITIONAL_FEATURES`](#ws-features-additional-features) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_EXTRA_VS_EXTENSIONS`*~~ | [`WS_EDITOR_ADDITIONAL_VS_EXTENSIONS`](#ws-editor-additional-vs-extensions) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_EXTRA_VS_EXTENSIONS_DIR`*~~ | [`WS_EDITOR_ADDITIONAL_VS_EXTENSIONS_DIR`](#ws-editor-additional-vs-extensions-dir) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_LOGGING_AUTH_PROXY_FILE`*~~ | *Sign-in events are in the main workspace log.* | *v0.6.0* | *v0.6.0* |
| ~~*`WS_PASSWORD`*~~ | [`WS_AUTH_PASSWORD`](#ws-auth-password) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_PASSWORD_HASHED`*~~ | [`WS_AUTH_PASSWORD_HASHED`](#ws-auth-password-hashed) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_PORT`*~~ | [`WS_SERVER_PORT`](#ws-server-port) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_PROMPT_DISABLE_DOCKER`*~~ | [`WS_TERMINAL_PROMPT_HIDE_DOCKER_CONTEXT`](#ws-terminal-prompt-hide-docker-context) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_PROMPT_DISABLE_HOSTNAME`*~~ | [`WS_TERMINAL_PROMPT_HIDE_HOSTNAME`](#ws-terminal-prompt-hide-hostname) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_PROMPT_DISABLE_KUBERNETES`*~~ | [`WS_TERMINAL_PROMPT_HIDE_KUBERNETES_CONTEXT`](#ws-terminal-prompt-hide-kubernetes-context) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_PROMPT_DISABLE_NODEJS`*~~ | [`WS_TERMINAL_PROMPT_HIDE_NODEJS_VERSION`](#ws-terminal-prompt-hide-nodejs-version) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_PROMPT_DISABLE_PYTHON`*~~ | [`WS_TERMINAL_PROMPT_HIDE_PYTHON_VERSION`](#ws-terminal-prompt-hide-python-version) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_PROMPT_DISABLE_USER`*~~ | [`WS_TERMINAL_PROMPT_HIDE_USER`](#ws-terminal-prompt-hide-user) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_PROXY_DOMAIN`*~~ | [`WS_SERVER_PROXY_DOMAIN`](#ws-server-proxy-domain) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_ROOT`*~~ | [`WS_SERVER_ROOT`](#ws-server-root) | *v0.0.20* | *v0.1.0* |
| ~~*`WS_SECRETS_MASTER_KEY_FILE`*~~ | [`WS_SECRETS_MASTER_KEY`](#ws-secrets-master-key) | *v0.3.0* | *v0.3.0* |
| ~~*`WS_SECRETS_VAULT`*~~ | *The secrets vault has been removed. Declare secrets in the seed manifest at `<seed.source>/.seed.yaml` *(the `secrets:` map and `secret: true` entries)*; see /tools/seed.* | *v0.3.0* | *v0.3.0* |
| ~~*`WS_SERVER_AUTH_PROXY_PORT`*~~ | *Publish WS_SERVER_PORT instead; the editor signs users in itself.* | *v0.6.0* | *v0.6.0* |
| ~~*`WS_SERVER_SSL_ROOT`*~~ | *TLS material is no longer persisted to disk. The self-signed certificate and key are minted in memory by the editor and served directly; there is no on-disk SSL root to configure.* | *v0.3.0* | *v0.5.0* |
| ~~*`WS_ZSH_EXTRA_PLUGINS`*~~ | [`WS_ZSH_ADDITIONAL_PLUGINS`](#ws-zsh-additional-plugins) | *v0.0.20* | *v0.1.0* |
