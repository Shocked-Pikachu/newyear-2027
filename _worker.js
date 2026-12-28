// Keep the IDs already stored in D1. Each v4.3 group adds three new wishes
// after the original twelve. The 32 short wishes were also reordered.
const LEGACY_IDS = Array.from({ length: 112 }, (_, id) => id);
const V43_IDS = [
  ...Array.from({ length: 120 }, (_, id) => {
    const group = Math.floor(id / 15);
    const slot = id % 15;
    return slot < 12 ? group * 12 + slot : 112 + group * 3 + slot - 12;
  }),
  97, 102, 110, 136, 96, 109, 137, 138, 105, 111, 139, 140, 98, 108, 141, 142,
  106, 143, 144, 145, 101, 104, 146, 147, 99, 100, 148, 149, 103, 107, 150, 151,
];
const ID_RE = /^[0-9a-f]{32}$/;

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function sha256Hex(str) {
  const bytes = new TextEncoder().encode(str);
  const hashBuf = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hashBuf), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function getTotals(db, ids) {
  const [wordsRes, votersRes] = await db.batch([
    db.prepare("SELECT word, COUNT(*) AS cnt FROM choices GROUP BY word"),
    db.prepare("SELECT COUNT(DISTINCT ticket) AS n FROM choices"),
  ]);
  const counts = new Map(wordsRes.results.map(row => [Number(row.word), Number(row.cnt)]));
  const c = ids.map(id => counts.get(id) ?? 0);
  const n = Number(votersRes.results?.[0]?.n ?? 0);
  return { n, c };
}

async function serveCachedAsset(request, env) {
  const res = await env.ASSETS.fetch(request);
  if (!res.ok) return res;
  const url = new URL(request.url);
  const headers = new Headers(res.headers);
  const mime = headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  // Pages can return the SPA's index.html with status 200 for missing assets.
  const artwork = url.pathname.startsWith("/art/");
  const font = url.pathname.startsWith("/fonts/");
  const data = url.pathname.startsWith("/data/");
  if ((artwork && mime !== "image/webp") || ((font || data) && mime === "text/html")) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  if ((artwork || font || data) && /-[a-f0-9]{12}\.(webp|woff2|bin)$/.test(url.pathname)) {
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
  } else if (mime === "text/html") {
    headers.set("Cache-Control", "no-cache");
  } else {
    headers.set("Cache-Control", "public, max-age=600, stale-while-revalidate=86400");
  }
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    const ids = pathname === "/api/v43" ? V43_IDS : LEGACY_IDS;
    const isApi = pathname === "/api" || pathname === "/api/v43";

    if (request.method === "GET") {
      if (pathname === "/live") {
        url.pathname = "/live/";
        return serveCachedAsset(new Request(url, request), env);
      }
      if (pathname === "/screen") {
        return Response.redirect(new URL("/screen/", url).toString(), 302);
      }
      if (isApi) {
        const totals = await getTotals(env.DB, ids);
        return jsonResponse(totals, 200);
      }
      return serveCachedAsset(request, env);
    }

    if (request.method === "POST" && isApi) {
      const contentType = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
      if (contentType !== "application/json") {
        return jsonResponse({}, 400);
      }

      const raw = await request.text();
      if (raw.length < 1 || raw.length > 512) {
        return jsonResponse({}, 400);
      }

      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        return jsonResponse({}, 400);
      }

      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return jsonResponse({}, 400);
      }
      const keys = Object.keys(data);
      if (keys.length !== 2 || !("id" in data) || !("words" in data)) {
        return jsonResponse({}, 400);
      }
      if (typeof data.id !== "string" || !ID_RE.test(data.id)) {
        return jsonResponse({}, 400);
      }
      const ws = data.words;
      if (
        !Array.isArray(ws) ||
        ws.length < 5 ||
        ws.length > 8 ||
        ws.some((i) => !Number.isInteger(i) || i < 0 || i >= ids.length) ||
        new Set(ws).size !== ws.length
      ) {
        return jsonResponse({}, 400);
      }

      const ticket = await sha256Hex(data.id);
      const stmts = [
        env.DB.prepare("DELETE FROM choices WHERE ticket = ?").bind(ticket),
        env.DB.prepare(
          "INSERT INTO choices(ticket, word) SELECT ?, value FROM json_each(?)"
        ).bind(ticket, JSON.stringify(ws.map(i => ids[i]))),
      ];
      await env.DB.batch(stmts);
      const totals = await getTotals(env.DB, ids);
      return jsonResponse(totals, 200);
    }

    if (isApi) {
      return jsonResponse({}, 405);
    }

    return env.ASSETS.fetch(request);
  },
};
