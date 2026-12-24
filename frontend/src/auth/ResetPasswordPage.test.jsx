import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import ResetPasswordPage from './ResetPasswordPage'
import LoginPage from '../LoginPage'
import App from '../App'
import { TOKEN_KEY } from '../api'

const mockRequestPasswordReset = vi.fn()
const mockResetPassword = vi.fn()
const mockCheckResetToken = vi.fn()

vi.mock('../api', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    requestPasswordReset: (...args) => mockRequestPasswordReset(...args),
    resetPassword: (...args) => mockResetPassword(...args),
    checkResetToken: (...args) => mockCheckResetToken(...args),
    getCurrentUser: vi.fn().mockResolvedValue({ full_name: 'Tester', email: 'test@example.com' }),
    getJournals: vi.fn().mockResolvedValue([]),
  }
})

beforeEach(() => {
  localStorage.clear()
  window.location.hash = ''
  window.history.replaceState(null, '', '/')
  mockRequestPasswordReset.mockReset()
  mockResetPassword.mockReset()
  mockCheckResetToken.mockReset()
  mockCheckResetToken.mockResolvedValue(undefined)
})

afterEach(() => {
  cleanup()
})

describe('LoginPage forgot-password flow', () => {
  it('shows Forgot password? only in sign-in mode and submits reset request', async () => {
    mockRequestPasswordReset.mockResolvedValue({ message: 'ok' })

    render(<LoginPage onLogin={vi.fn()} />)

    // Default sign-up mode does not show Forgot password?
    expect(screen.queryByRole('button', { name: 'Forgot password?' })).toBeNull()

    // Switch to sign-in mode
    fireEvent.click(screen.getByRole('button', { name: /Sign In to Existing Account/i }))
    const forgotBtn = screen.getByRole('button', { name: 'Forgot password?' })
    expect(forgotBtn).toBeTruthy()

    // Open forgot mode
    fireEvent.click(forgotBtn)
    expect(screen.getByRole('heading', { name: 'Reset your password' })).toBeTruthy()
    expect(screen.getByText(/Enter your account email and we'll send you a link/i)).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'explorer@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Send reset link/i }))

    await waitFor(() => {
      expect(mockRequestPasswordReset).toHaveBeenCalledWith('explorer@example.com')
    })

    expect(
      screen.getByText(
        "We've sent a reset link to your email. It expires in 30 minutes. Check your spam folder too."
      )
    ).toBeTruthy()

    // Back to sign in
    fireEvent.click(screen.getByRole('button', { name: 'Back to sign in' }))
    expect(screen.getByRole('heading', { name: 'Welcome Back' })).toBeTruthy()
  })

  it('shows API error message when forgot-password fails', async () => {
    mockRequestPasswordReset.mockRejectedValue({
      response: { status: 429, data: { detail: 'Too many requests. Please try again later.' } },
    })

    render(<LoginPage initialMode="forgot" onLogin={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'explorer@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Send reset link/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Too many requests')
    })
  })
})

describe('ResetPasswordPage', () => {
  it('shows invalid-link state immediately when token is missing', () => {
    const onRequestNewLink = vi.fn()
    render(<ResetPasswordPage token="" onSuccess={vi.fn()} onRequestNewLink={onRequestNewLink} />)

    expect(screen.getByRole('alert').textContent).toContain('This reset link is invalid or has expired.')
    fireEvent.click(screen.getByRole('button', { name: /Request a new link/i }))
    expect(onRequestNewLink).toHaveBeenCalledOnce()
  })

  it('shows inline error when passwords do not match', async () => {
    render(<ResetPasswordPage token="tok123" onSuccess={vi.fn()} onRequestNewLink={vi.fn()} />)
    await screen.findByLabelText('New password')

    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'newpass123' } })
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'different123' } })
    fireEvent.click(screen.getByRole('button', { name: /Save new password/i }))

    expect(screen.getByRole('alert').textContent).toContain('Passwords do not match.')
    expect(mockResetPassword).not.toHaveBeenCalled()
  })

  it('stores token, clears hash, and calls onSuccess on valid reset', async () => {
    window.location.hash = '#reset-password?token=ValidToken_1'
    mockResetPassword.mockResolvedValue({ access_token: 'jwt-new', token_type: 'bearer' })
    const onSuccess = vi.fn()

    render(<ResetPasswordPage token="ValidToken_1" onSuccess={onSuccess} onRequestNewLink={vi.fn()} />)
    await screen.findByLabelText('New password')

    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'newpassword123' } })
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'newpassword123' } })
    fireEvent.click(screen.getByRole('button', { name: /Save new password/i }))

    await waitFor(() => {
      expect(mockResetPassword).toHaveBeenCalledWith('ValidToken_1', 'newpassword123')
      expect(onSuccess).toHaveBeenCalledOnce()
    })

    expect(localStorage.getItem(TOKEN_KEY)).toBe('jwt-new')
    expect(window.location.hash).toBe('')
    expect(window.location.href).not.toContain('ValidToken_1')
  })

  it('shows invalid-link state and Request a new link button on 400 error', async () => {
    mockResetPassword.mockRejectedValue({
      response: { status: 400, data: { detail: 'This reset link is invalid or has expired.' } },
    })
    const onRequestNewLink = vi.fn()

    render(<ResetPasswordPage token="expired" onSuccess={vi.fn()} onRequestNewLink={onRequestNewLink} />)
    await screen.findByLabelText('New password')

    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'newpassword123' } })
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'newpassword123' } })
    fireEvent.click(screen.getByRole('button', { name: /Save new password/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('This reset link is invalid or has expired.')
    })

    fireEvent.click(screen.getByRole('button', { name: /Request a new link/i }))
    expect(onRequestNewLink).toHaveBeenCalledOnce()
  })

  it('toggles password visibility independently on both fields', async () => {
    render(<ResetPasswordPage token="tok123" onSuccess={vi.fn()} onRequestNewLink={vi.fn()} />)
    const newPasswordInput = await screen.findByLabelText('New password')
    const confirmPasswordInput = screen.getByLabelText('Confirm password')

    expect(newPasswordInput.type).toBe('password')
    expect(confirmPasswordInput.type).toBe('password')

    const showButtons = screen.getAllByRole('button', { name: 'Show password' })
    expect(showButtons).toHaveLength(2)

    fireEvent.click(showButtons[0])
    expect(newPasswordInput.type).toBe('text')
    expect(confirmPasswordInput.type).toBe('password')

    fireEvent.click(showButtons[1])
    expect(confirmPasswordInput.type).toBe('text')

    const hideButtons = screen.getAllByRole('button', { name: 'Hide password' })
    expect(hideButtons).toHaveLength(2)
    fireEvent.click(hideButtons[0])
    expect(newPasswordInput.type).toBe('password')
  })
})

describe('ResetPasswordPage link check', () => {
  it('shows the expired state on open when the link was already used', async () => {
    mockCheckResetToken.mockRejectedValue({ response: { status: 400 } })
    render(<ResetPasswordPage token="used" onSuccess={vi.fn()} onRequestNewLink={vi.fn()} />)

    expect(await screen.findByRole('heading', { name: 'Link expired' })).toBeTruthy()
    expect(screen.queryByLabelText('New password')).toBeNull()
  })
})

describe('App hash routing', () => {
  it('renders ResetPasswordPage for #reset-password even when logged in and preserves #privacy', async () => {
    localStorage.setItem(TOKEN_KEY, 'existing-jwt')
    window.location.hash = '#reset-password?token=CaseSensitiveToken'

    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Choose a new password' })).toBeTruthy()
    expect(mockCheckResetToken).toHaveBeenCalledWith('CaseSensitiveToken')

    // Clicking hashchange to #privacy still opens LegalPage
    window.location.hash = '#privacy'
    fireEvent(window, new HashChangeEvent('hashchange'))
    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeTruthy()
  })

  it('returns to LoginPage forgot mode when clicking Request a new link', () => {
    window.location.hash = '#reset-password'

    render(<App />)
    expect(screen.getByRole('alert').textContent).toContain('This reset link is invalid or has expired.')

    fireEvent.click(screen.getByRole('button', { name: /Request a new link/i }))
    expect(window.location.hash).toBe('')
    expect(screen.getByRole('heading', { name: 'Reset your password' })).toBeTruthy()
  })
})
