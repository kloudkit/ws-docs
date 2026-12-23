import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { check } from './check-links.mjs'

const run = (t, files) => {
  const root = fs.mkdtempSync(join(tmpdir(), 'check-links-'))

  t.after(() => fs.rmSync(root, { recursive: true }))

  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(dirname(join(root, name)), { recursive: true })
    fs.writeFileSync(join(root, name), text)
  }

  return check(root).errors
}

test('passes links that stay in their version', t => {
  assert.deepEqual(run(t, {
    'index.html': '<a href="/tools/git#x">',
    'tools/git.html': '<img src="/logo.png"> <h2 id="x"> <a href="#x">',
    'logo.png': '',
    'next/index.html': '<a href="/next/"> <a href="/">',
  }), [])
})

test('names a link with no target', t => {
  assert.deepEqual(run(t, { 'index.html': '<a href="/gone">' }), ['index.html: /gone does not exist'])
})

test('names a link that leaves its version', t => {
  assert.deepEqual(run(t, { 'git.html': '', 'next/index.html': '<a href="/git">' }), [
    'next/index.html: /git leaves /next/',
  ])
})

test('keeps archived releases apart', t => {
  assert.deepEqual(run(t, { 'v0.6.1/git.html': '', 'v0.6.2/index.html': '<a href="/v0.6.1/git">' }), [
    'v0.6.2/index.html: /v0.6.1/git leaves /v0.6.2/',
  ])
})

test('names a link to a missing section, on another page or its own', t => {
  assert.deepEqual(run(t, { 'git.html': '<h2 id="x"> <a href="#z">', 'index.html': '<a href="/git#y">' }).sort(), [
    'git.html: #z has no matching section',
    'index.html: /git#y has no matching section',
  ])
})
