export function publicOrigin(req) {
  const configured = process.env.PUBLIC_URL || process.env.DEPLOY_PRIME_URL || process.env.URL;
  if (configured) return configured.replace(/\/$/, "");
  const url = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host;
  const proto = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  return `${proto}://${host}`;
}

export function sameOrigin(req) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const requestOrigin = new URL(req.url).origin;
  return origin === requestOrigin || origin === publicOrigin(req);
}

export function isSecure(req) {
  return publicOrigin(req).startsWith("https://");
}

export function json(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
