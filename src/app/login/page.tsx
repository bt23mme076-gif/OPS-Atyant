'use client'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { useLoginMutation } from '@/store/api/authApi'
import { useAppDispatch, useIsAuthenticated } from '@/store/hooks'
import { setCredentials } from '@/store/slices/authSlice'
import { extractErrorMessage } from '@/lib/utils'
import { AuthShell, AuthCard, authHeadingCls } from '@/components/auth/AuthShell'

const schema = z.object({
  email:    z.string().email('Enter a valid email'),
  password: z.string().min(6, 'At least 6 characters'),
})
type Form = z.infer<typeof schema>

// null until mounted so server and client render the same markup
function useNow() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t) }, [])
  return now
}

export default function LoginPage() {
  const dispatch = useAppDispatch()
  const isAuth   = useIsAuthenticated()
  const [showPw, setShowPw] = useState(false)
  const [login, { isLoading }] = useLoginMutation()
  const now = useNow()

  useEffect(() => { if (isAuth) window.location.href = '/dashboard' }, [isAuth])

  const { register, handleSubmit, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema) })

  async function onSubmit(data: Form) {
    try {
      const result = await login({ email: data.email.toLowerCase().trim(), password: data.password }).unwrap()
      dispatch(setCredentials({ user: result.user, token: result.token }))
      toast.success(`Welcome back, ${result.user.name.split(' ')[0]}!`)
      window.location.href = '/dashboard'
    } catch (err) { toast.error(extractErrorMessage(err)) }
  }

  const ist = { timeZone: 'Asia/Kolkata' } as const

  return (
    <AuthShell className="w-full max-w-[1500px] mx-auto grid lg:grid-cols-12 items-center gap-12 px-6 lg:px-12 py-10">
      <div className="lg:col-span-7">
        <h1 className="auth-serif font-normal leading-[0.95] tracking-[-0.03em] text-[clamp(3rem,6.2vw,7.5rem)]">
          Clock in.<br />
          <em className="font-light">Grab your tasks.</em><br />
          <span className="relative inline-block">
            Ship it.
            <svg aria-hidden viewBox="0 0 240 16" preserveAspectRatio="none" className="absolute left-0 -bottom-[0.12em] w-full h-[0.14em]" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round">
              <path d="M3 9c40-6 92-7 140-3 32 2 60 1 94-3" />
              <path d="M30 13c50-4 110-4 170-3" strokeOpacity=".6" />
            </svg>
          </span>
        </h1>
        <p className="mt-10 max-w-sm text-[15px] leading-relaxed text-white/90">
          The back office of Atyant. Mentors, students, sessions, and the hundred small things that keep them moving.
        </p>
      </div>

      <div className="relative lg:col-span-5 flex justify-center lg:justify-end">
        <div aria-hidden className="auth-hand hidden xl:block absolute -left-24 top-6 -rotate-6 text-[26px] leading-none text-white">
          your tasks are waiting
          <svg viewBox="0 0 130 50" className="ml-16 mt-1 w-28" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 8c30 30 70 38 118 26" />
            <path d="M106 24l17 10-15 11" />
          </svg>
        </div>

        <AuthCard label="Time card">
          <h2 className={`${authHeadingCls} text-[28px] mb-1`}>Sign in</h2>
          <p className="text-sm text-slate-600 mb-6">Use your Atyant team account.</p>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div>
              <label htmlFor="email" className="label block mb-1">Email</label>
              <input id="email" type="email" autoComplete="email" placeholder="you@atyant.in" {...register('email')} className="input" />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
            </div>
            <div>
              <div className="flex items-baseline justify-between mb-1">
                <label htmlFor="password" className="label">Password</label>
                <a href="/forgot-password" className="text-xs text-[#2563EB] hover:underline">Forgot it?</a>
              </div>
              <div className="relative">
                <input id="password" type={showPw ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" {...register('password')} className="input pr-10" />
                <button type="button" onClick={() => setShowPw(v => !v)} aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
            </div>
            <button type="submit" disabled={isLoading} className="btn btn-primary w-full !py-2.5 !text-sm !font-semibold">
              {isLoading && <Loader2 size={14} className="animate-spin" />}
              {isLoading ? 'Signing in…' : 'Clock in'}
            </button>
          </form>

          <div className="mt-7 flex items-end justify-between gap-4">
            <p className="max-w-[11rem] text-xs leading-relaxed text-slate-500">Access is restricted to Atyant team members.</p>
            {now && (
              <div aria-hidden className="auth-stamp flex-shrink-0 border-[3px] border-double px-2.5 py-1 text-center font-mono font-bold uppercase leading-tight" style={{ color: '#DC2626', borderColor: '#DC2626' }}>
                <div className="text-base">{now.toLocaleTimeString('en-GB', { ...ist, hour: '2-digit', minute: '2-digit' })} IST</div>
                <div className="text-[10px]">{now.toLocaleDateString('en-GB', { ...ist, weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</div>
              </div>
            )}
          </div>
        </AuthCard>
      </div>
    </AuthShell>
  )
}
