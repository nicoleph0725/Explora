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

/** PATCH /auth/users/me */
export async function updateProfile(fullName) {
  const { data } = await client.patch('/auth/users/me', { full_name: fullName })
  return data
}

/** DELETE /auth/users/me */
export async function deleteAccount() {
  await client.delete('/auth/users/me')
}

/** POST /auth/forgot-password */
export async function requestPasswordReset(email) {
  const { data } = await client.post('/auth/forgot-password', { email })
  return data
}

/** POST /auth/reset-password */
export async function resetPassword(token, password) {
  const { data } = await client.post('/auth/reset-password', { token, password })
  return data
}

/** POST /auth/reset-password/check: resolves if the reset link is still valid, throws (400) if not. */
export async function checkResetToken(token) {
  await client.post('/auth/reset-password/check', { token })
}
