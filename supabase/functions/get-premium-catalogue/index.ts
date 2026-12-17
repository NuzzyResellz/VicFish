import {
  authenticateRequest,
  jsonResponse,
  preflight,
  readActiveSubscription,
  requestIsAllowed
} from "../_shared/premium.ts";

const HYDRO_QUERY_URL =
  "https://services-ap1.arcgis.com/P744lA0wf4LlBZ84/ArcGIS/rest/services/Vicmap_Hydro/FeatureServer/1/query";
const WATERBODY_TYPES = ["wb_lake", "wb_lake_salt", "reservoir", "pondage"];
const MAX_WATERWAYS = 1000;
const PAGE_SIZE = 1000;
const MAX_PAGES = 4;

function hydroRegion(lat: number, lon: number): string {
  if (lat > -36.4) return lon > 145 ? "North-east Victoria" : "North-west Victoria";
  if (lat > -37.25) return lon > 146 ? "Gippsland" : lon < 143.5 ? "Western Victoria" : "Central Victoria";
  if (lon > 146) return "Gippsland";
  if (lon < 143.5) return "South-west Victoria";
  if (lon > 145.7) return "East Gippsland";
  return "Central Victoria";
}

async function loadWaterways(): Promise<Array<Record<string, unknown>>> {
  const results: Array<Record<string, unknown>> = [];
  const names = new Set<string>();

  for (let page = 0; page < MAX_PAGES && results.length < MAX_WATERWAYS; page += 1) {
    const params = new URLSearchParams({
      where: `name IS NOT NULL AND name <> '' AND feature_type_code IN (${WATERBODY_TYPES.map((type) => `'${type}'`).join(",")})`,
      outFields: "OBJECTID,name,feature_type_code",
      returnGeometry: "false",
      returnCentroid: "true",
      outSR: "4326",
      resultOffset: String(page * PAGE_SIZE),
      resultRecordCount: String(PAGE_SIZE),
      orderByFields: "OBJECTID ASC",
      f: "json"
    });
    const response = await fetch(`${HYDRO_QUERY_URL}?${params}`, {
      signal: AbortSignal.timeout(20000)
    });
    if (!response.ok) throw new Error(`Vicmap Hydro returned HTTP ${response.status}.`);

    const payload = await response.json();
    if (payload.error) throw new Error(`Vicmap Hydro query failed: ${payload.error.message || "unknown error"}`);
    if (!Array.isArray(payload.features)) throw new Error("Vicmap Hydro response did not contain a feature list.");

    for (const feature of payload.features) {
      const attributes = feature.attributes || {};
      const name = String(attributes.name || "").trim();
      const key = name.toLocaleLowerCase();
      const center = feature.centroid;
      const latitude = Number(center?.y);
      const longitude = Number(center?.x);
      const typeCode = String(attributes.feature_type_code || "");
      if (!name || names.has(key) || !WATERBODY_TYPES.includes(typeCode) ||
          !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
          latitude < -41.2 || latitude > -33 || longitude < 140 || longitude > 150.6) continue;

      names.add(key);
      results.push({
        id: 1000000 + Number(attributes.OBJECTID),
        name,
        type: "lake",
        displayType: typeCode === "wb_lake_salt" ? "salt lake" : typeCode.replaceAll("_", " "),
        region: hydroRegion(latitude, longitude),
        species: [],
        coords: [latitude, longitude],
        source: "Vicmap Hydro",
        premium: true
      });
      if (results.length >= MAX_WATERWAYS) break;
    }
    if (payload.features.length < PAGE_SIZE) break;
  }

  if (results.length < 500) {
    throw new Error(`Vicmap Hydro returned only ${results.length} unique named water areas; at least 500 are required.`);
  }
  return results;
}

Deno.serve(async (req) => {
  const options = preflight(req);
  if (options) return options;
  if (req.method !== "POST") return jsonResponse(req, { error: "Use POST to load the Premium catalogue." }, 405);

  try {
    if (!requestIsAllowed(req)) return jsonResponse(req, { error: "This site is not allowed to access Premium data." }, 403);
    const auth = await authenticateRequest(req);
    if ("response" in auth) return auth.response;

    const subscription = await readActiveSubscription(auth.admin, auth.user.id);
    if (!subscription.active) {
      return jsonResponse(req, {
        active: false,
        canManage: Boolean(subscription.customerId),
        species: [],
        waterways: []
      });
    }

    const [{ data: species, error: speciesError }, waterways] = await Promise.all([
      auth.admin
        .from("vicfish_premium_species")
        .select("name,sci,group_name,status,locations,methods,baits,tip,rule,source_url")
        .order("name"),
      loadWaterways()
    ]);
    if (speciesError) throw speciesError;

    return jsonResponse(req, {
      active: true,
      canManage: Boolean(subscription.customerId),
      expiresAt: subscription.periodEnd,
      species: (species || []).map((fish) => ({
        name: fish.name,
        sci: fish.sci,
        group: fish.group_name,
        status: fish.status,
        locs: fish.locations,
        methods: fish.methods,
        baits: fish.baits,
        tip: fish.tip,
        rule: fish.rule,
        sourceUrl: fish.source_url,
        premium: true
      })),
      waterways
    });
  } catch (error) {
    console.error("[VicFish Premium] Could not load the Premium catalogue:", error);
    return jsonResponse(req, { error: "Premium data is temporarily unavailable. Please try again." }, 502);
  }
});
