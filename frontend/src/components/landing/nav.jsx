import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { Logo } from '@/components/brand/logo'
import { Button, IconButton } from '@/components/ui/button'
import { useAuth } from '@/context/auth'
import { useTheme } from '@/context/theme'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#showcase', label: 'Showcase' },
]

export function LandingNav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { theme, toggle } = useTheme()
  const { user, loading } = useAuth()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <nav
        aria-label="Primary"
        className={cn(
          'mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-2xl px-4 py-2.5 transition-all duration-300 sm:px-5',
          scrolled
            ? 'glass shadow-lift'
            : 'border border-transparent bg-transparent',
        )}
      >
        <Link to="/" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]">
          <Logo size={30} />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="rounded-full px-3.5 py-2 text-[13px] font-medium text-muted transition hover:bg-line/[0.10] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1.5">
          <IconButton label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle} size="sm">
            {theme === 'dark' ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
          </IconButton>

          {!loading && user ? (
            <Link to="/app" className="hidden sm:block">
              <Button size="sm" className="inline-flex items-center gap-1.5">
                Open workspace
                <ArrowUpRight size={14} aria-hidden />
              </Button>
            </Link>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Link
                to="/signin"
                className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]"
              >
                <Button size="sm" variant="outline">
                  Log in
                </Button>
              </Link>
              <Link to="/signup">
                <Button size="sm" variant="gradient">
                  Get started
                </Button>
              </Link>
            </div>
          )}

          <IconButton
            label={open ? 'Close menu' : 'Open menu'}
            className="lg:hidden"
            size="sm"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
          >
            {open ? <X size={17} aria-hidden /> : <Menu size={17} aria-hidden />}
          </IconButton>
        </div>
      </nav>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="glass mx-auto mt-2 max-w-6xl overflow-hidden rounded-2xl p-2 lg:hidden"
          >
            <ul className="flex flex-col">
              {LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-xl px-4 py-3 text-sm text-muted transition hover:bg-line/[0.10] hover:text-ink"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-1 flex flex-col gap-2 border-t border-line/[0.10] p-2">
              {user ? (
                <Link to="/app" onClick={() => setOpen(false)}>
                  <Button className="w-full">Open workspace</Button>
                </Link>
              ) : (
                <>
                  <Link to="/signin" onClick={() => setOpen(false)}>
                    <Button variant="outline" className="w-full">
                      Log in
                    </Button>
                  </Link>
                  <Link to="/signup" onClick={() => setOpen(false)}>
                    <Button variant="gradient" className="w-full">
                      Get started
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  )
}
