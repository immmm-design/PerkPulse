# PerkPulse

Premium credit cards hand out their value as small credits: $10 a month here, $50 twice a year there, each on its own schedule. Miss the window and the money is gone. PerkPulse puts every credit on one timeline and shows what's about to expire.

**[Open the live demo](https://perk-pulse-zeta.vercel.app)**. It uses a sample wallet, with no sign-up.

![Overview: $17 to use by November 30, above a twelve-month timeline of credits](docs/overview.png)

## What it does

- **Overview.** The next deadline, how much money is on it, and a year of credits: used, open, expiring and missed.
- **Which card?** Describe a purchase and it ranks your cards by rewards plus any open credit the purchase would use up.
- **Deadlines.** An agenda by last day, with a calendar export that repeats on each credit's own schedule.
- **Are the fees worth it?** Credits used in the last 12 months against each card's annual fee.
- **Add a credit.** Paste an offer's fine print and it pulls out the amount, reset schedule, end date and merchant.

![The overview, card advisor and wallet on a phone](docs/mobile.png)

## How it works

**One model for every reset schedule.** Monthly, quarterly, twice-yearly, calendar-year and card-year credits are all the same thing: windows of N months counted from an offset. [`lib/periods.ts`](lib/periods.ts) turns a credit and a date into a window and reads its state. Everything else (totals, timeline, deadlines, calendar rules) builds on that.

**Local dates, not timestamps.** A credit that ends on June 30 ends on June 30 where the cardholder lives. Dates stay `yyyy-MM-dd` strings in the user's time zone, so nothing expires a day early because a server is in UTC.

**The demo is the real app.** Pages talk to a small [`WalletStore`](lib/store.ts) interface. Accounts use Supabase and the demo uses the browser's storage, behind the same screens. With no environment variables at all, the site runs as a demo.

**Changes show right away and roll back.** Marking a credit used updates the page first, then saves. If the save fails, the page reloads the saved wallet and says so.

**AI is optional and never trusted with numbers.** The parser and the errand plan both work on plain rules. When a model is configured, its reply has to pass a schema, and dollar amounts and dates in a plan always come from the ledger.

**The artwork is generated.** Card faces and backgrounds are [guilloché patterns](lib/guilloche.ts), the line work on banknotes, drawn as SVG from a few numbers per card. No issuer logos.

```
app/            Pages and API routes (Next.js App Router)
  (app)/        Signed-in area. (member)/ needs a trial or subscription
components/     UI. screens/ has one file per page
lib/            Domain logic, with no React and no network
  periods.ts    Reset windows and their states
  ledger.ts     Wallet + today -> totals, timeline, deadlines
  advisor.ts    Ranks cards for a purchase
  parse.ts      Reads offer wording with rules
  catalog.ts    16 cards and their credits
  store.ts      Browser and Supabase storage
tests/          unit/ (Vitest) and e2e/ (Playwright + axe)
```

Built with Next.js 16, React 19, TypeScript, Tailwind CSS, Supabase and Stripe.

## Run it

Needs Node 20.9 or later.

```bash
npm install
npm run dev        # http://localhost:3000, demo mode
```

```bash
npm test           # unit tests
npm run e2e        # browser tests on desktop and phone, with accessibility checks
npm run lint
npm run typecheck
```

### Accounts and billing

Optional. Without them, everyone gets the demo.

1. Create a [Supabase](https://supabase.com) project. In the SQL Editor, run [`supabase_schema.sql`](supabase_schema.sql). It's safe to run again after an update.
2. In Supabase, under Authentication > URL Configuration, add `https://your-site/auth/callback` as a redirect URL.
3. Copy `.env.example` to `.env.local` and fill in the Supabase and Stripe keys.
4. Run `npm run setup`. It creates the Stripe price, customer portal and webhook, and checks the database.
5. Copy the same values into your host's environment variables.

`DEEPSEEK_API_KEY` turns on AI parsing and plans for signed-in users. It's pay as you go, and the demo never uses it.

## Limits

- You mark credits as used yourself. There's no bank connection.
- Card terms are a snapshot. Cards marked "Terms checked" were compared with published sources that month, and the rest need confirming with the issuer.
- PerkPulse isn't affiliated with any card issuer and isn't financial advice.
