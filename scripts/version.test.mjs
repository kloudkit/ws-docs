import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newestFirst, select } from './version.mjs'

test('defaults to next', () => {
  assert.equal(select().name, 'next')
  assert.equal(select().docs, 'docs/next')
})

test('reads stable from its own folder and serves it at the root', () => {
  const stable = select('stable')

  assert.equal(stable.base, '/')
  assert.equal(stable.docs, 'docs/stable')
  assert.equal(stable.data, '.vitepress/data/stable')
})

test('serves an archived release under its own path', () => {
  const old = select('v0.6.2', ['v0.6.2'])

  assert.equal(old.base, '/v0.6.2/')
  assert.equal(old.docs, 'docs/v0.6.2')
  assert.equal(old.release, '0.6.2')
})

test('rejects an unknown version', () => {
  assert.throws(() => select('v0.6.2', []), /must be next, stable/)
  assert.throws(() => select('toString', []), /must be next, stable/)
})

test('sorts releases by number and skips other names', () => {
  assert.deepEqual(newestFirst(['v0.9.0', 'v0.10.0', '.DS_Store', 'v0.9.1']), ['v0.10.0', 'v0.9.1', 'v0.9.0'])
})
