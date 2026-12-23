const contribute = [
  {
    text: 'Get Involved',
    items: [
      { text: 'Contribute', link: '/contribute/' },
      { text: 'Code of Conduct', link: '/contribute/code-of-conduct' },
      { text: 'Contribution Workflow', link: '/contribute/contribution-workflow' },
      { text: 'Development Environment', link: '/contribute/development-environment' },
      { text: 'Security Advisory', link: '/contribute/security-advisory' },
    ]
  },
  {
    text: '← Back to Docs',
    link: '/pages',
  }
]

export default {
  '/contribute/': contribute,
  '/': [
    { text: 'Introduction', link: '/pages' },
    { text: 'Getting Started', link: '/pages/getting-started' },
    {
      text: 'Workspace',
      items: [
        { text: 'Aliases', link: '/editor/aliases' },
        { text: 'Authentication', link: '/editor/authentication' },
        { text: 'Editor Server', link: '/editor/server' },
        { text: 'Editor Settings', link: '/editor/settings' },
        { text: 'Extensions', link: '/editor/extensions' },
        { text: 'Metrics', link: '/editor/metrics' },
        { text: 'Port Forwarding', link: '/editor/port-forwarding' },
        { text: 'Storage', link: '/editor/storage' },
        { text: 'Terminal', link: '/editor/terminal' },
        { text: 'Theme & Fonts', link: '/editor/theme-and-fonts' },
      ]
    },
    {
      text: 'AI',
      items: [
        { text: 'Overview', link: '/ai/' },
        { text: 'Agent Instructions', link: '/ai/instructions' },
        { text: 'MCP Server', link: '/ai/mcp' },
        { text: 'Claude Code', link: '/ai/claude-code' },
      ]
    },
    {
      text: 'Settings',
      items: [
        { text: 'Autoload Scripts', link: '/settings/autoload-scripts' },
        { text: 'Configuration', link: '/settings/configuration' },
        { text: 'Secrets', link: '/settings/secrets' },
        { text: 'Seed', link: '/settings/seed' },
        { text: 'TLS & Certificates', link: '/settings/tls' },
      ]
    },
    {
      text: 'Tools',
      items: [
        { text: 'Overview', link: '/tools/overview' },
        { text: 'Features', link: '/tools/features' },
        { text: 'Feature Store', link: '/tools/feature-store' },
        { text: 'Ansible', link: '/tools/ansible' },
        { text: 'APT', link: '/tools/apt' },
        { text: 'C/C++ <span class="feature-tag">(feature)</span>', link: '/tools/cpp' },
        { text: 'Cloudflared <span class="feature-tag">(feature)</span>', link: '/tools/cloudflared' },
        { text: 'Docker & Podman', link: '/tools/docker' },
        { text: '.NET <span class="feature-tag">(feature)</span>', link: '/tools/dotnet' },
        { text: 'Git', link: '/tools/git' },
        { text: 'GitHub CLI <span class="feature-tag">(feature)</span>', link: '/tools/github-cli' },
        { text: 'Go', link: '/tools/go' },
        { text: 'Helm', link: '/tools/helm' },
        { text: 'Image Extras <span class="feature-tag">(feature)</span>', link: '/tools/image-extras' },
        { text: 'Kind', link: '/tools/kind' },
        { text: 'Kubernetes', link: '/tools/kubernetes' },
        { text: 'Node.js', link: '/tools/nodejs' },
        { text: 'Python', link: '/tools/python' },
        { text: 'Rust <span class="feature-tag">(feature)</span>', link: '/tools/rust' },
        { text: 'SSH', link: '/tools/ssh' },
        { text: 'ws-cli', link: '/tools/ws-cli' },
      ]
    },
    { text: 'Contribute', link: '/contribute/' },
    { text: 'Changelog', link: '/changelog' },
  ]
}
