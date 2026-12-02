import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resample } from './frames.mjs'

const frame = (t, buf) => ({ t, buf })

test('resample holds each capture until the next one is due', () => {
  const frames = [frame(0, 'a'), frame(150, 'b'), frame(320, 'c')]
  assert.deepEqual(resample(frames, 10), ['a', 'a', 'b', 'b'])
})

test('resample drops captures that land between two ticks', () => {
  const frames = [frame(0, 'a'), frame(20, 'b'), frame(40, 'c'), frame(100, 'd')]
  assert.deepEqual(resample(frames, 10), ['a', 'd'])
})

test('resample of no captures is empty', () => {
  assert.deepEqual(resample([], 10), [])
})
