'use client'
import type { ReactNode } from 'react'
import { Fraunces, Caveat, Poppins } from 'next/font/google'
import { cn } from '@/lib/utils'

// Serif headlines echo atyant.in; Caveat is the handwriting.
// The wordmark is set in Poppins, the lettering of the Atyant logo. Its Devanagari glyphs load too, although
// next/font's types only list the latin subsets.
const serif = Fraunces({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-auth-serif' })
const hand = Caveat({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-auth-hand' })
const brand = Poppins({ subsets: ['latin'], weight: '600', variable: '--font-auth-brand' })

export const BLUE = '#2563EB' // --color-primary; Tailwind's `primary` is a different (violet) value
export const authHeadingCls = 'auth-serif font-medium tracking-tight text-slate-900'

/** Full-page frame for the signed-out pages: flat blue field, wordmark, footer line. */
export function AuthShell({ children, className = 'flex items-center justify-center p-6' }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn(serif.variable, hand.variable, brand.variable, 'min-h-screen flex flex-col text-white')} style={{ background: BLUE }}>
      <header className="flex items-center justify-between px-6 lg:px-12 pt-7">
        <a href="/login" aria-label="Atyant OPS" className="flex items-end gap-1.5">
          <span className="auth-brand text-[30px] leading-none tracking-[-0.01em]">अत्यanT</span>
          <span className="auth-hand -rotate-6 translate-y-1 text-[30px] font-bold leading-none text-white/90">ops</span>
        </a>
        <span className="text-xs text-white/85">Team members only</span>
      </header>

      <main className={cn('flex-1', className)}>{children}</main>

      <footer className="px-6 lg:px-12 pb-6 text-xs text-white/85">India&rsquo;s first Human + AI career execution platform.</footer>
    </div>
  )
}

/** The paper time card every signed-out form sits on. */
export function AuthCard({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('auth-card relative w-full max-w-[420px] rounded-md bg-white px-8 pt-12 pb-8 text-slate-900', className)}>
      {/* punch hole */}
      <span aria-hidden className="absolute top-4 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full" style={{ background: BLUE, boxShadow: 'inset 0 2px 2px rgba(15,23,42,0.35)' }} />
      <div className="flex items-baseline justify-between border-b-2 border-slate-900 pb-2 mb-6">
        <span className="auth-serif italic text-lg">{label}</span>
        <span className="text-xs text-slate-500">Atyant OPS</span>
      </div>
      {children}
    </div>
  )
}
