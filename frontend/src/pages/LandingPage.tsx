import { AboutSection } from './landing/AboutSection'
import { ClosingCta } from './landing/ClosingCta'
import { FaqSection } from './landing/FaqSection'
import { Hero } from './landing/Hero'
import { HowItWorks } from './landing/HowItWorks'
import { InstallSection } from './landing/InstallSection'
import { LandingNav } from './landing/LandingNav'

/** Qonaqlar üçün ana səhifə: hero (canlı söhbət) → necə işləyir → telefona əlavə et → haqqımda → suallar → çağırış. */
export function LandingPage() {
  return (
    <div className="relative min-h-svh overflow-x-clip">
      {/* Sakit "nəfəs alan" fon işığı */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-10 -right-20 size-[32rem] animate-glow rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--brand)_12%,transparent),transparent_65%)]" />
        <div className="absolute top-[28rem] -left-36 size-[26rem] rounded-full bg-[radial-gradient(circle,rgb(91_140_255/0.08),transparent_65%)]" />
      </div>
      <div className="relative">
        <LandingNav />
        <main>
          <Hero />
          <HowItWorks />
          <InstallSection />
          <AboutSection />
          <FaqSection />
        </main>
        <ClosingCta />
      </div>
    </div>
  )
}
