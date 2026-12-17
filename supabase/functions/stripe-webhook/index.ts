import Stripe from "npm:stripe@17";
import { adminClient, jsonResponse } from "../_shared/premium.ts";

const HANDLED_EVENTS = new Set([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted"
]);

Deno.serve(async (req) => {
  if (req.method !== "POST") return jsonResponse(req, { error: "Use POST for Stripe webhooks." }, 405);

  const signature = req.headers.get("stripe-signature");
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!signature || !stripeKey || !webhookSecret) {
    return jsonResponse(req, { error: "Stripe webhook configuration is incomplete." }, 400);
  }

  let event: Stripe.Event;
  try {
    const stripe = new Stripe(stripeKey, { apiVersion: "2024-06-20" });
    const body = await req.text();
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      webhookSecret,
      undefined,
      Stripe.createSubtleCryptoProvider()
    );
  } catch (error) {
    console.error("[VicFish Premium] Stripe webhook signature verification failed:", error);
    return jsonResponse(req, { error: "Invalid Stripe webhook signature." }, 400);
  }

  if (!HANDLED_EVENTS.has(event.type)) return jsonResponse(req, { received: true, ignored: true });

  try {
    const subscription = event.data.object as Stripe.Subscription;
    const userId = subscription.metadata.supabase_user_id;
    const customerId = typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;
    if (!userId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
      console.error("[VicFish Premium] Subscription webhook is missing a valid Supabase user ID.", event.id);
      return jsonResponse(req, { error: "Subscription metadata is incomplete." }, 400);
    }

    const admin = adminClient();
    const { error } = await admin.rpc("apply_vicfish_stripe_event", {
      p_event_id: event.id,
      p_event_created: event.created,
      p_user_id: userId,
      p_customer_id: customerId,
      p_subscription_id: subscription.id,
      p_status: subscription.status,
      p_current_period_end: new Date(subscription.current_period_end * 1000).toISOString()
    });
    if (error) throw error;

    return jsonResponse(req, { received: true });
  } catch (error) {
    console.error("[VicFish Premium] Could not apply Stripe subscription event:", error);
    return jsonResponse(req, { error: "Could not apply the subscription event." }, 500);
  }
});
