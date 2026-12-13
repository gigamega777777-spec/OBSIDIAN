// @ts-check
const TOKEN_URL = "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";
const PROCESS_URL = "https://sh.dataspace.copernicus.eu/api/v1/process";

let cachedToken = null;
let tokenExpiry = 0;

async function getToken(env) {
  if (cachedToken && Date.now() < tokenExpiry) return cachedToken;
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: env.CLIENT_ID,
    client_secret: env.CLIENT_SECRET,
  });
  const res = await fetch(TOKEN_URL, { method: "POST", body });
  if (!res.ok) throw new Error("auth_failed");
  const j = await res.json();
  cachedToken = j.access_token;
  tokenExpiry = Date.now() + (j.expires_in - 60) * 1000;
  return cachedToken;
}

function cors(env) {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

function json(data, status, env) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", ...cors(env) } });
}

const EVALSCRIPT = `//VERSION=3
function setup(){return {input:["B02","B03","B04","B08","B11","SCL","dataMask"],output:{bands:3,sampleType:"UINT8"}};}
function scale(v,mn,mx){var s=Math.round(1+(v-mn)/(mx-mn)*254); if(s<1)s=1; if(s>255)s=255; return s;}
function evaluatePixel(s){
  if(s.dataMask===0) return [0,0,0];
  var scl=s.SCL;
  if(scl===3||scl===8||scl===9||scl===10||scl===11) return [0,0,0];
  var ndvi=(s.B08-s.B04)/(s.B08+s.B04+1e-6);
  var bsi=((s.B11+s.B04)-(s.B08+s.B02))/((s.B11+s.B04)+(s.B08+s.B02)+1e-6);
  var br=(s.B02+s.B03+s.B04)/3;
  return [scale(ndvi,-1,1), scale(bsi,-1,1), scale(br,0,1)];
}`;

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: cors(env) });
    if (request.method !== "POST") return json({ error: "method not allowed" }, 400, env);
    let body;
    try { body = await request.json(); } catch { return json({ error: "bad json" }, 400, env); }
    const { lon, lat, dateFrom, dateTo } = body || {};
    if (typeof lon !== "number" || typeof lat !== "number" || typeof dateFrom !== "string" || typeof dateTo !== "string") {
      return json({ error: "invalid input" }, 400, env);
    }
    if (lon < -180 || lon > 180 || lat < -90 || lat > 90) return json({ error: "out of range" }, 400, env);
    const from = new Date(dateFrom), to = new Date(dateTo);
    if (isNaN(from) || isNaN(to) || from > to) return json({ error: "bad dates" }, 400, env);
    if ((to - from) > 365 * 24 * 3600 * 1000) return json({ error: "range > 12 months" }, 400, env);

    const km = 1000;
    const dLat = (km/2)/111320;
    const dLon = (km/2)/(111320*Math.cos(lat*Math.PI/180));
    const bbox = [lon-dLon, lat-dLat, lon+dLon, lat+dLat];

    const cacheKey = new Request(request.url + "?" + JSON.stringify(body));
    const cache = caches.default;
    let cached = await cache.match(cacheKey);
    if (cached) return cached;

    let token;
    try { token = await getToken(env); } catch { return json({ error: "auth failed" }, 401, env); }

    const procBody = {
      input: {
        bounds: { bbox, properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" } },
        data: [{ type: "sentinel-2-l2a", dataFilter: { timeRange: { from: from.toISOString(), to: to.toISOString() }, maxCloudCoverage: 30, mosaickingOrder: "leastCC" } }],
      },
      output: { width: 100, height: 100, responses: [{ identifier: "default", format: { type: "image/png" } }] },
      evalscript: EVALSCRIPT,
    };

    let res;
    try {
      res = await fetch(PROCESS_URL, {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify(procBody),
      });
    } catch {
      return json({ error: "upstream error" }, 502, env);
    }
    if (res.status === 429) return json({ error: "rate limited" }, 429, env);
    if (!res.ok) return json({ error: "upstream " + res.status }, 502, env);

    const out = new Response(res.body, { status: 200, headers: { "Content-Type": "image/png", ...cors(env), "Cache-Control": "public, max-age=86400" } });
    await cache.put(cacheKey, out.clone());
    return out;
  },
};
