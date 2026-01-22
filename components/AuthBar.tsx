'use client'

import React, { useMemo, useState } from 'react'
import { db } from '@/db/instant'

export default function AuthBar() {
  const { isLoading, user } = db.useAuth()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const userLabel = useMemo(() => {
    if (!user) return null
    if ((user as any).isGuest) return 'Guest'
    return user.email || 'Signed in'
  }, [user])

  const onSignInGuest = async () => {
    setError(null)
    setBusy(true)
    try {
      await (db.auth as any).signInAsGuest()
    } catch (e: any) {
      setError(e?.body?.message || e?.message || 'Failed to sign in as guest')
    } finally {
      setBusy(false)
    }
  }

  const onSendCode = async () => {
    setError(null)
    setBusy(true)
    try {
      await (db.auth as any).sendMagicCode({ email })
      setSentTo(email)
      setCode('')
    } catch (e: any) {
      setError(e?.body?.message || e?.message || 'Failed to send code')
    } finally {
      setBusy(false)
    }
  }

  const onVerifyCode = async () => {
    if (!sentTo) return
    setError(null)
    setBusy(true)
    try {
      await (db.auth as any).signInWithMagicCode({ email: sentTo, code })
      setSentTo(null)
      setCode('')
    } catch (e: any) {
      setError(e?.body?.message || e?.message || 'Invalid code')
    } finally {
      setBusy(false)
    }
  }

  const onSignOut = async () => {
    setError(null)
    setBusy(true)
    try {
      await (db.auth as any).signOut()
      setSentTo(null)
      setCode('')
    } catch (e: any) {
      setError(e?.body?.message || e?.message || 'Failed to sign out')
    } finally {
      setBusy(false)
    }
  }

  if (isLoading) {
    return <div className="authbar authbar-muted">Loading…</div>
  }

  if (!user) {
    return (
      <div className="authbar">
        <button type="button" className="auth-btn" onClick={onSignInGuest} disabled={busy}>
          Continue as Guest
        </button>

        <div className="auth-divider" aria-hidden="true" />

        {sentTo ? (
          <div className="auth-magic">
            <div className="auth-magic-row">
              <input
                className="auth-input"
                type="text"
                inputMode="numeric"
                placeholder="Code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <button type="button" className="auth-btn" onClick={onVerifyCode} disabled={busy || code.trim() === ''}>
                Verify
              </button>
            </div>
            <div className="auth-meta">Code sent to {sentTo}</div>
          </div>
        ) : (
          <div className="auth-magic">
            <div className="auth-magic-row">
              <input
                className="auth-input"
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="button" className="auth-btn" onClick={onSendCode} disabled={busy || email.trim() === ''}>
                Send code
              </button>
            </div>
          </div>
        )}

        {error ? <div className="auth-error">{error}</div> : null}
      </div>
    )
  }

  return (
    <div className="authbar">
      <div className="auth-user">
        <span className="auth-user-label">{userLabel}</span>
      </div>
      <button type="button" className="auth-btn" onClick={onSignOut} disabled={busy}>
        Sign out
      </button>
      {error ? <div className="auth-error">{error}</div> : null}
    </div>
  )
}

