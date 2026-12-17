import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2";

export type AuthenticatedRequest =
  | { user: User; admin: SupabaseClient }
  | { response: Response };

function defaultKey(legacyName: string, keySetName: string): string | null {
  const legacy = Deno.env.get(legacyName);
  if (legacy) return legacy;

  const raw = Deno.env.get(keySetName);
  if (!raw) return null;
  if (raw.startsWith("sb_")) return raw;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`${keySetName} must contain a default Supabase key.`);
  }
  return typeof parsed.default === "string" ? parsed.default : null;
}

export function appUrl(): URL | null {
  const value = Deno.env.get("VICFISH_APP_URL");
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
    throw new Error("VICFISH_APP_URL must use HTTPS outside local development.");
  }
  return url;
}

export function requestIsAllowed(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const allowed = appUrl();
  return !!allowed && origin === allowed.origin;
}

export function corsHeaders(req: Request): Headers {
  const headers = new Headers({
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
    "Vary": "Origin"
  });
  const origin = req.headers.get("origin");
  if (origin) {
    try {
      const allowed = appUrl();
      if (allowed && origin === allowed.origin) headers.set("Access-Control-Allow-Origin", origin);
    } catch (error) {
      console.error("[VicFish Premium] Invalid app URL configuration:", error);
    }
  }
  return headers;
}

export function preflight(req: Request): Response | null {
  if (req.method !== "OPTIONS") return null;
  return new Response(null, { status: 204, headers: corsHeaders(req) });
}

export function jsonResponse(req: Request, body: unknown, status = 200): Response {
  const headers = corsHeaders(req);
  headers.set("Content-Type", "application/json");
  return new Response(JSON.stringify(body), { status, headers });
}

export function requiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not configured.`);
  return value;
}

export function adminClient(): SupabaseClient {
  const url = requiredEnv("SUPABASE_URL");
  const key = defaultKey("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS");
  if (!key) throw new Error("A Supabase server secret key is not configured.");
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
}

export async function authenticateRequest(req: Request): Promise<AuthenticatedRequest> {
  const authorization = req.headers.get("authorization") || "";
  const token = /^Bearer\s+(.+)$/i.exec(authorization)?.[1];
  if (!token) {
    return { response: jsonResponse(req, { error: "Sign in to continue." }, 401) };
  }

  const url = requiredEnv("SUPABASE_URL");
  const publishableKey = defaultKey("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEYS");
  if (!publishableKey) throw new Error("A Supabase publishable key is not configured.");

  const authClient = createClient(url, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user) {
    return { response: jsonResponse(req, { error: "Your session is invalid or expired. Sign in again." }, 401) };
  }
  return { user: data.user, admin: adminClient() };
}

export async function readActiveSubscription(admin: SupabaseClient, userId: string) {
  const { data, error } = await admin
    .from("vicfish_subscriptions")
    .select("stripe_customer_id,status,current_period_end")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;

  const periodEnd = data?.current_period_end ? Date.parse(data.current_period_end) : 0;
  const active = ["active", "trialing"].includes(data?.status || "") && periodEnd > Date.now();
  return { active, customerId: data?.stripe_customer_id || null, periodEnd };
}
