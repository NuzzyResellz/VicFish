# VicFish Premium deployment

Premium is implemented in the project, but it is not live until the database migration, Edge Functions, and Stripe settings below are deployed. Do not put Stripe secrets or the Supabase service-role key in `index.html`, `script.js`, or any other client-side file.

## 1. Apply the database migration

Link the Supabase CLI to the VicFish project, then apply `migrations/202612160001_premium.sql`:

```powershell
supabase link --project-ref <project-ref>
supabase db push
```

The migration creates the subscription and Stripe-event tables, a service-role-only event RPC, and five sourced identification profiles. It has not been applied by this code change.

## 2. Configure Stripe

In Stripe test mode, create a recurring price of **AUD 9.99 per month**. Configure the customer portal so customers can update payment details and cancel their subscription.

Set these values as Supabase Edge Function secrets using the Supabase Dashboard or CLI secret manager:

- `STRIPE_SECRET_KEY` — Stripe test/live secret key.
- `STRIPE_PREMIUM_PRICE_ID` — the active monthly AUD 999 price ID.
- `STRIPE_WEBHOOK_SECRET` — signing secret for the webhook endpoint below.
- `VICFISH_APP_URL` — the exact deployed VicFish origin, such as `https://example.com` (no trailing path).

For local testing, serve the site over HTTP (for example with VS Code Live Server) and set the matching origin such as `http://localhost:5500`; opening the HTML as `file://` cannot use the Premium Edge Functions.

Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions. The code also supports the corresponding publishable/secret key-set variables. Never expose the secret/service-role key to the browser.

## 3. Deploy the Edge Functions

```powershell
supabase functions deploy create-checkout-session
supabase functions deploy create-billing-portal
supabase functions deploy get-premium-catalogue
supabase functions deploy stripe-webhook
```

The Stripe webhook function disables Supabase JWT verification because it verifies Stripe's own signature. The other functions require a signed-in Supabase user and verify that user's access server-side.

## 4. Add the Stripe webhook

Create a Stripe webhook endpoint for:

`https://<project-ref>.supabase.co/functions/v1/stripe-webhook`

Select API version `2024-06-20` and subscribe to:

- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Copy the endpoint's signing secret into the `STRIPE_WEBHOOK_SECRET` Edge Function secret.

## Data and access notes

The Premium catalogue is served only after the Edge Function verifies the user's active subscription. Casual/free access is capped at 150 unique locations: the 109 curated waterways plus up to 41 uniquely named reservoir features from Vicmap Hydro. If Vicmap Hydro is unavailable or returns too few unique features, the displayed count stays lower rather than inventing locations. Premium queries up to 1,000 unique named Vicmap Hydro water areas of types lake, salt lake, reservoir, and pondage; the client removes overlaps and only activates Premium when the combined catalogue contains at least 400 unique locations. These are mapped waterbody features, not confirmed fishing spots: the source does not establish public access, fish presence, or fishing suitability. Locations use approximate centroids.

Vicmap Hydro attribution: Vicmap Hydro © State of Victoria (Department of Transport and Planning), CC BY 4.0. The official source is linked in the Premium section of the website.

Use Stripe test mode and a test Supabase project first. The live checkout cannot be exercised until the project owner applies the migration, configures secrets, and deploys the functions.
