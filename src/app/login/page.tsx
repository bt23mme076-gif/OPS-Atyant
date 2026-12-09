'use client'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { Eye, EyeOff, Loader2, ArrowRight } from 'lucide-react'
import { useLoginMutation } from '@/store/api/authApi'
import { useAppDispatch, useIsAuthenticated } from '@/store/hooks'
import { setCredentials } from '@/store/slices/authSlice'
import { extractErrorMessage } from '@/lib/utils'
import { AuthShell, AuthCard, BLUE, labelCls, authHeadingCls, reducedMotion } from '@/components/auth/AuthShell'

const schema = z.object({
  email:    z.string().email('Enter a valid email'),
  password: z.string().min(6, 'At least 6 characters'),
})
type Form = z.infer<typeof schema>

const MODULES = ['Tasks', 'Mentor Invites', 'Session Requests', 'Hire Leads', 'Outreach', 'Student Journeys', 'Content', 'LinkedIn', 'Command Centre']
// Decorative only — example lines for the typewriter, not real task data.
const MISSIONS = ['ping the mentors before lunch', 'match a student to a mentor', 'chase the hire leads', 'log the session notes', 'close the loop. ship it.']

const inputCls = 'w-full px-3.5 py-2.5 rounded-lg text-sm border border-white/15 bg-white/5 text-white placeholder:text-white/25 focus:outline-none focus:border-blue-400 focus:bg-white/[0.08] transition-colors'

function useTypewriter(lines: string[]) {
  const [text, setText] = useState('')
  useEffect(() => {
    if (reducedMotion()) { setText(lines[0]); return }
    let n = 0, i = 0, dir = 1, t: ReturnType<typeof setTimeout>
    const tick = () => {
      i += dir
      setText(lines[n].slice(0, i))
      let delay = dir > 0 ? 55 : 22
      if (dir > 0 && i === lines[n].length) { dir = -1; delay = 1700 }
      else if (dir < 0 && i === 0) { dir = 1; n = (n + 1) % lines.length; delay = 350 }
      t = setTimeout(tick, delay)
    }
    t = setTimeout(tick, 600)
    return () => clearTimeout(t)
  }, [lines])
  return text
}

// null until mounted so server and client render the same markup
function useNow() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])
  return now
}

export default function LoginPage() {
  const dispatch = useAppDispatch()
  const isAuth   = useIsAuthenticated()
  const [showPw, setShowPw] = useState(false)
  const [login, { isLoading }] = useLoginMutation()
  const typed = useTypewriter(MISSIONS)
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

  const ist = { timeZone: 'Asia/Kolkata' }
  const [hh, mm, ss] = now ? now.toLocaleTimeString('en-GB', { ...ist, hour12: false }).split(':') : ['--', '--', '--']
  const date = now ? now.toLocaleDateString('en-GB', { ...ist, weekday: 'short', day: '2-digit', month: 'short' }) : ''
  const hr = Number(hh)
  const greeting = !now ? 'Hello' : hr < 5 ? 'Burning the midnight oil' : hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <AuthShell className="w-full max-w-[1500px] mx-auto grid lg:grid-cols-12 gap-4 p-4 lg:p-10 content-center">
      {/* console */}
      <div className="hidden lg:grid lg:col-span-7 grid-cols-6 gap-4">
        <section className="login-tile login-rise col-span-6 p-8 xl:p-10">
          <svg aria-hidden viewBox="0 0 400 400" className="hidden xl:block absolute -right-24 -bottom-28 w-[420px] h-[420px]" fill="none">
            <circle cx="200" cy="200" r="185" stroke="white" strokeOpacity=".1" strokeDasharray="4 8" />
            <circle cx="200" cy="200" r="130" stroke="white" strokeOpacity=".14" />
            <circle cx="200" cy="200" r="75" stroke={BLUE} strokeOpacity=".8" strokeDasharray="2 6" />
            <g className="animate-spin motion-reduce:animate-none" style={{ transformOrigin: '200px 200px', animationDuration: '30s' }}>
              <circle cx="330" cy="200" r="7" fill="#16A34A" />
              <circle cx="200" cy="15" r="6" fill="#D97706" />
              <circle cx="125" cy="200" r="5" fill="#DC2626" />
            </g>
            <circle cx="200" cy="200" r="44" fill={BLUE} fillOpacity=".25" />
            <circle cx="200" cy="200" r="30" fill={BLUE} />
          </svg>
          <div className="relative">
            <p className={labelCls}>Atyant // OPS console</p>
            <h1 className={`${authHeadingCls} mt-5 whitespace-nowrap text-5xl xl:text-6xl leading-[1.02]`}>
              Clock in.<br />Grab tasks.<br />
              <span className="inline-block -rotate-1 mt-2 px-3 pb-1 rounded-lg" style={{ background: BLUE }}>Ship it.</span>
            </h1>
            <div aria-hidden className="mt-8 max-w-md rounded-lg border border-white/10 font-mono text-sm" style={{ background: 'rgba(15,23,42,0.85)' }}>
              <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/10">
                {['#DC2626', '#D97706', '#16A34A'].map(c => <span key={c} className="w-2.5 h-2.5 rounded-full" style={{ background: c }} />)}
                <span className="ml-2 text-[10px] text-white/30">today.mission</span>
              </div>
              <div className="px-3 py-3 text-white/80 h-11">
                <span style={{ color: '#16A34A' }}>›</span> {typed}<span className="login-caret text-white/60">▍</span>
              </div>
            </div>
          </div>
        </section>

        <section className="login-tile login-rise col-span-2 p-5 flex flex-col justify-between gap-4" style={{ animationDelay: '0.1s' }}>
          <p className={labelCls}>IST{date && ` · ${date}`}</p>
          <p className="font-mono font-semibold tabular-nums text-4xl xl:text-5xl leading-none">
            {hh}:{mm}<span className="text-xl text-white/30">:{ss}</span>
          </p>
          <p className="text-xs text-white/50">{greeting}, operator.</p>
        </section>

        <section className="login-tile login-rise col-span-4 p-5" style={{ animationDelay: '0.2s' }}>
          <p className={`${labelCls} mb-3`}>Inside OPS</p>
          <ul className="relative flex flex-wrap gap-2">
            {MODULES.map(m => (
              <li key={m} className="px-2.5 py-1.5 rounded-md border border-white/10 text-xs text-white/60 cursor-default transition-colors hover:bg-[#2563EB] hover:border-transparent hover:text-white">{m}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* sign in */}
      <AuthCard label="Auth required" className="lg:col-span-5">
        <h2 className={`${authHeadingCls} mb-1 whitespace-nowrap text-[22px] xl:text-[28px]`}>Who goes there?</h2>
        <p className="text-sm text-white/50 mb-7">Use your Atyant team account</p>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-white/60 mb-1.5">Email</label>
            <input id="email" type="email" autoComplete="email" placeholder="you@atyant.in" {...register('email')} className={inputCls} />
            {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-medium text-white/60 mb-1.5">Password</label>
            <div className="relative">
              <input id="password" type={showPw ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" {...register('password')} className={`${inputCls} pr-10`} />
              <button type="button" onClick={() => setShowPw(v => !v)} aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70 transition-colors">
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>}
          </div>
          <div className="flex justify-end">
            <a href="/forgot-password" className="text-xs text-blue-400 hover:text-blue-300 transition-colors">Forgot password?</a>
          </div>
          <button type="submit" disabled={isLoading}
            className="btn btn-primary group w-full !py-3 !text-sm !font-semibold !rounded-lg shadow-[0_0_32px_rgba(37,99,235,0.55)] hover:shadow-[0_0_44px_rgba(37,99,235,0.8)]">
            {isLoading && <Loader2 size={14} className="animate-spin" />}
            {isLoading ? 'Signing in…' : 'Enter OPS'}
            {!isLoading && <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />}
          </button>
        </form>
      </AuthCard>
    </AuthShell>
  )
}
