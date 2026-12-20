import { useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react'

import { useAuth } from '../context/useAuth'

interface ForgotPasswordProps {
  theme: 'dark' | 'light'
  onBackToLogin: () => void
}

export default function ForgotPassword({
  theme,
  onBackToLogin,
}: ForgotPasswordProps) {
  const { resetPassword } = useAuth()

  const isDark = theme === 'dark'

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setError('')
    setLoading(true)

    try {
      await resetPassword(email.trim())
      setSuccess(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send the password reset email.',
      )
    } finally {
      setLoading(false)
    }
  }

  const inputClass = `w-full rounded-xl border py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ${
    isDark
      ? 'border-white/10 bg-[#0c1423] text-white placeholder:text-slate-600'
      : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
  }`

  return (
    <div
      className={`min-h-screen flex items-center justify-center overflow-hidden px-5 py-12 ${
        isDark
          ? 'bg-[#080d19] text-white'
          : 'bg-[#f5f7fb] text-slate-900'
      }`}
    >
      <div className="relative w-full max-w-md">

        <div className="pointer-events-none absolute -left-40 -top-20 h-80 w-80 rounded-full bg-blue-600/15 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-20 -right-40 h-80 w-80 rounded-full bg-cyan-500/10 blur-[120px]" />

        <div className="relative">

          <button
            onClick={onBackToLogin}
            className={`mb-8 flex items-center gap-2 text-sm font-semibold transition ${
              isDark
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <ArrowLeft size={17} />
            Back to Sign In
          </button>

          <div
            className={`rounded-3xl border p-7 shadow-2xl sm:p-9 ${
              isDark
                ? 'border-white/10 bg-[#101a2c] shadow-black/30'
                : 'border-slate-200 bg-white shadow-slate-200/60'
            }`}
          >

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">
              <LockKeyhole size={30} />
            </div>

            {success ? (
              <div className="mt-7 text-center">

                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400">
                  <CheckCircle2 size={30} />
                </div>

                <h1 className="mt-6 text-2xl font-extrabold">
                  Check Your Email
                </h1>

                <p className={`mt-4 text-sm leading-7 ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  If an account exists for this email address, a password
                  recovery link will be sent to:
                </p>

                <p className="mt-3 break-all font-semibold text-blue-400">
                  {email}
                </p>

                <p className="mt-4 text-xs leading-6 text-slate-500">
                  Follow the instructions in the email to reset your password.
                  Check your spam folder if necessary.
                </p>

                <button
                  onClick={onBackToLogin}
                  className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-4 text-sm font-bold text-white transition hover:bg-blue-500"
                >
                  Return to Sign In
                  <ArrowRight size={17} />
                </button>

              </div>
            ) : (
              <>

                <div className="mt-7 text-center">
                  <h1 className="text-2xl font-extrabold">
                    Forgot Password?
                  </h1>

                  <p className={`mt-3 text-sm leading-7 ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Don't worry! Enter your registered email address and
                    we'll send you a password recovery link.
                  </p>
                </div>

                {error && (
                  <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-8 space-y-5">

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Registered Email Address
                    </label>

                    <div className="relative">
                      <Mail
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                      />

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

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? 'Sending Recovery Email...' : 'Send Reset Link'}
                    {!loading && <ArrowRight size={18} />}
                  </button>

                </form>

                <div className="mt-7 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <ShieldCheck size={15} className="text-emerald-400" />
                  Secure password recovery powered by Supabase.
                </div>

              </>
            )}

          </div>
        </div>
      </div>
    </div>
  )
}