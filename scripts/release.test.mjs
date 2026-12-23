import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dataFiles, parse, pin, stableOnly, unusedPartials } from './release.mjs'

test('takes a version with or without the v', () => {
  assert.equal(parse(['v0.8.0']).version, '0.8.0')
  assert.equal(parse(['0.8.1', '--data-only'])['data-only'], true)
})

test('rejects anything but one full version', () => {
  assert.throws(() => parse([]), /usage/)
  assert.throws(() => parse(['0.8']), /usage/)
  assert.throws(() => parse(['0.8.0', '0.8.1']), /usage/)
  assert.throws(() => parse(['0.8.0', '--commands', 'main']), /usage/)
})

test('takes the data files of ws-docs, without the feature store', () => {
  assert.deepEqual(dataFiles({
    'shared/brand/logo.svg': [{ repo: 'ws-docs', path: 'docs/public/logo.svg' }],
    'shared/workspace/env.json': [{ repo: 'ws-docs', path: '.vitepress/data/env.json' }],
    'shared/workspace/env.schema.json': [{ repo: 'ws-helm', path: 'charts/env.schema.json' }],
    'shared/ws-feature-store/store.yaml': [{ repo: 'ws-docs', path: '.vitepress/data/fs-store.yaml' }],
  }), [{ source: 'shared/workspace/env.json', name: 'env.json' }])
})

test('finds the commits that only stable has', () => {
  const both = { files: ['docs/next/a.md', 'docs/stable/a.md'] }
  const data = { files: ['.vitepress/data/stable/fs-store.yaml'] }
  const fix = { files: ['docs/stable/a.md'] }
  const previous = { files: ['docs/stable/a.md', '.vitepress/data/stable/release.json'] }

  assert.deepEqual(stableOnly([both, data, fix, previous]), [fix])
})

test('pins the workspace image only', () => {
  assert.equal(
    pin('ghcr.io/kloudkit/workspace:v0.6.2 ghcr.io/kloudkit/ws-feature-store:v2026.12.21', '0.8.0'),
    'ghcr.io/kloudkit/workspace:v0.8.0 ghcr.io/kloudkit/ws-feature-store:v2026.12.21',
  )
})

test('finds the partials no page includes', () => {
  const pages = ['<!-- @include: ../partials/fonts.md -->', 'text']

  assert.deepEqual(unusedPartials(['fonts.md', 'fs-store.md'], pages), ['fs-store.md'])
})
