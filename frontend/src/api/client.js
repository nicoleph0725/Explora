import axios from 'axios'

export const TOKEN_KEY = 'token'
export const USER_NAME_KEY = 'user_full_name'
export const UNAUTHORIZED_EVENT = 'explora:unauthorized'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
})

// Attach the bearer token to every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// An expired/invalid token anywhere logs the user out (App listens for this event)
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY)
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    return Promise.reject(error)
  }
)

/** Human-readable message from an API error (FastAPI `detail` string or validation list). */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const detail = error?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map((d) => d.msg).join(', ')
  if (!navigator.onLine) return 'No internet connection. Please check your network and try again.'
  return fallback
}

export default client
