import HeroTimeline from '@/components/landing/HeroTimeline'
import Resets from '@/components/landing/Resets'
import TryAdvisor from '@/components/landing/TryAdvisor'
import CardStack from '@/components/landing/CardStack'
import SecurityPaper from '@/components/SecurityPaper'
import SiteShell, { DemoLink } from '@/components/SiteShell'

// Rebuilt hourly, so the date drawn into the page stays current.
export const revalidate = 3600

export default function LandingPage() {
  const serverDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date())

  return (
    <SiteShell>
      <section className="relative bg-mint">
        <div className="absolute inset-0 overflow-hidden"><SecurityPaper /></div>
        <div className="page-pad relative pb-44 pt-12 sm:pt-16">
          <CardStack />
          <h1 className="wide max-w-[17ch] text-[40px] font-bold leading-[1.04] sm:text-[64px]">Your card credits expire. See which, and when.</h1>
          <p className="mt-5 max-w-[50ch] text-[18px] leading-relaxed sm:text-[20px]">
            Premium cards pay you back in small credits that reset on different days. PerkPulse puts them on one calendar, so you use them before they’re gone.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <DemoLink className="btn btn-ink min-h-[52px] px-6 text-[17px]">Open the demo</DemoLink>
            <p className="text-[15px]">Sample wallet, no sign-up.</p>
          </div>
        </div>
      </section>

      <section className="page-pad relative -mt-32" aria-label="Sample wallet timeline"><HeroTimeline serverDay={serverDay} /></section>

      <section className="page-pad py-20 sm:py-24" aria-labelledby="try">
        <h2 id="try" className="title max-w-[22ch]">Ask it at the checkout</h2>
        <p className="mb-9 mt-3 max-w-[58ch] text-[17px] text-ink-soft">The best card isn’t always the one with the highest rate. If a credit is about to lapse, using it usually beats a few extra points.</p>
        <TryAdvisor serverDay={serverDay} />
      </section>

      <section className="bg-mint" aria-labelledby="resets">
        <div className="page-pad py-20 sm:py-24">
          <h2 id="resets" className="title max-w-[24ch]">Three cards can mean five schedules</h2>
          <p className="mb-10 mt-3 max-w-[58ch] text-[17px]">Each bar is one chance to use a credit, and the red end is the last day. After that, the money’s gone.</p>
          <Resets />
        </div>
      </section>

      <section className="page-pad grid gap-x-16 gap-y-10 py-20 sm:py-24 lg:grid-cols-2" aria-labelledby="privacy">
        <div>
          <h2 id="privacy" className="title max-w-[18ch]">It never asks for a card number</h2>
          <p className="mt-3 max-w-[50ch] text-[17px] text-ink-soft">You pick your cards by name and mark credits as you use them. There’s no bank login and nothing to link.</p>
        </div>
        <div>
          <h3 className="heading">Keep the calendar, skip the app</h3>
          <p className="mb-7 mt-1 max-w-[56ch] text-[17px] text-ink-soft">Download every deadline as a calendar file. Each one repeats on its own schedule and reminds you a week ahead.</p>
          <h3 className="heading">Add what it doesn’t know</h3>
          <p className="mt-1 max-w-[56ch] text-[17px] text-ink-soft">Paste the wording of a targeted offer. It pulls out the amount, the reset date and the merchant for you to check.</p>
        </div>
      </section>

      <section className="relative overflow-hidden bg-ink text-white">
        <div className="page-pad flex flex-wrap items-center justify-between gap-6 py-14">
          <h2 className="wide text-[28px] font-bold leading-tight sm:text-[36px]">Have a look around</h2>
          <DemoLink className="btn min-h-[52px] bg-white px-6 text-[17px] text-ink hover:bg-mint">Open the demo</DemoLink>
        </div>
      </section>
    </SiteShell>
  )
}
