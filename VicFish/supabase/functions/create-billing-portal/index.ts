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
  if (req.method !== "POST") return jsonResponse(req, { error: "Use POST to open billing management." }, 405);

  let baseUrl: URL | null;
  try {
    baseUrl = appUrl();
  } catch (error) {
    console.error("[VicFish Premium] Invalid app URL configuration:", error);
    return jsonResponse(req, { error: "Billing management is not configured correctly." }, 503);
  }
  if (!baseUrl) return jsonResponse(req, { error: "Billing management is not configured yet." }, 503);
  if (!requestIsAllowed(req)) return jsonResponse(req, { error: "This site is not allowed to manage billing." }, 403);

  try {
    const auth = await authenticateRequest(req);
    if ("response" in auth) return auth.response;

    const subscription = await readActiveSubscription(auth.admin, auth.user.id);
    if (!subscription.customerId) {
      return jsonResponse(req, { error: "No Premium billing account is linked to this profile." }, 404);
    }

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) return jsonResponse(req, { error: "Billing management is awaiting Stripe server configuration." }, 503);

    const stripe = new Stripe(stripeKey, { apiVersion: "2024-06-20" });
    const returnUrl = new URL(baseUrl);
    returnUrl.searchParams.set("premium", "manage");
    returnUrl.hash = "premium";
    const session = await stripe.billingPortal.sessions.create({
      customer: subscription.customerId,
      return_url: returnUrl.toString()
    });
    return jsonResponse(req, { url: session.url });
  } catch (error) {
    console.error("[VicFish Premium] Could not create billing portal session:", error);
    return jsonResponse(req, { error: "Billing management is temporarily unavailable. Please try again." }, 500);
  }
});
