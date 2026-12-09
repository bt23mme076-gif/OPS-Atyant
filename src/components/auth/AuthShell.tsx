'use client'
import { useEffect, useRef } from 'react'
import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const BLUE = '#2563EB' // --color-primary; Tailwind's `primary` is a different (violet) value
export const labelCls = 'font-mono text-[10px] uppercase tracking-[0.25em] text-white/40'
export const authHeadingCls = 'font-display font-extrabold tracking-tight text-white'
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const BG_WORDS = 'CLOCK IN · GRAB TASKS · SHIP IT · '

/** Drifting node network that links up to the cursor — the mentor ↔ student graph. */
function Network() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext('2d')!
    const still = reducedMotion()
    let w = 0, h = 0, raf = 0
    const mouse = { x: -999, y: -999 }
    const pts = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.0005, vy: (Math.random() - 0.5) * 0.0005 }))
    const line = (x1: number, y1: number, x2: number, y2: number, style: string) => {
      ctx.strokeStyle = style; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
    }
    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      for (const p of pts) { p.x = (p.x + p.vx + 1) % 1; p.y = (p.y + p.vy + 1) % 1 }
      for (let i = 0; i < pts.length; i++) {
        const ax = pts[i].x * w, ay = pts[i].y * h
        for (let j = i + 1; j < pts.length; j++) {
          const bx = pts[j].x * w, by = pts[j].y * h, d = Math.hypot(ax - bx, ay - by)
          if (d < 150) line(ax, ay, bx, by, `rgba(37,99,235,${(1 - d / 150) * 0.45})`)
        }
        const dm = Math.hypot(ax - mouse.x, ay - mouse.y), near = dm < 220
        if (near) line(ax, ay, mouse.x, mouse.y, `rgba(255,255,255,${(1 - dm / 220) * 0.5})`)
        ctx.fillStyle = near ? '#fff' : 'rgba(148,163,184,0.6)'
        ctx.beginPath(); ctx.arc(ax, ay, near ? 2.2 : 1.4, 0, Math.PI * 2); ctx.fill()
      }
      if (!still) raf = requestAnimationFrame(draw)
    }
    const resize = () => {
      const d = window.devicePixelRatio || 1
      w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d
      ctx.setTransform(d, 0, 0, d, 0, 0)
      if (still) draw()
    }
    const move = (e: MouseEvent) => { const r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top }
    resize()
    if (!still) draw()
    window.addEventListener('resize', resize)
    window.addEventListener('mousemove', move)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('mousemove', move) }
  }, [])
  return <canvas ref={ref} aria-hidden className="absolute inset-0 w-full h-full" />
}

function spotlight(e: ReactMouseEvent<HTMLElement>) {
  e.currentTarget.querySelectorAll<HTMLElement>('.login-tile').forEach(t => {
    const r = t.getBoundingClientRect()
    t.style.setProperty('--x', `${e.clientX - r.left}px`)
    t.style.setProperty('--y', `${e.clientY - r.top}px`)
  })
}

function tilt(e: ReactMouseEvent<HTMLDivElement>) {
  const r = e.currentTarget.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
  e.currentTarget.style.transform = `perspective(1000px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`
}

/** Full-page frame for the signed-out pages: live network, moving backdrop type, header and footer. */
export function AuthShell({ children, className = 'flex items-center justify-center p-4 lg:p-10' }: { children: ReactNode; className?: string }) {
  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden text-white" style={{ background: '#0F172A' }}>
      <Network />

      {/* kinetic backdrop type */}
      <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col justify-between py-[8vh] font-display font-extrabold text-[13vw] leading-none whitespace-nowrap select-none">
        {[false, true].map(reverse => (
          <div key={String(reverse)} className="login-marquee login-outline flex w-max" style={reverse ? { animationDirection: 'reverse' } : undefined}>
            <span>{BG_WORDS}</span><span>{BG_WORDS}</span>
          </div>
        ))}
      </div>
      <div aria-hidden className="pointer-events-none absolute -top-48 left-1/4 w-[640px] h-[640px] rounded-full blur-[160px] opacity-30" style={{ background: BLUE }} />

      <header className="relative flex items-center justify-between h-14 px-5 lg:px-10 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: BLUE }}>
            <span className="text-white font-bold text-sm">A</span>
          </div>
          <div>
            <div className="font-bold text-base leading-tight tracking-tight">Atyant</div>
            <div className="text-[10px] text-white/40 uppercase tracking-widest">OPS — Internal</div>
          </div>
        </div>
        <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-widest"
          style={{ background: 'var(--color-warning-bg)', color: 'var(--color-warning)' }}>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse motion-reduce:animate-none" style={{ background: 'var(--color-warning)' }} /> Team eyes only
        </span>
      </header>

      <main onMouseMove={spotlight} className={cn('relative flex-1', className)}>{children}</main>

      <footer className="relative flex items-center justify-between gap-4 h-10 px-5 lg:px-10 border-t border-white/10 font-mono text-[10px] uppercase tracking-widest text-white/30">
        <span className="hidden sm:block">Building the mentorship layer India needs.</span>
        <span>Access restricted to Atyant team members.</span>
      </footer>
    </div>
  )
}

/** The glowing, tilting form tile. */
export function AuthCard({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('login-rise w-full flex items-center justify-center', className)} style={{ animationDelay: '0.15s' }}>
      <div onMouseMove={tilt} onMouseLeave={e => { e.currentTarget.style.transform = '' }}
        className="login-tile w-full max-w-md p-8 xl:p-10 transition-transform duration-200 ease-out motion-reduce:!transform-none"
        style={{ boxShadow: '0 0 0 1px rgba(37,99,235,0.35), 0 30px 80px -20px rgba(37,99,235,0.45)' }}>
        <div className="relative">
          <p className={`${labelCls} mb-3`}>{label}</p>
          {children}
        </div>
      </div>
    </div>
  )
}
