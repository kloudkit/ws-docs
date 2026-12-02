export const resample = (frames, fps) => {
  if (!frames.length) return []
  const step = 1000 / fps
  const end = frames.at(-1).t
  const out = []
  let i = 0
  for (let ms = 0; ms <= end; ms += step) {
    while (i + 1 < frames.length && frames[i + 1].t <= ms) i++
    out.push(frames[i].buf)
  }
  return out
}

export const record = async (page, clip, play) => {
  const frames = []
  let capturing = true
  const start = Date.now()
  const capture = async () => {
    while (capturing) {
      const t = Date.now() - start
      frames.push({ t, buf: await page.screenshot({ clip }) })
    }
  }
  const loop = capture()
  try {
    await play()
  } finally {
    capturing = false
    await loop
  }
  return frames
}
