import Link from 'next/link'
import SiteShell from '@/components/SiteShell'

export default function NotFound() {
  return (
    <SiteShell>
      <div className="page-pad py-20">
        <h1 className="title">There’s no page here</h1>
        <p className="mb-6 mt-2 text-[17px] text-ink-soft">The address may have a typo, or the page has moved.</p>
        <Link href="/" className="btn btn-ink">Go to the home page</Link>
      </div>
    </SiteShell>
  )
}
