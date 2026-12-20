import { test } from 'node:test'
import assert from 'node:assert/strict'
import { check, headingIds } from './check-env-anchors.mjs'

const page = `---
title: Tools
---

# Node.js <Badge type="info" text="since v0.8.0" />

## Additional Node.js Versions {#additional-nodejs-versions}

## Install \`npm\` Packages

\`\`\`sh
# Not a heading
\`\`\`

## Install \`npm\` Packages
`

const envs = reference => ({ tools: { properties: { key: { env: 'WS_TOOLS_KEY', reference } } } })

const run = reference =>
  check(envs(reference), {
    find: path => (path === '/tools/nodejs' ? 'nodejs.md' : undefined),
    ids: () => headingIds(page),
  })

test('slugs headings the way VitePress does', () => {
  const ids = headingIds(page)

  assert.ok(ids.has('node-js'))
  assert.ok(ids.has('install-npm-packages'))
  assert.ok(ids.has('install-npm-packages-1'))
  assert.ok(!ids.has('not-a-heading'))
})

test('passes an anchor that matches a heading', () => {
  assert.deepEqual(run('/tools/nodejs#install-npm-packages'), [])
})

test('passes an anchor set with {#id}', () => {
  assert.deepEqual(run('/tools/nodejs#additional-nodejs-versions'), [])
  assert.deepEqual(run('/tools/nodejs#additional-node-js-versions'), [
    'WS_TOOLS_KEY: /tools/nodejs#additional-node-js-versions has no matching heading',
  ])
})

test('names the key whose anchor has no heading', () => {
  assert.deepEqual(run('/tools/nodejs#missing'), ['WS_TOOLS_KEY: /tools/nodejs#missing has no matching heading'])
})

test('needs the page of a page-only reference', () => {
  assert.deepEqual(run('/tools/nodejs'), [])
  assert.deepEqual(run('/tools/missing'), ['WS_TOOLS_KEY: /tools/missing has no page'])
})

test('skips a key with no reference', () => {
  assert.deepEqual(check({ tools: { properties: { key: { env: 'WS_TOOLS_KEY' } } } }), [])
})
