import Stripe from "npm:stripe@17";
import {
  appUrl,
  authenticateRequest,
  jsonResponse,
  preflight,
  readActiveSubscription,
  requestIsAllowed
} from "../_shared/premium.ts";

Deno.serve(async (req) => {
  const options = preflight(req);
  if (options) return options;
  if (req.method !== "POST") return jsonResponse(req, { error: "Use POST to start checkout." }, 405);

  let baseUrl: URL | null;
  try {
    baseUrl = appUrl();
  } catch (error) {
    console.error("[VicFish Premium] Invalid app URL configuration:", error);
    return jsonResponse(req, { error: "Premium checkout is not configured correctly." }, 503);
  }
  if (!baseUrl) return jsonResponse(req, { error: "Premium checkout is not configured yet." }, 503);
  if (!requestIsAllowed(req)) return jsonResponse(req, { error: "This site is not allowed to start checkout." }, 403);

  try {
    const auth = await authenticateRequest(req);
    if ("response" in auth) return auth.response;

    const active = await readActiveSubscription(auth.admin, auth.user.id);
    if (active.active) {
      return jsonResponse(req, { error: "VicFish Premium is already active on this account." }, 409);
    }

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    const priceId = Deno.env.get("STRIPE_PREMIUM_PRICE_ID");
    if (!stripeKey || !priceId) {
      return jsonResponse(req, { error: "Premium checkout is awaiting Stripe server configuration." }, 503);
    }

    const stripe = new Stripe(stripeKey, { apiVersion: "2024-06-20" });
    const price = await stripe.prices.retrieve(priceId);
    if (!price.active || price.currency !== "aud" || price.unit_amount !== 999 ||
        price.recurring?.interval !== "month" || price.recurring.interval_count !== 1) {
      console.error("[VicFish Premium] Configured Stripe price must be active, AU$9.99, recurring monthly.");
      return jsonResponse(req, { error: "The Premium price is not configured as AU$9.99 per month." }, 503);
    }

    const successUrl = new URL(baseUrl);
    successUrl.searchParams.set("premium", "success");
    successUrl.hash = "premium";
    const cancelUrl = new URL(baseUrl);
    cancelUrl.searchParams.set("premium", "cancelled");
    cancelUrl.hash = "premium";

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: auth.user.id,
      customer: active.customerId || undefined,
      customer_email: active.customerId ? undefined : auth.user.email || undefined,
      metadata: { supabase_user_id: auth.user.id },
      subscription_data: { metadata: { supabase_user_id: auth.user.id } },
      success_url: successUrl.toString(),
      cancel_url: cancelUrl.toString()
    });

    if (!session.url) {
      console.error("[VicFish Premium] Stripe created a session without a hosted checkout URL.", session.id);
      return jsonResponse(req, { error: "Stripe did not return a checkout link. Try again shortly." }, 502);
    }
    return jsonResponse(req, { url: session.url });
  } catch (error) {
    console.error("[VicFish Premium] Could not create checkout session:", error);
    return jsonResponse(req, { error: "Secure checkout is temporarily unavailable. Please try again." }, 500);
  }
});
