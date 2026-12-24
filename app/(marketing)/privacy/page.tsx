import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Privacy' }

export default function PrivacyPage() {
  return (
    <div className="legal page-pad max-w-[760px] py-12 sm:py-16">
      <h1>Privacy</h1>
      <p>Last updated December 2026</p>

      <h2>In the demo</h2>
      <p>The sample wallet and any changes you make are saved in your browser’s storage. They aren’t sent to our database. A cookie remembers that you opened the demo.</p>

      <h2>With an account</h2>
      <p>We store:</p>
      <ul>
        <li><strong>Your email address</strong>, to send sign-in links.</li>
        <li><strong>Your wallet:</strong> the names of the cards you add, your settings, any credits you add, and what you mark as used.</li>
        <li><strong>Your subscription status</strong> and a Stripe customer ID, if you subscribe.</li>
      </ul>
      <p>We never ask for card numbers, bank logins, balances or transactions. We don’t sell data or show ads.</p>

      <h2>Services we use</h2>
      <ul>
        <li><strong>Supabase</strong> holds accounts and wallets. Database rules limit each wallet to its owner.</li>
        <li><strong>Stripe</strong> takes payments. Your payment card goes to Stripe and never reaches us.</li>
        <li><strong>DeepSeek</strong> reads offer wording and groups your open credits when you’re signed in and use an AI feature. It gets the text you paste, or the names, amounts and dates of your open credits. It doesn’t get your email. Leave account numbers out of anything you paste.</li>
        <li><strong>Vercel</strong> hosts the site and keeps standard request logs.</li>
      </ul>

      <h2>Deleting your data</h2>
      <p>Account &gt; Delete account cancels any subscription and erases your account and wallet right away. Stripe keeps payment records for as long as the law requires.</p>
    </div>
  )
}
