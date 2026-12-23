import { test } from 'node:test'
import assert from 'node:assert/strict'
import { select } from './version.mjs'

test('defaults to next', () => {
  assert.equal(select().name, 'next')
  assert.equal(select().docs, 'docs')
})

test('reads stable from its own folder and serves it at the root', () => {
  const stable = select('stable')

  assert.equal(stable.base, '/')
  assert.equal(stable.docs, 'stable/docs')
  assert.equal(stable.data, 'stable/data')
})

test('rejects an unknown version', () => {
  assert.throws(() => select('0.7'), /must be next or stable/)
  assert.throws(() => select('toString'), /must be next or stable/)
})
