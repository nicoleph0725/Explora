import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
})

// Automatically attach Authorization Header if token exists in localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/**
 * Sign Up a new user
 * POST /auth/signup
 */
export async function signUpUser(fullName, email, password) {
  const response = await api.post('/auth/signup', {
    full_name: fullName,
    email: email,
    password: password,
  })
  return response.data
}

/**
 * Log In an existing user
 * POST /auth/token (OAuth2 form-urlencoded format)
 */
export async function loginUser(email, password) {
  const formData = new URLSearchParams()
  formData.append('username', email)
  formData.append('password', password)

  const response = await api.post('/auth/token', formData, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  })
  return response.data
}

/**
 * Fetch currently logged in user profile
 * GET /auth/users/me/
 */
export async function getCurrentUser() {
  const response = await api.get('/auth/users/me/')
  return response.data
}

/**
 * Fetch all scrapbook journals for logged-in user
 * GET /journals/
 */
export async function getJournals() {
  const response = await api.get('/journals/')
  return response.data
}

/**
 * Fetch single journal with all pages
 * GET /journals/{journalId}
 */
export async function getJournal(journalId) {
  const response = await api.get(`/journals/${journalId}`)
  return response.data
}

/**
 * Create a new scrapbook journal
 * POST /journals/
 */
export async function createJournal(journalData) {
  const response = await api.post('/journals/', journalData)
  return response.data
}

/**
 * Update journal metadata (title, destination, description, cover)
 * PUT /journals/{journalId}
 */
export async function updateJournal(journalId, updateData) {
  const response = await api.put(`/journals/${journalId}`, updateData)
  return response.data
}

/**
 * Autosave & sync all pages + canvas elements to the database
 * PUT /journals/{journalId}/pages
 */
// Dev-only: browser round-trip save latencies; run latencyStats() in the console for a summary
const saveLatenciesMs = []
window.latencyStats = () => {
  if (saveLatenciesMs.length === 0) return { count: 0 }
  const data = [...saveLatenciesMs].sort((a, b) => a - b)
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

export async function saveJournalPages(journalId, { title, pages }) {
  const start = performance.now()
  const response = await api.put(`/journals/${journalId}/pages`, {
    title,
    pages,
  })
  // Round-trip latency as seen by the browser (includes network + serialization)
  const elapsedMs = performance.now() - start
  saveLatenciesMs.push(elapsedMs)
  console.log(`[latency] save round trip: ${elapsedMs.toFixed(1)}ms`)
  return response.data
}

/**
 * Delete a journal
 * DELETE /journals/{journalId}
 */
export async function deleteJournal(journalId) {
  const response = await api.delete(`/journals/${journalId}`)
  return response.data
}

/**
 * Check if an ID is a valid backend UUID
 */
export function isUUID(id) {
  return (
    typeof id === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
  )
}

export default api
