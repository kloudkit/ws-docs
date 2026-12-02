import { test } from 'node:test'
import assert from 'node:assert/strict'
import { render } from './generate-changelog.mjs'

test('drops the changelog header', () => {
  const output = render('# Changelog\n\n## [0.6.2] - 2026-12-01\n')

  assert.equal(output, '## [0.6.2] - 2026-12-01\n')
})

test('renders a version heading with a spaced hyphen instead of a dash', () => {
  const output = render('# Changelog\n\n## [0.6.2] — 2026-12-01\n\n### Added\n\n- ✨ Add a thing\n')

  const lines = output.split('\n')

  assert.equal(lines[0], '## [0.6.2] - 2026-12-01')
  assert.ok(!/[–—]/.test(output))
})

test('replaces an en dash in a heading too', () => {
  assert.equal(render('## [0.1.0] – 2025-01-01\n'), '## [0.1.0] - 2025-01-01\n')
})

test('leaves list items and gitmoji as they are', () => {
  const output = render('## [0.6.2] — 2026-12-01\n\n- ✨ Keep a—b in a bullet *(#1)*\n')

  assert.ok(output.includes('- ✨ Keep a—b in a bullet *(#1)*'))
})

test('ends with exactly one newline', () => {
  assert.equal(render('## [0.1.0] — 2025-01-01\n\n\n'), '## [0.1.0] - 2025-01-01\n')
})
