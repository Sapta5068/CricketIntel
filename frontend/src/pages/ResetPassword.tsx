import { useState, type FormEvent } from 'react'
import {
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowLeft,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

import { useAuth } from '../context/useAuth'

interface ResetPasswordProps {
  theme: 'dark' | 'light'
  onBackToLogin: () => void
}

export default function ResetPassword({
  theme,
  onBackToLogin,
}: ResetPasswordProps) {
  const { updatePassword } = useAuth()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const isDark = theme === 'dark'

  const inputClass = `w-full rounded-xl border py-3 pl-11 pr-12 text-sm outline-none transition ${
    isDark
      ? 'border-white/10 bg-[#111b2d] text-white placeholder:text-slate-500 focus:border-blue-500'
      : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-500'
  }`

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      setLoading(true)

      await updatePassword(password)

      setSuccess(true)
      setPassword('')
      setConfirmPassword('')
    } catch (err) {
      console.error('Password reset failed:', err)

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update your password. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className={`relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 ${
        isDark
          ? 'bg-[#080e1a] text-white'
          : 'bg-[#f5f7fb] text-slate-900'
      }`}
    >
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-80 w-80 rounded-full bg-blue-500/10 blur-[100px]" />
        <div className="absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-indigo-500/10 blur-[100px]" />
      </div>

      <div
        className={`relative w-full max-w-md rounded-2xl border p-6 shadow-2xl sm:p-8 ${
          isDark
            ? 'border-white/10 bg-[#0d1728]/95 shadow-black/30'
            : 'border-slate-200 bg-white shadow-slate-200/60'
        }`}
      >
        {/* Logo */}
        <div className="mb-8 flex justify-center">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-600/20">
              <ShieldCheck size={23} className="text-white" />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight">
                Cricket<span className="text-blue-500">Intel</span>
              </h1>

              <p
                className={`text-[10px] font-medium uppercase tracking-[2px] ${
                  isDark ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                Auction Intelligence
              </p>
            </div>
          </div>
        </div>

        {success ? (
          /* Success state */
          <div className="py-5 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10">
              <CheckCircle2
                size={34}
                className="text-emerald-500"
              />
            </div>

            <h2 className="mb-2 text-2xl font-bold">
              Password Updated!
            </h2>

            <p
              className={`mb-7 text-sm leading-6 ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Your CricketIntel password has been changed successfully.
              You can now sign in using your new password.
            </p>

            <button
              type="button"
              onClick={onBackToLogin}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Continue to Sign In
              <ArrowLeft size={16} className="rotate-180" />
            </button>
          </div>
        ) : (
          <>
            {/* Heading */}
            <div className="mb-7 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10">
                <LockKeyhole
                  size={26}
                  className="text-blue-500"
                />
              </div>

              <h2 className="mb-2 text-2xl font-bold">
                Reset Password
              </h2>

              <p
                className={`text-sm leading-6 ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Create a new secure password for your CricketIntel account.
              </p>
            </div>

            {/* Error message */}
            {error && (
              <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                <AlertCircle
                  size={17}
                  className="mt-0.5 shrink-0"
                />

                <p>{error}</p>
              </div>
            )}

            {/* Password form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* New password */}
              <div>
                <label
                  htmlFor="new-password"
                  className={`mb-2 block text-xs font-semibold ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  New Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${
                      isDark ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  />

                  <input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className={inputClass}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className={`absolute right-3.5 top-1/2 -translate-y-1/2 ${
                      isDark ? 'text-slate-500 hover:text-white' : 'text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>

                <p
                  className={`mt-2 text-[11px] ${
                    isDark ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  Use at least 8 characters.
                </p>
              </div>

              {/* Confirm password */}
              <div>
                <label
                  htmlFor="confirm-password"
                  className={`mb-2 block text-xs font-semibold ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  Confirm New Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${
                      isDark ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  />

                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className={inputClass}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword((previous) => !previous)
                    }
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    className={`absolute right-3.5 top-1/2 -translate-y-1/2 ${
                      isDark ? 'text-slate-500 hover:text-white' : 'text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                    Updating Password...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={17} />
                    Update Password
                  </>
                )}
              </button>
            </form>

            {/* Back to login */}
            <button
              type="button"
              onClick={onBackToLogin}
              className={`mt-6 flex w-full items-center justify-center gap-2 text-xs font-semibold transition ${
                isDark
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <ArrowLeft size={14} />
              Back to Sign In
            </button>
          </>
        )}

        {/* Footer */}
        <div
          className={`mt-8 border-t pt-5 text-center text-[10px] ${
            isDark
              ? 'border-white/5 text-slate-600'
              : 'border-slate-100 text-slate-400'
          }`}
        >
          © 2026 CricketIntel · IPL Auction Intelligence
        </div>
      </div>
    </div>
  )
}