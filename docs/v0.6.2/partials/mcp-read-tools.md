| Group | Tool | Description |
| --- | --- | --- |
| `editor` | `editor_diagnostics` | Pull language-server diagnostics (errors, warnings) from the editor, across the whole workspace or a single file with --uri |
| `editor` | `editor_list` | List the editor's open tabs, with each tab's path, language, and active or dirty state |
| `editor` | `editor_selection` | Report the active editor's current selection: file, range, and selected text |
| `feature` | `feature_info` | Show a feature's description and the variables it accepts when it is installed |
| `feature` | `feature_list` | List the features you can install, marking where each comes from: the shipped set, a workspace override, or your own ~/.ws/features.d |
| `feature` | `feature_store` | List the artifacts published to the feature store (WS_FEATURES_STORE_URL), the offline mirror that features install from when the network is locked down *(only with `WS_FEATURES_STORE_URL` set)* |
| `info` | `info_extensions` | List the installed VS Code extensions with their versions |
| `info` | `info_metrics` | Show live resource usage: CPU, memory, disk, and file descriptors, plus GPU with --gpu |
| `info` | `info_uptime` | Show when the workspace session started and how long it has been running |
| `info` | `info_version` | Print the workspace version |
| `logs` | `logs` | Read a workspace daemon's log: the main log by default, or --target metrics\|docker\|cloudflared |
| `port` | `port_list` | List the TCP ports listening in the workspace, whether each one is public or private, its public URLs, and its state in the editor's Ports tab |
| `seed` | `seed_ls` | List what apply would write, without touching the filesystem: each destination with its operation and whether it carries a secret or a template |
| `show` | `show_env` | Resolve a setting by its dotted key (server.port) and print it with its source and description |
| `show` | `show_ip_internal` | Print the workspace container's internal IP address |
| `show` | `show_ip_node` | Print the IP address of the node hosting the workspace |
| `show` | `show_path_home` | Print the workspace home (server root) path |
| `show` | `show_path_vscode_settings` | Print the path to the VS Code settings file: the user file by default, or the folder's with --workspace |
| `template` | `template_list` | List the templates you can apply, with their source paths and whether one is already applied here |
| `template` | `template_show` | Display the contents of a configuration template |
