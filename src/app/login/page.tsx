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

const schema = z.object({
  email:    z.string().email('Enter a valid email'),
  password: z.string().min(6, 'At least 6 characters'),
})
type Form = z.infer<typeof schema>

const SIDEBAR = '#1E293B' // same frame colour as .ops-sidebar

const TICKER = ['Tasks', 'Mentor Invites', 'Session Requests', 'Hire Leads', 'Outreach', 'Student Journeys', 'Content', 'LinkedIn', 'Command Centre']

// Decorative only — illustrates the kind of work that lives inside OPS. Colours are the app's status tokens.
const CARDS = [
  { tag: 'OUTREACH', title: 'Ping the mentors before lunch', fg: 'var(--color-success)', bg: 'var(--color-success-bg)', pos: 'left-0 top-4 -rotate-6',     delay: '0s',  done: true  },
  { tag: 'SESSIONS', title: 'Match a student to a mentor',   fg: 'var(--color-primary)', bg: '#EFF6FF',                 pos: 'right-0 top-32 rotate-3',   delay: '-2s', done: false },
  { tag: 'SHIP',     title: 'Close the loop. Log it.',       fg: 'var(--color-warning)', bg: 'var(--color-warning-bg)', pos: 'left-8 bottom-4 -rotate-2', delay: '-4s', done: false },
]

export default function LoginPage() {
  const dispatch = useAppDispatch()
  const isAuth   = useIsAuthenticated()
  const [showPw, setShowPw] = useState(false)
  const [login, { isLoading }] = useLoginMutation()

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

  const logo = (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#2563EB]">
        <span className="text-white font-bold text-sm">A</span>
      </div>
      <div>
        <div className="text-white font-bold text-base leading-tight tracking-tight">Atyant</div>
        <div className="text-[10px] text-white/40 uppercase tracking-widest">OPS — Internal</div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex flex-col lg:flex-row" style={{ background: 'var(--color-bg)' }}>
      {/* mobile bar — mirrors .ops-mobile-bar */}
      <div className="lg:hidden flex items-center px-4 flex-shrink-0" style={{ background: SIDEBAR, height: 'var(--topbar-height)' }}>{logo}</div>

      {/* pitch — sidebar frame */}
      <div className="hidden lg:flex relative flex-1 flex-col overflow-hidden text-white" style={{ background: SIDEBAR }}>
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse at 40% 45%, black 15%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 40% 45%, black 15%, transparent 75%)',
        }} />
        <div aria-hidden className="pointer-events-none absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full blur-[140px] opacity-40 bg-[#2563EB]" />

        <div className="relative flex-1 flex flex-col p-12 xl:p-16">
          {logo}
          <div className="flex-1 flex items-center justify-between gap-10">
            <div>
              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-widest mb-6"
                style={{ background: 'var(--color-warning-bg)', color: 'var(--color-warning)' }}>
                <span className="w-1.5 h-1.5 rounded-full animate-pulse motion-reduce:animate-none" style={{ background: 'var(--color-warning)' }} /> Team eyes only
              </span>
              <h1 className="whitespace-nowrap text-5xl min-[1800px]:text-7xl font-bold leading-[1.05] tracking-tight">
                Clock in.<br />Grab your tasks.<br />
                <span className="inline-block -rotate-1 mt-2 px-3 pb-1 rounded-lg bg-[#2563EB]">Ship it.</span>
              </h1>
              <p className="mt-8 max-w-md text-white/50 leading-relaxed">
                The engine room of Atyant. Building the mentorship layer India needs — one task at a time.
              </p>
            </div>

            {/* illustration: orbit + floating task cards */}
            <div aria-hidden className="hidden 2xl:block relative w-[400px] h-[400px] flex-shrink-0">
              <svg viewBox="0 0 400 400" className="absolute inset-0 w-full h-full" fill="none">
                <circle cx="200" cy="200" r="185" stroke="white" strokeOpacity=".1" strokeDasharray="4 8" />
                <circle cx="200" cy="200" r="130" stroke="white" strokeOpacity=".14" />
                <circle cx="200" cy="200" r="75" stroke="#2563EB" strokeOpacity=".7" strokeDasharray="2 6" />
                <g className="animate-spin motion-reduce:animate-none" style={{ transformOrigin: '200px 200px', animationDuration: '40s' }}>
                  <circle cx="330" cy="200" r="7" fill="#16A34A" />
                  <circle cx="200" cy="15" r="5" fill="#D97706" />
                  <circle cx="125" cy="200" r="4" fill="#DC2626" />
                </g>
                <circle cx="200" cy="200" r="44" fill="#2563EB" fillOpacity=".25" />
                <circle cx="200" cy="200" r="30" fill="#2563EB" />
                <text x="200" y="210" textAnchor="middle" fill="white" fontWeight="700" fontSize="28">A</text>
                <path d="M360 55 l4 12 12 4 -12 4 -4 12 -4 -12 -12 -4 12 -4z" fill="white" fillOpacity=".8" />
                <path d="M45 320 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="white" fillOpacity=".5" />
              </svg>
              {CARDS.map(c => (
                <div key={c.tag} className={`absolute ${c.pos}`}>
                  <div className="login-float" style={{ animationDelay: c.delay }}>
                    <div className="card w-52 p-3.5 shadow-xl">
                      <span className="inline-block text-[10px] font-semibold tracking-widest px-2 py-0.5 rounded-full mb-2.5" style={{ background: c.bg, color: c.fg }}>{c.tag}</span>
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white"
                          style={c.done ? { background: c.fg, borderColor: c.fg } : { borderColor: 'var(--color-border)' }}>
                          {c.done && '✓'}
                        </span>
                        <p className={`text-sm font-medium leading-snug ${c.done ? 'text-slate-400 line-through' : 'text-slate-900'}`}>{c.title}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ticker */}
        <div aria-hidden className="relative border-t border-white/10 overflow-hidden py-3">
          <div className="login-marquee flex w-max whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.25em] text-white/40">
            {[...TICKER, ...TICKER].map((t, i) => (
              <span key={i} className="flex items-center gap-8 pr-8">{t}<span className="w-1 h-1 rounded-full bg-[#2563EB]" /></span>
            ))}
          </div>
        </div>
      </div>

      {/* sign in — content frame */}
      <div className="flex-1 lg:flex-none lg:w-[460px] flex items-center justify-center p-6 lg:p-10">
        <div className="card w-full max-w-sm p-8 shadow-sm">
          <div className="mb-7">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">Welcome back</h2>
            <p className="text-sm text-slate-600">Sign in with your Atyant team account</p>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div>
              <label htmlFor="email" className="label block mb-1">Email</label>
              <input id="email" type="email" autoComplete="email" placeholder="you@atyant.in" {...register('email')} className="input" />
              {errors.email && <p className="mt-1 text-xs" style={{ color: 'var(--color-danger)' }}>{errors.email.message}</p>}
            </div>
            <div>
              <label htmlFor="password" className="label block mb-1">Password</label>
              <div className="relative">
                <input id="password" type={showPw ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" {...register('password')} className="input pr-10" />
                <button type="button" onClick={() => setShowPw(v => !v)} aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs" style={{ color: 'var(--color-danger)' }}>{errors.password.message}</p>}
            </div>
            <div className="flex justify-end">
              <a href="/forgot-password" className="text-xs text-[#2563EB] hover:underline">Forgot password?</a>
            </div>
            <button type="submit" disabled={isLoading} className="btn btn-primary group w-full !py-2.5 !text-sm !font-semibold">
              {isLoading && <Loader2 size={14} className="animate-spin" />}
              {isLoading ? 'Signing in…' : 'Sign in'}
              {!isLoading && <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />}
            </button>
          </form>
          <p className="mt-6 text-center text-xs text-slate-400">Access restricted to Atyant team members.</p>
        </div>
      </div>
    </div>
  )
}
