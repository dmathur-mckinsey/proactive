let audioCtx = null

function getCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)()
  }
  return audioCtx
}

function playTone(frequency, startTime, duration, gain = 0.4, type = 'sine') {
  const ctx = getCtx()
  const osc = ctx.createOscillator()
  const gainNode = ctx.createGain()

  osc.connect(gainNode)
  gainNode.connect(ctx.destination)

  osc.type = type
  osc.frequency.setValueAtTime(frequency, startTime)

  gainNode.gain.setValueAtTime(0, startTime)
  gainNode.gain.linearRampToValueAtTime(gain, startTime + 0.02)
  gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration)

  osc.start(startTime)
  osc.stop(startTime + duration)
}

export function playFocusComplete() {
  const ctx = getCtx()
  const now = ctx.currentTime
  // Ascending triumphant chime
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((freq, i) => {
    playTone(freq, now + i * 0.18, 0.5, 0.35)
  })
  // Final long sustain
  playTone(1046.5, now + notes.length * 0.18, 1.2, 0.25)
}

export function playBreakComplete() {
  const ctx = getCtx()
  const now = ctx.currentTime
  // Gentle descending tones
  const notes = [880, 698.46, 587.33, 523.25]
  notes.forEach((freq, i) => {
    playTone(freq, now + i * 0.2, 0.5, 0.3)
  })
}

export function playTickTone() {
  const ctx = getCtx()
  const now = ctx.currentTime
  playTone(880, now, 0.05, 0.08, 'square')
}

export function resumeAudioContext() {
  const ctx = getCtx()
  if (ctx.state === 'suspended') {
    ctx.resume()
  }
}
