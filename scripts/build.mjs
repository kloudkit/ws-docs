import { spawnSync } from 'node:child_process'
import { all } from './version.mjs'

for (const { name } of all()) {
  console.log(`\n▶ ${name}`)

  const { status } = spawnSync('pnpm', ['run', 'build:version'], {
    env: { ...process.env, DOCS_VERSION: name },
    stdio: 'inherit',
  })

  if (status !== 0) {
    process.exit(status ?? 1)
  }
}
