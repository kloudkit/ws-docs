const generators = [
  'dependencies',
  'deprecated-variables',
  'commands',
  'mcp-tools',
  'environment-variables',
  'extensions',
  'fonts',
  'fs-manifest',
  'changelog',
]

for (const name of generators) {
  const { generate } = await import(`./generate-${name}.mjs`)

  generate()
}
