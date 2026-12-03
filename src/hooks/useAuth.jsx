import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const signUpWithEmail = useCallback(async (email, password, fullName) => {
    return supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
  }, [])

  // Confirms the 6-digit code from the "Confirm signup" email (see the
  // {{ .Token }} template — that's what makes it a code, not a link).
  const verifySignupOtp = useCallback(async (email, token) => {
    return supabase.auth.verifyOtp({ email, token, type: 'signup' })
  }, [])

  const resendSignupOtp = useCallback(async (email) => {
    return supabase.auth.resend({ type: 'signup', email })
  }, [])

  const signInWithEmail = useCallback(async (email, password) => {
    return supabase.auth.signInWithPassword({ email, password })
  }, [])

  const signInWithMagicLink = useCallback(async (email) => {
    return supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    })
  }, [])

  // provider: 'google' | 'facebook' — both free, no per-message cost like SMS OTP had.
  const signInWithOAuth = useCallback(async (provider) => {
    return supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/dashboard` },
    })
  }, [])

  const sendPasswordReset = useCallback(async (email) => {
    return supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
  }, [])

  const updatePassword = useCallback(async (newPassword) => {
    return supabase.auth.updateUser({ password: newPassword })
  }, [])

  // A real auth field, not metadata — this is what triggers Supabase's
  // "Change Email Address" confirmation email (the template you just
  // styled). The email doesn't actually change until the link is clicked.
  const updateEmail = useCallback(async (newEmail) => {
    return supabase.auth.updateUser({ email: newEmail })
  }, [])

  // Business profile fields (name, logo, currency) live on the auth user's
  // metadata — no extra table needed for these.
  const updateProfile = useCallback(async (fields) => {
    return supabase.auth.updateUser({ data: fields })
  }, [])

  const signOut = useCallback(async () => {
    return supabase.auth.signOut()
  }, [])

  // Needed after anything that changes user_metadata from the SERVER side
  // (an admin API call in an edge function, like verify-payment granting a
  // plan) — the client's cached session has no way to know that happened
  // on its own. This asks Supabase for a fresh session/JWT, which picks up
  // whatever changed.
  const refreshUser = useCallback(async () => {
    const { data, error } = await supabase.auth.refreshSession()
    if (!error && data?.session) setSession(data.session)
    return { data, error }
  }, [])

  const value = {
    session,
    user: session?.user ?? null,
    loading,
    signUpWithEmail,
    verifySignupOtp,
    resendSignupOtp,
    signInWithEmail,
    signInWithMagicLink,
    signInWithOAuth,
    sendPasswordReset,
    updatePassword,
    updateEmail,
    updateProfile,
    refreshUser,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
