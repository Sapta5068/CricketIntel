import { useState, type FormEvent } from 'react'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  User,
  Zap,
  CheckCircle2,
} from 'lucide-react'

import { useAuth } from '../context/useAuth'

interface RegisterProps {
  theme: 'dark' | 'light'
  onLogin: () => void
  onBackToHome: () => void
}

export default function Register({
  theme,
  onLogin,
  onBackToHome,
}: RegisterProps) {
  const { signUp, signInWithGoogle } = useAuth()

  const isDark = theme === 'dark'

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const inputClass = `w-full rounded-xl border py-3.5 pl-11 pr-12 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ${
    isDark
      ? 'border-white/10 bg-[#0c1423] text-white placeholder:text-slate-600'
      : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
  }`

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setError('')
    setSuccess(false)

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      await signUp(email.trim(), password, fullName.trim())

      setSuccess(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create your account. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleRegister = async () => {
    setError('')
    setGoogleLoading(true)

    try {
      await signInWithGoogle()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google registration failed. Please try again.',
      )

      setGoogleLoading(false)
    }
  }

  return (
    <div
      className={`min-h-screen overflow-hidden transition-colors ${
        isDark
          ? 'bg-[#080d19] text-white'
          : 'bg-[#f5f7fb] text-slate-900'
      }`}
    >
      <div className="relative flex min-h-screen items-center justify-center px-5 py-12">

        <div className="pointer-events-none absolute -left-40 top-10 h-100 w-100 rounded-full bg-blue-600/15 blur-[120px]" />

        <div className="pointer-events-none absolute -right-40 bottom-0 h-100 w-100 rounded-full bg-cyan-500/10 blur-[120px]" />

        <div className="relative w-full max-w-md">

          <button
            onClick={onBackToHome}
            className={`mb-8 flex items-center gap-2 text-sm font-semibold transition ${
              isDark
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <ArrowLeft size={17} />
            Back to Home
          </button>

          <div
            className={`rounded-3xl border p-7 shadow-2xl sm:p-9 ${
              isDark
                ? 'border-white/10 bg-[#101a2c] shadow-black/30'
                : 'border-slate-200 bg-white shadow-slate-200/60'
            }`}
          >

            <div className="mb-8 text-center">

              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">
                <Activity size={32} />
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight">
                Create Account
              </h1>

              <p className={`mt-3 text-sm ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}>
                Join CricketIntel and explore cricket intelligence.
              </p>

            </div>

            {error && (
              <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {error}
              </div>
            )}

            {success ? (
              <div className="py-6 text-center">

                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400">
                  <CheckCircle2 size={34} />
                </div>

                <h2 className="mt-6 text-xl font-bold">
                  Check Your Email!
                </h2>

                <p className={`mt-4 text-sm leading-7 ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  Your registration request was submitted successfully.
                  We've sent an email verification link to:
                </p>

                <p className="mt-3 break-all font-semibold text-blue-400">
                  {email}
                </p>

                <p className={`mt-4 text-xs leading-6 ${
                  isDark ? 'text-slate-500' : 'text-slate-400'
                }`}>
                  Please verify your email address before signing in.
                  Check your spam folder if you cannot find the email.
                </p>

                <button
                  onClick={onLogin}
                  className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-4 text-sm font-bold text-white transition hover:bg-blue-500"
                >
                  Go to Sign In
                  <ArrowRight size={17} />
                </button>

              </div>
            ) : (
              <>

                <button
                  type="button"
                  onClick={handleGoogleRegister}
                  disabled={googleLoading || loading}
                  className={`flex w-full items-center justify-center gap-3 rounded-xl border py-3.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    isDark
                      ? 'border-white/10 bg-white/5 text-white hover:bg-white/10'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <svg viewBox="0 0 48 48" className="h-5 w-5">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.73 6c4.51-4.17 7.05-10.32 7.05-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.56 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.94-2.13 15.92-5.8l-7.73-6c-2.14 1.44-4.88 2.3-8.19 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 43.62 14.62 48 24 48z"
                    />
                  </svg>

                  {googleLoading
                    ? 'Connecting to Google...'
                    : 'Sign Up with Google'}
                </button>

                <div className="my-7 flex items-center gap-4">
                  <div className={`h-px flex-1 ${
                    isDark ? 'bg-white/10' : 'bg-slate-200'
                  }`} />

                  <span className="text-xs font-semibold text-slate-500">
                    OR REGISTER WITH EMAIL
                  </span>

                  <div className={`h-px flex-1 ${
                    isDark ? 'bg-white/10' : 'bg-slate-200'
                  }`} />
                </div>

                <form onSubmit={handleRegister} className="space-y-5">

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Full Name
                    </label>

                    <div className="relative">
                      <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />

                      <input
                        type="text"
                        placeholder="Enter your full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className={inputClass}
                        required
                        autoComplete="name"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Email Address
                    </label>

                    <div className="relative">
                      <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />

                      <input
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={inputClass}
                        required
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Password
                    </label>

                    <div className="relative">
                      <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />

                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Minimum 8 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={inputClass}
                        required
                        minLength={8}
                        autoComplete="new-password"
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-400"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Confirm Password
                    </label>

                    <div className="relative">
                      <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />

                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="Re-enter your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className={inputClass}
                        required
                        autoComplete="new-password"
                      />

                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-400"
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || googleLoading}
                    className="group flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? 'Creating Account...' : 'Create Account'}

                    {!loading && (
                      <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                    )}
                  </button>

                </form>

                <div className="mt-7 border-t border-white/10 pt-6 text-center text-sm text-slate-400">
                  Already have an account?

                  <button
                    onClick={onLogin}
                    className="ml-2 font-bold text-blue-400 hover:text-cyan-400"
                  >
                    Sign In
                  </button>
                </div>

                <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <ShieldCheck size={15} className="text-emerald-400" />
                  Your account is protected by Supabase authentication.
                </div>

              </>
            )}

          </div>

          <p className="mt-7 text-center text-xs text-slate-500">
            <Zap size={12} className="mr-1 inline text-blue-400" />
            Cricket meets data. Decisions meet intelligence.
          </p>

        </div>
      </div>
    </div>
  )
}