import client from './client'

/** POST /auth/signup */
export async function signUpUser(fullName, email, password) {
  const { data } = await client.post('/auth/signup', { full_name: fullName, email, password })
  return data
}

/** POST /auth/token (OAuth2 form-urlencoded) */
export async function loginUser(email, password) {
  const form = new URLSearchParams({ username: email, password })
  const { data } = await client.post('/auth/token', form, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  return data
}

/** GET /auth/users/me/ */
export async function getCurrentUser() {
  const { data } = await client.get('/auth/users/me/')
  return data
}
