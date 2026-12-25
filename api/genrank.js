/**
 * GenRank Pulse - Vercel Serverless Proxy for GenRank.com API v2 (v2.13.1)
 *
 * Official GenRank API v2 has no browser CORS headers and requires
 * `Authorization: Bearer grk_...` from a server. This read-only GET proxy:
 *   1. Validates an allowlisted v2 route path (prevents SSRF / path traversal)
 *   2. Uses server-side `process.env.GENRANK_API_KEY` or optional BYOK header `X-GenRank-Key`
 *   3. Forwards `If-None-Match` (ETag 304) and returns rate-limit/quota/stale headers
 *   4. Never logs or persists user-supplied API keys
 */

const UPSTREAM_BASE = "https://www.genrank.com/api/v2";

const ALLOWED_ROUTE_PATTERNS = [
  /^categories$/,
  /^categories\/[a-z0-9-]+$/,
  /^categories\/[a-z0-9-]+\/(rankings|history|graph|matrix|questions|citations)$/,
  /^entities\/search$/,
  /^entities\/[a-z0-9-]+$/,
  /^entities\/[a-z0-9-]+\/(history|graph|overview)$/,
  /^questions\/results$/,
  /^questions\/[a-z0-9-]+\/(results|history)$/,
  /^sources$/,
  /^models$/,
  /^methodology$/,
  /^regions$/,
  /^runs$/
];

const FORWARD_RESPONSE_HEADERS = [
  "etag",
  "cache-control",
  "retry-after",
  "x-ratelimit-limit",
  "x-ratelimit-remaining",
  "x-ratelimit-reset",
  "x-quota-limit",
  "x-quota-remaining",
  "x-quota-month-limit",
  "x-quota-month-remaining",
  "x-genrank-stale"
];

function isAllowedPath(rawPath) {
  if (typeof rawPath !== "string") return false;
  const cleaned = rawPath.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!cleaned || cleaned.includes("..") || cleaned.includes("://")) return false;
  return ALLOWED_ROUTE_PATTERNS.some((rx) => rx.test(cleaned));
}

module.exports = async function handler(req, res) {
  res.setHeader("Vary", "Authorization, X-GenRank-Key");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (req.method !== "GET") {
    res.status(405).json({
      error: "GenRank API v2 supports GET requests only.",
      code: "METHOD_NOT_ALLOWED"
    });
    return;
  }

  const query = req.query || {};
  const routePath = Array.isArray(query.path) ? query.path[0] : query.path;

  if (!isAllowedPath(routePath)) {
    res.status(400).json({
      error: "Invalid or unsupported GenRank API v2 path parameter.",
      code: "VALIDATION_ERROR"
    });
    return;
  }

  const byokHeader = req.headers["x-genrank-key"];
  const rawKey = (typeof byokHeader === "string" && byokHeader.trim())
    ? byokHeader.trim()
    : (process.env.GENRANK_API_KEY || "").trim();

  if (!rawKey) {
    res.status(401).json({
      error: "GenRank API key missing. Provide X-GenRank-Key header or configure GENRANK_API_KEY on Vercel.",
      code: "UNAUTHORIZED"
    });
    return;
  }

  const normalizedPath = routePath.replace(/^\/+/, "").replace(/\/+$/, "");
  const upstreamUrl = new URL(`${UPSTREAM_BASE}/${normalizedPath}`);

  for (const [k, v] of Object.entries(query)) {
    if (k === "path" || v === undefined || v === null || v === "") continue;
    if (Array.isArray(v)) {
      for (const item of v) {
        if (item !== "") upstreamUrl.searchParams.append(k, String(item));
      }
    } else {
      upstreamUrl.searchParams.set(k, String(v));
    }
  }

  const upstreamHeaders = {
    Authorization: `Bearer ${rawKey}`,
    Accept: "application/json",
    "User-Agent": "GenRank-Pulse/1.0 (Contest 2027)"
  };

  if (typeof req.headers["if-none-match"] === "string" && req.headers["if-none-match"]) {
    upstreamHeaders["If-None-Match"] = req.headers["if-none-match"];
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const upstreamRes = await fetch(upstreamUrl.toString(), {
      method: "GET",
      headers: upstreamHeaders,
      redirect: "follow",
      signal: controller.signal
    });
    clearTimeout(timer);

    for (const h of FORWARD_RESPONSE_HEADERS) {
      const val = upstreamRes.headers.get(h);
      if (val !== null) res.setHeader(h, val);
    }

    if (upstreamRes.status === 304) {
      res.status(304).end();
      return;
    }

    const contentType = upstreamRes.headers.get("content-type") || "application/json; charset=utf-8";
    const bodyText = await upstreamRes.text();
    res.setHeader("Content-Type", contentType);
    res.status(upstreamRes.status).send(bodyText);
  } catch (err) {
    const isTimeout = err && err.name === "AbortError";
    res.status(isTimeout ? 504 : 502).json({
      error: isTimeout
        ? "GenRank API upstream timed out after 12 seconds."
        : "Failed to reach GenRank API v2 upstream.",
      code: isTimeout ? "UPSTREAM_TIMEOUT" : "UPSTREAM_ERROR"
    });
  }
};
