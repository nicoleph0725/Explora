/**
 * Dev-only: browser round-trip latency of autosaves.
 * Run `latencyStats()` in the browser console for a summary.
 */
const samples = []
const MAX_SAMPLES = 1000

export function recordSaveLatency(ms) {
  if (!import.meta.env.DEV) return
  samples.push(ms)
  if (samples.length > MAX_SAMPLES) samples.shift()
}

function latencyStats() {
  if (samples.length === 0) return { count: 0 }
  const data = [...samples].sort((a, b) => a - b)
  const mid = Math.floor(data.length / 2)
  const median = data.length % 2 ? data[mid] : (data[mid - 1] + data[mid]) / 2
  const round = (n) => Math.round(n * 10) / 10
  return {
    count: data.length,
    mean_ms: round(data.reduce((sum, n) => sum + n, 0) / data.length),
    median_ms: round(median),
    p95_ms: round(data[Math.floor(0.95 * (data.length - 1))]),
    min_ms: round(data[0]),
    max_ms: round(data[data.length - 1]),
  }
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  window.latencyStats = latencyStats
}
