#!/usr/bin/env node
/**
 * npm run setup
 *
 * Reads .env.local and does what can be automated: the Stripe product, price, customer portal and webhook.
 * Checks the Supabase tables and says what is left. Safe to run again: it reuses what already exists.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ENV_PATH = resolve(process.env.SETUP_ENV_FILE ?? fileURLToPath(new URL('../.env.local', import.meta.url)))
const LOOKUP_KEY = 'perkpulse_monthly'
const WEBHOOK_EVENTS = [
  'checkout.session.completed', 'customer.subscription.created', 'customer.subscription.updated',
  'customer.subscription.deleted', 'invoice.payment_succeeded', 'invoice.payment_failed',
]

const paint = code => s => `\x1b[${code}m${s}\x1b[0m`
const [green, yellow, red, bold] = [32, 33, 31, 1].map(paint)
const todo = []
const ok = msg => console.log(`  ${green('✓')} ${msg}`)
const skip = msg => console.log(`  ${yellow('–')} ${msg}`)
const need = (msg, fix) => { console.log(`  ${red('✗')} ${msg}`); todo.push(fix) }

if (!existsSync(ENV_PATH)) {
  console.error('No .env.local yet. Run `cp .env.example .env.local`, add your keys, then run this again.')
  process.exit(1)
}

const env = Object.fromEntries(readFileSync(ENV_PATH, 'utf8').split('\n')
  .map(line => line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)).filter(Boolean)
  .map(([, k, v]) => [k, v.replace(/^(["'])(.*)\1$/, '$2')])
  .filter(([, v]) => v && !v.includes('...')))

function save(key, value) {
  const text = readFileSync(ENV_PATH, 'utf8')
  const line = `${key}=${value}`
  const pattern = new RegExp(`^\\s*${key}\\s*=.*$`, 'm')
  // A replacer function, so a "$" in the value is kept as is.
  writeFileSync(ENV_PATH, pattern.test(text) ? text.replace(pattern, () => line) : `${text.trimEnd()}\n${line}\n`)
  env[key] = value
}

async function stripe(method, path, params) {
  const body = params && new URLSearchParams(params)
  const res = await fetch(`https://api.stripe.com/v1${path}${method === 'GET' && body ? `?${body}` : ''}`, {
    method, headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` }, body: method === 'GET' ? undefined : body,
  })
  const json = await res.json()
  if (json.error) throw new Error(json.error.message)
  return json
}

async function setUpStripe() {
  console.log(bold('\nBilling'))
  if (!env.STRIPE_SECRET_KEY) return skip('Off. Add STRIPE_SECRET_KEY to turn on subscriptions.')
  const site = (env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')

  if (env.STRIPE_PRICE_ID_MONTHLY) ok('Price is set')
  else {
    const found = await stripe('GET', '/prices', { 'lookup_keys[]': LOOKUP_KEY, limit: '1' })
    const price = found.data[0] ?? await stripe('POST', '/prices', {
      currency: 'usd', unit_amount: '199', 'recurring[interval]': 'month', lookup_key: LOOKUP_KEY, 'product_data[name]': 'PerkPulse',
    })
    save('STRIPE_PRICE_ID_MONTHLY', price.id)
    ok(`Price ${found.data[0] ? 'found' : 'created'} and saved to .env.local`)
  }

  const portals = await stripe('GET', '/billing_portal/configurations', { limit: '1', active: 'true' })
  if (portals.data.length) ok('Customer portal is set up')
  else {
    await stripe('POST', '/billing_portal/configurations', {
      'business_profile[privacy_policy_url]': `${site}/privacy`,
      'business_profile[terms_of_service_url]': `${site}/terms`,
      'features[invoice_history][enabled]': 'true',
      'features[payment_method_update][enabled]': 'true',
      'features[subscription_cancel][enabled]': 'true',
      'features[subscription_cancel][mode]': 'at_period_end',
    })
    ok('Customer portal created')
  }

  if (site.includes('localhost')) {
    return skip('Webhook skipped for localhost. Run `stripe listen --forward-to localhost:3000/api/stripe/webhook`\n    and paste the whsec_ value it prints into STRIPE_WEBHOOK_SECRET.')
  }
  const url = `${site}/api/stripe/webhook`
  const hooks = await stripe('GET', '/webhook_endpoints', { limit: '100' })
  if (!hooks.data.some(h => h.url === url)) {
    const hook = await stripe('POST', '/webhook_endpoints', Object.fromEntries([['url', url], ...WEBHOOK_EVENTS.map((e, i) => [`enabled_events[${i}]`, e])]))
    save('STRIPE_WEBHOOK_SECRET', hook.secret)
    ok('Webhook created, signing secret saved to .env.local')
  } else if (env.STRIPE_WEBHOOK_SECRET) ok('Webhook is set up')
  else need('The webhook exists, but its secret isn’t in .env.local', `Stripe > Developers > Webhooks > ${url} > copy the signing secret into STRIPE_WEBHOOK_SECRET`)
}

async function checkSupabase() {
  console.log(bold('\nAccounts'))
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anon, SUPABASE_SERVICE_ROLE_KEY: key } = env
  if (!url && !anon && !key) return skip('Off. Everyone gets the demo wallet until the Supabase keys are set.')
  if (!url || !anon || !key) return need('Some Supabase keys are missing', 'Copy all three Supabase keys from Project Settings > API')

  const missing = []
  for (const table of ['subscriptions', 'user_cards', 'usage_log', 'card_settings', 'custom_benefits']) {
    const res = await fetch(`${url}/rest/v1/${table}?limit=1`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
    if (res.status === 401) return need('Supabase rejected the service role key', 'Copy SUPABASE_SERVICE_ROLE_KEY again from Project Settings > API')
    if (!res.ok) missing.push(table)
  }
  if (missing.length) need(`Missing tables: ${missing.join(', ')}`, 'Supabase > SQL Editor > paste supabase_schema.sql > Run')
  else ok('All tables are there')
}

for (const step of [checkSupabase, setUpStripe]) {
  try { await step() } catch (err) { need(err.message, `Fix the error above: ${err.message}`) }
}
console.log(bold('\nAI'))
if (env.DEEPSEEK_API_KEY) ok('DeepSeek key is set')
else skip('Off. Parsing and plans use the built-in rules.')

if (todo.length) {
  console.log(bold('\nLeft to do'))
  todo.forEach((t, i) => console.log(`  ${i + 1}. ${t}`))
  process.exitCode = 1
} else console.log(green('\nReady. Start it with `npm run dev`. For production, copy the values in .env.local to Vercel.'))
