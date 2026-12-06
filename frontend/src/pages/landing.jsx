import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect } from 'react'

import { Hero } from '@/components/landing/hero'
import { LandingNav } from '@/components/landing/nav'
import {
  FeaturesSection,
  FinalCtaSection,
  HowItWorksSection,
  LandingFooter,
  ShowcaseSection,
  StatsSection,
} from '@/components/landing/sections'
import { useAuth } from '@/context/auth'
import { useReducedMotion } from '@/hooks/use-reduced-motion'

gsap.registerPlugin(ScrollTrigger)

export default function LandingPage() {
  const reduced = useReducedMotion()
  const { user } = useAuth()

  useEffect(() => {
    document.title = 'TaskFlow — Plan the week, do the work.'
  }, [])

  useEffect(() => {
    if (reduced) return undefined

    const context = gsap.context(() => {
      gsap.utils.toArray('[data-gsap-parallax]').forEach((element) => {
        gsap.to(element, {
          yPercent: -14,
          ease: 'none',
          scrollTrigger: {
            trigger: element,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        })
      })
    })

    return () => context.revert()
  }, [reduced])

  return (
    <div className="relative min-h-screen overflow-x-clip bg-bg">
      <a
        href="#features"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>

      <LandingNav />

      <main id="content">
        <div data-gsap-parallax>
          <Hero />
        </div>
        <FeaturesSection />
        <HowItWorksSection />
        <ShowcaseSection />
        <StatsSection />
        <FinalCtaSection />
        {user ? (
          <p className="pb-10 text-center text-xs text-faint">
            Signed in as {user.email} — your workspace is waiting.
          </p>
        ) : null}
      </main>

      <LandingFooter />
    </div>
  )
}
