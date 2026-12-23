import { version } from './version.mjs'

const generators = [
  'dependencies',
  'deprecated-variables',
  'commands',
  'mcp-tools',
  'environment-variables',
  'extensions',
  'fonts',
  'fs-store',
  'changelog',
]

for (const name of version.frozen ? [] : generators) {
  const { generate } = await import(`./generate-${name}.mjs`)

  generate()
}
