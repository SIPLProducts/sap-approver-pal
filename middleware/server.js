// SAP Middleware — single-file Node.js (Express) service.
// Sits between SAP and the Lovable app. Holds NO database credentials:
// it calls the app's public middleware endpoints
// (POST /api/public/middleware/config and /log) with a shared-secret
// header, and forwards the resolved config to SAP.
//
// Routes:
//   GET  /__health     — public liveness probe
//   POST /sap/test     — probes a configured SAP endpoint (auth: x-shared-secret)
//   POST /sap/invoke   — runs a configured SAP API call    (auth: x-shared-secret)

import "dotenv/config";
import express from "express";
import cors from "cors";
import { z } from "zod";
import { createHash } from "node:crypto";
import http from "node:http";
import https from "node:https";
import { safeParseSapJson } from "./json-repair.js";
import { mapSapResponse } from "./response-mapper.js";

// ---------- env ----------
const PORT = parseInt(process.env.PORT || "3005", 10);

// Shared secret — MUST match MIDDLEWARE_SHARED_SECRET secret on the
// Lovable app side AND "Proxy Secret / Password" in SAP API Settings →
// Middleware Configuration tab.
const SHARED_SECRET =
  process.env.MIDDLEWARE_SHARED_SECRET || process.env.SHARED_SECRET || "";

// Base URL of the Lovable app. Used to fetch SAP configs and write sync log.
// Examples:
//   https://id-preview--<project-id>.lovable.app   (preview)
//   https://project--<project-id>.lovable.app      (published / stable)
const APP_BASE_URL = (process.env.APP_BASE_URL || "").replace(/\/+$/, "");

// Optional offline smoke-test mode. When MIDDLEWARE_MOCK=1, the middleware
// skips the app call and builds a config from SAP_BP_* env vars below.
const MOCK_MODE = process.env.MIDDLEWARE_MOCK === "1";

// Timeouts.
const TIMEOUT_MS         = parseInt(process.env.SAP_REQUEST_TIMEOUT_MS || "300000", 10);
const CONNECT_TIMEOUT_MS = parseInt(process.env.SAP_CONNECT_TIMEOUT_MS || "60000", 10);
const HEADERS_TIMEOUT_MS = parseInt(process.env.SAP_HEADERS_TIMEOUT_MS || "60000", 10);
const BODY_TIMEOUT_MS    = parseInt(process.env.SAP_BODY_TIMEOUT_MS    || "60000", 10);

// Optional SAP fallbacks — only used in MOCK_MODE or when the app returns
// a row without URL/credentials.
const FALLBACK_BP_URL      = process.env.SAP_BP_API_URL  || "";
const FALLBACK_DMS_URL     = process.env.SAP_DMS_API_URL || FALLBACK_BP_URL;
const FALLBACK_BP_USERNAME = process.env.SAP_BP_USERNAME || "";
const FALLBACK_BP_PASSWORD = process.env.SAP_BP_PASSWORD || "";

if (!SHARED_SECRET) {
  console.error("[fatal] MIDDLEWARE_SHARED_SECRET is required.");
  process.exit(1);
}
if (!MOCK_MODE && !APP_BASE_URL) {
  console.error(
    "[fatal] APP_BASE_URL is required (or set MIDDLEWARE_MOCK=1 for offline mode).",
  );
  process.exit(1);
}

// ---------- shared-secret auth (incoming) ----------
function requireSharedSecret(req, res, next) {
  const got = req.header("x-shared-secret");
  if (!got || got !== SHARED_SECRET) {
    return res.status(401).json({ ok: false, error: "Invalid or missing x-shared-secret" });
  }
  next();
}

// ---------- app-side calls (config + log) ----------
async function appFetch(path, body) {
  const res = await fetch(`${APP_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-shared-secret": SHARED_SECRET,
    },
    body: JSON.stringify(body),
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  // Detect auth-gated hosts (id-preview--*.lovable.app) that 302 to auth-bridge.
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location") || "";
    throw new Error(
      `APP_BASE_URL is auth-gated (redirected to ${loc || "an auth page"}). ` +
      `Use the STABLE host instead — e.g. https://project--<project-id>-dev.lovable.app ` +
      `(preview) or https://project--<project-id>.lovable.app (published). ` +
      `Never use the id-preview--... host.`,
    );
  }

  const contentType = res.headers.get("content-type") || "";
  const rawText = await res.text();

  if (!contentType.includes("application/json")) {
    throw new Error(
      `${path} returned non-JSON (HTTP ${res.status}, content-type=${contentType || "unknown"}). ` +
      `APP_BASE_URL is likely wrong or auth-gated. ` +
      `Use https://project--<project-id>-dev.lovable.app instead of id-preview--... ` +
      `First 120 chars: ${rawText.slice(0, 120)}`,
    );
  }

  let json;
  try {
    json = JSON.parse(rawText);
  } catch {
    throw new Error(`${path} returned invalid JSON (HTTP ${res.status})`);
  }

  if (!res.ok || !json.ok) {
    throw new Error(json.error || `${path} failed: HTTP ${res.status}`);
  }
  return json;
}


// ---------- config loader (30s cache) ----------
const TTL_MS = 30_000;
const configCache = new Map();

function buildMockConfig(configId) {
  const url = FALLBACK_BP_URL || FALLBACK_DMS_URL;
  if (!url) throw new Error("MOCK_MODE: no SAP_BP_API_URL configured");
  return {
    id: configId,
    name: "mock",
    module: "COMMON",
    endpoint_url: url,
    http_method: "GET",
    auth_type: FALLBACK_BP_USERNAME ? "basic" : "none",
    is_active: true,
    updated_at: new Date().toISOString(),
    credentials: {
      username: FALLBACK_BP_USERNAME || null,
      password: FALLBACK_BP_PASSWORD || null,
      extra_headers: {},
    },
    requestFields: [],
    responseFields: [],
  };
}

async function loadConfig(key) {
  // `key` is either a UUID configId or a config name (e.g. "Price_Approval_Fetch").
  const cached = configCache.get(key);
  if (cached && Date.now() - cached.at < TTL_MS) return cached.cfg;

  let cfg;
  if (MOCK_MODE) {
    cfg = buildMockConfig(key);
  } else {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
    const body = isUuid ? { configId: key } : { name: key };
    const json = await appFetch("/api/public/middleware/config", body);
    cfg = json.config;
  }

  // Apply per-module URL fallback if app returned no endpoint_url.
  if (!cfg.endpoint_url) {
    cfg.endpoint_url =
      cfg.module === "MM" ? FALLBACK_DMS_URL : FALLBACK_BP_URL;
  }
  // Apply credential fallbacks. Treat empty strings as "not set" so a
  // saved-but-blank per-config credential row falls through to the global
  // SAP Connection env defaults.
  cfg.credentials = cfg.credentials || { extra_headers: {} };
  const isBlank = (v) => v == null || (typeof v === "string" && v.trim() === "");
  if (isBlank(cfg.credentials.username)) cfg.credentials.username = FALLBACK_BP_USERNAME || null;
  if (isBlank(cfg.credentials.password)) cfg.credentials.password = FALLBACK_BP_PASSWORD || null;
  cfg.credentials.extra_headers = cfg.credentials.extra_headers || {};

  // Auto-upgrade to Basic auth when credentials are present but auth_type
  // was left as 'none' / empty on the API row. SAP returns an HTML login
  // page on unauthenticated requests, which silently looks like "0 rows".
  if (
    (isBlank(cfg.auth_type) || cfg.auth_type === "none") &&
    !isBlank(cfg.credentials.username) &&
    !isBlank(cfg.credentials.password)
  ) {
    cfg.auth_type = "basic";
  }

  if (!cfg.endpoint_url) {
    throw new Error(`Config ${key} has no endpoint_url and no fallback env URL is set`);
  }

  // Cache under both the lookup key and the resolved id so subsequent calls hit it either way.
  configCache.set(key, { at: Date.now(), cfg });
  if (cfg.id && cfg.id !== key) configCache.set(cfg.id, { at: Date.now(), cfg });
  return cfg;
}

async function writeLog(entry) {
  if (MOCK_MODE) return;
  try {
    await appFetch("/api/public/middleware/log", entry);
  } catch (e) {
    console.error("[log] failed", e.message);
  }
}

// ---------- field mapping ----------
function evalExpr(expr, inputs) {
  let out = expr || "";
  out = out.replace(/today\(\)/g, new Date().toISOString().slice(0, 10));
  out = out.replace(/now\(\)/g, new Date().toISOString());
  out = out.replace(/\$\{input\.([a-zA-Z0-9_]+)\}/g, (_, k) => {
    const v = inputs[k];
    return v == null ? "" : String(v);
  });
  return out;
}

function getNested(obj, path) {
  if (!obj || typeof obj !== "object") return undefined;
  if (Object.prototype.hasOwnProperty.call(obj, path)) return obj[path];
  const parts = path.split(".");
  let cur = obj;
  for (const k of parts) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = cur[k];
  }
  return cur;
}

function resolveRequestField(field, inputs) {
  switch (field.source) {
    case "static": return field.default_value ?? null;
    case "column": {
      const v = getNested(inputs, field.field_name);
      return v ?? field.default_value ?? null;
    }
    case "secret": return field.default_value ? process.env[field.default_value] ?? null : null;
    case "expr":   return evalExpr(field.default_value ?? "", inputs);
    default:       return null;
  }
}

function setPath(obj, path, value) {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (cur[k] == null || typeof cur[k] !== "object") cur[k] = {};
    cur = cur[k];
  }
  cur[parts[parts.length - 1]] = value;
}

function splitArrayField(name) {
  const idx = name.indexOf("[].");
  if (idx === -1) return null;
  return { arrayRoot: name.slice(0, idx), leaf: name.slice(idx + 3) };
}

function buildRequestPayload(fields, inputs) {
  const payload = {};
  const missing = [];
  // Group array-leaf fields by their array root.
  const arrayGroups = new Map(); // root -> { leaves:Set, required:boolean }
  const scalarFields = [];
  for (const f of fields) {
    const split = splitArrayField(f.field_name);
    if (split) {
      const g = arrayGroups.get(split.arrayRoot) ?? { leaves: new Set(), required: false };
      g.leaves.add(split.leaf);
      if (f.required) g.required = true;
      arrayGroups.set(split.arrayRoot, g);
    } else {
      scalarFields.push(f);
    }
  }

  // Scalars (flat or dotted)
  for (const f of scalarFields) {
    const value = resolveRequestField(f, inputs);
    if (f.required && (value === null || value === undefined || value === "")) {
      missing.push(f.field_name);
    }
    if (f.field_name.includes(".")) {
      setPath(payload, f.field_name, value);
    } else {
      payload[f.field_name] = value;
    }
  }

  // Arrays: prefer nested inputs.<arrayRoot path>, fallback to flat key.
  for (const [arrayRoot, group] of arrayGroups) {
    const raw = getNested(inputs, arrayRoot);
    if (!Array.isArray(raw) || raw.length === 0) {
      if (group.required) missing.push(arrayRoot);
      if (raw === undefined) continue;
    }
    const list = Array.isArray(raw) ? raw : [];
    const mapped = list.map((row) => {
      const out = {};
      if (row && typeof row === "object") {
        for (const leaf of group.leaves) out[leaf] = row[leaf] ?? null;
      }
      return out;
    });
    if (arrayRoot.includes(".")) setPath(payload, arrayRoot, mapped);
    else payload[arrayRoot] = mapped;
  }

  if (missing.length) throw new Error(`Missing required field(s): ${missing.join(", ")}`);
  return payload;
}

// ---------- SAP invoker ----------
const oauthTokenCache = new Map();

async function getOauthToken(cfg) {
  const cached = oauthTokenCache.get(cfg.id);
  if (cached && cached.expiresAt > Date.now() + 5_000) return cached.token;

  const tokenUrl = cfg.credentials.extra_headers?.oauth_token_url;
  if (!tokenUrl || !cfg.credentials.username || !cfg.credentials.password) return null;

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: cfg.credentials.username,
    client_secret: cfg.credentials.password,
  });
  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    console.error("[oauth] token fetch failed", res.status);
    return null;
  }
  const json = await res.json();
  if (!json.access_token) return null;
  oauthTokenCache.set(cfg.id, {
    token: json.access_token,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
  });
  return json.access_token;
}

async function buildAuthHeaders(cfg) {
  const headers = {};
  if (cfg.auth_type === "basic" && cfg.credentials.username && cfg.credentials.password) {
    const token = Buffer.from(`${cfg.credentials.username}:${cfg.credentials.password}`).toString("base64");
    headers.Authorization = `Basic ${token}`;
  } else if (cfg.auth_type === "oauth") {
    const token = await getOauthToken(cfg);
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchWithTimeout(url, init) {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    if (e?.name === "TimeoutError" || e?.name === "AbortError") {
      const err = new Error(`SAP request timed out after ${TIMEOUT_MS}ms`);
      err.code = "ETIMEDOUT";
      throw err;
    }
    throw e;
  }
}

// Node's fetch (undici) forbids a request body on GET/HEAD. Postman works because
// libcurl permits it. For SAP services (e.g. znfa_ter) that read parameters from
// the JSON body even on GET, we use Node's raw http/https client and wrap the
// result to match the subset of `fetch`'s Response API used by invokeSap.
async function rawHttpRequestWithBody(urlStr, { method, headers, body }) {
  const u = new URL(urlStr);
  const lib = u.protocol === "https:" ? https : http;
  const outHeaders = { ...headers };
  if (body != null && outHeaders["Content-Length"] == null) {
    outHeaders["Content-Length"] = Buffer.byteLength(body);
  }
  return await new Promise((resolve, reject) => {
    const req = lib.request(
      {
        protocol: u.protocol,
        hostname: u.hostname,
        port: u.port || (u.protocol === "https:" ? 443 : 80),
        path: `${u.pathname}${u.search}`,
        method,
        headers: outHeaders,
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          const status = res.statusCode ?? 0;
          const wrapped = {
            ok: status >= 200 && status < 300,
            status,
            statusText: res.statusMessage ?? "",
            headers: {
              get: (name) => {
                const key = Object.keys(res.headers).find(
                  (k) => k.toLowerCase() === String(name).toLowerCase(),
                );
                const v = key ? res.headers[key] : undefined;
                return Array.isArray(v) ? v.join(", ") : v ?? null;
              },
            },
            text: async () => buf.toString("utf8"),
            clone() { return wrapped; },
          };
          resolve(wrapped);
        });
        res.on("error", reject);
      },
    );
    req.setTimeout(TIMEOUT_MS, () => {
      const err = new Error(`SAP request timed out after ${TIMEOUT_MS}ms`);
      err.code = "ETIMEDOUT";
      req.destroy(err);
    });
    req.on("error", reject);
    if (body != null) req.write(body);
    req.end();
  });
}



async function invokeSap(cfg, inputs, opts = {}) {
  const payload = buildRequestPayload(cfg.requestFields, inputs);
  const url = new URL(cfg.endpoint_url);

  const headers = {
    Accept: "application/json",
    ...cfg.credentials.extra_headers,
    ...(await buildAuthHeaders(cfg)),
  };

  let body;
  const payloadKeys = Object.keys(payload);
  if (["GET", "DELETE", "HEAD"].includes(cfg.http_method)) {
    // Match Postman: SAP services like znfa_ter read USER_ID from the JSON body
    // even on GET. When we have a payload, send it as a JSON body on GET/DELETE
    // instead of appending to the query string. Empty payload keeps plain GET.
    if (payloadKeys.length > 0) {
      headers["Content-Type"] = headers["Content-Type"] ?? "application/json";
      body = JSON.stringify(payload);
    }
  } else {
    headers["Content-Type"] = headers["Content-Type"] ?? "application/json";
    body = JSON.stringify(payload);
  }


  // Redact password/secret keys ONLY in this outbound REQUEST log — this mutates
  // a deep clone of the payload, never the actual outbound body, and it never
  // touches the SAP response (responses are returned to the caller verbatim).
  try {
    const redacted = JSON.parse(JSON.stringify(payload));
    const stack = [redacted];
    while (stack.length) {
      const node = stack.pop();
      if (node && typeof node === "object") {
        for (const k of Object.keys(node)) {
          if (/password|pswd|secret/i.test(k)) node[k] = "***";
          else if (node[k] && typeof node[k] === "object") stack.push(node[k]);
        }
      }
    }
    console.log(`[/sap/invoke] outbound ${cfg.http_method} ${url.toString()} payload=`, JSON.stringify(redacted));
  } catch {}

  const t0 = Date.now();
  // GET/DELETE with a body is legal HTTP and Postman does it, but Node's fetch
  // (undici) forbids it — route those through the raw http client instead.
  // We also route POST/PUT with a body through the raw client so Content-Length
  // is always set explicitly (some SAP ICF endpoints reject chunked bodies with
  // "No data entered" when Content-Length is missing).
  const needsRawHttp = body != null;
  const res = needsRawHttp
    ? await rawHttpRequestWithBody(url.toString(), { method: cfg.http_method, headers, body })
    : await fetchWithTimeout(url.toString(), { method: cfg.http_method, headers, body });
  const latency_ms = Date.now() - t0;

  const contentType = res.headers.get("content-type") ?? "";
  const text = await res.text().catch(() => "");

  // Raw SAP response log (pre-mapping) — helps diagnose cases where mapResponse
  // strips data because SAP returned an unexpected envelope. Log-only; behavior
  // of invokeSap / mapResponse is unchanged.
  console.log(
    `[/sap/invoke] raw sap body url=${url.toString()} status=${res.status} ` +
    `content-type=${contentType || "unknown"} basic_user=${cfg.credentials?.username ?? "(none)"} ` +
    `bytes=${text.length} body=`,
    text.length > 2000 ? `${text.slice(0, 2000)}…(truncated)` : text,
  );


  // Exact-reproduction trace: everything needed to replay this request in
  // Postman and compare responses byte-for-byte.
  const payloadSha = createHash("sha256").update(body ?? url.toString()).digest("hex");

  // Detect SAP login / error HTML page — SAP returns 200 OK with HTML when
  // the request is unauthenticated or the user is locked. Surface this
  // clearly instead of letting the UI render "0 rows".
  const looksLikeHtml =
    contentType.includes("text/html") || /^\s*<(!doctype|html|head|body)/i.test(text);
  if (looksLikeHtml) {
    console.log(`[/sap/invoke] trace url=${url.toString()} method=${cfg.http_method} payload_sha256=${payloadSha} response=HTML(${text.length}b)`);
    return {
      ok: false,
      status: res.status,
      latency_ms,
      data: {
        __sap_html_error: true,
        message:
          "SAP returned an HTML page instead of JSON — most likely an authentication failure (check SAP Connection username/password) or wrong sap-client.",
        __raw_preview: String(text).slice(0, 500),
      },
    };
  }

  const parsed = contentType.includes("application/json") || /^\s*[\[{]/.test(text)
    ? safeParseSapJson(text)
    : { value: text, repaired: false };
  const raw = parsed.value;

  const rowCount = raw && typeof raw === "object"
    ? (Array.isArray(raw.DATA) ? raw.DATA.length
      : Array.isArray(raw.data) ? raw.data.length
      : Array.isArray(raw) ? raw.length : null)
    : null;
  console.log(
    `[/sap/invoke] trace url=${url.toString()} method=${cfg.http_method} ` +
    `payload_sha256=${payloadSha} response_bytes=${text.length} ` +
    `rows=${rowCount ?? "n/a"} json_repaired=${parsed.repaired}`,
  );

  const data = opts.skipMapping ? raw : mapSapResponse(cfg.responseFields, raw);
  return {
    ok: res.ok,
    status: res.status,
    latency_ms,
    data,
    trace: {
      url: url.toString(),
      method: cfg.http_method,
      payload_sha256: payloadSha,
      response_bytes: text.length,
      rows: rowCount,
      json_repaired: parsed.repaired,
    },
  };
}


async function probeSap(cfg) {
  const headers = {
    Accept: "application/json",
    ...cfg.credentials.extra_headers,
    ...(await buildAuthHeaders(cfg)),
  };
  const t0 = Date.now();
  try {
    const res = await fetchWithTimeout(cfg.endpoint_url, { method: "HEAD", headers });
    return {
      ok: res.ok,
      status: res.status,
      latency_ms: Date.now() - t0,
      message: `${res.status} ${res.statusText}`,
    };
  } catch (e) {
    return { ok: false, status: 0, latency_ms: Date.now() - t0, message: e.message };
  }
}

// ---------- app ----------
const app = express();
app.use(cors({ origin: true, allowedHeaders: ["Content-Type", "x-shared-secret"] }));
app.use(express.json({ limit: "1mb" }));

// Request logger — prints every incoming request URL, headers (redacted),
// and JSON body so the operator can see exactly what the app is sending.
app.use((req, _res, next) => {
  if (req.path === "/__health") return next();
  const redactedHeaders = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (/^(authorization|x-shared-secret)$/i.test(k)) redactedHeaders[k] = "***redacted***";
    else redactedHeaders[k] = v;
  }
  console.log(`\n[request] ${req.method} ${req.originalUrl}`);
  console.log(`[request] headers=`, redactedHeaders);
  if (req.body && Object.keys(req.body).length) {
    try {
      console.log(`[request] body=`, JSON.stringify(req.body, null, 2));
    } catch {
      console.log(`[request] body=<unserializable>`);
    }
  }
  next();
});


// Health
app.get("/__health", (_req, res) => {
  res.json({
    ok: true,
    service: "sap-middleware",
    mode: MOCK_MODE ? "mock" : "live",
    app_base_url: MOCK_MODE ? null : APP_BASE_URL,
    time: new Date().toISOString(),
  });
});

// Test connection
const TestBody = z.object({ configId: z.string().uuid() });
app.post("/sap/test", requireSharedSecret, async (req, res) => {
  const parsed = TestBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ ok: false, error: parsed.error.message });

  try {
    const cfg = await loadConfig(parsed.data.configId);
    const result = await probeSap(cfg);
    await writeLog({
      configId: parsed.data.configId,
      status: result.ok ? "ok" : "error",
      latency_ms: result.latency_ms,
      message: `test: ${result.message}`,
    });
    return res.json(result);
  } catch (e) {
    console.error("[test] failed", e.message);
    return res.status(500).json({ ok: false, error: e.message });
  }
});

// Invoke
const InvokeBody = z.object({
  configId: z.string().uuid(),
  inputs: z.record(z.string(), z.unknown()).optional().default({}),
  raw: z.boolean().optional(),
});
app.post("/sap/invoke", requireSharedSecret, async (req, res) => {
  const parsed = InvokeBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ ok: false, error: parsed.error.message });
  const { configId, inputs, raw } = parsed.data;
  console.log("[/sap/invoke] raw flag =", raw === true, "skipMapping will be", raw === true);

  try {
    const cfg = await loadConfig(configId);
    console.log(`[/sap/invoke] config name=${cfg.name} id=${cfg.id} url=${cfg.endpoint_url} method=${cfg.http_method}`);
    console.log(`[/sap/invoke] inputs from app =`, JSON.stringify(inputs));
    const result = await invokeSap(cfg, inputs, { skipMapping: raw === true });
    const fullBody = typeof result.data === "string"
      ? result.data
      : JSON.stringify(result.data);
    console.log(`[/sap/invoke] sap status=${result.status} latency=${result.latency_ms}ms body=`, clipLog(fullBody));
    await writeLog({
      configId,
      status: result.ok ? "ok" : "error",
      latency_ms: result.latency_ms,
      message: `invoke: ${result.status} ${fullBody.slice(0, 1900)}`,
    });
    return res.status(result.ok ? 200 : 502).json(result);

  } catch (e) {
    console.error("[invoke] failed", e.message);
    await writeLog({
      configId,
      status: "error",
      latency_ms: 0,
      message: `invoke: ${e.message}`.slice(0, 500),
    });
    return res.status(500).json({ ok: false, error: e.message });
  }
});

// Generic verbatim passthrough invoke. Accepts `inputs` as an ARRAY or object
// and forwards it to SAP exactly as received (no request-field mapping, no
// response mapping). Used by APIs whose SAP contract is a JSON array body.
const RawInvokeBody = z.object({
  configId: z.string().uuid().optional(),
  configName: z.string().min(1).optional(),
  inputs: z.union([z.array(z.unknown()), z.record(z.string(), z.unknown())]),
});
app.post("/sap/raw-invoke", requireSharedSecret, async (req, res) => {
  const parsed = RawInvokeBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ ok: false, error: parsed.error.message });
  const { configId, configName, inputs } = parsed.data;
  const ref = configId || configName;
  if (!ref) return res.status(400).json({ ok: false, error: "configId or configName is required" });

  let cfgId = null;
  const tReq = Date.now();
  console.log(`[/sap/raw-invoke] request received ref=${ref}`);
  try {
    const cfg = await loadConfig(ref);
    cfgId = cfg.id;
    console.log(`[/sap/raw-invoke] config name=${cfg.name} url=${cfg.endpoint_url} method=${cfg.http_method} settings_loaded_in=${Date.now() - tReq}ms`);
    const result = await invokeSapRaw(cfg, inputs);
    await writeLog({
      configId: cfg.id,
      status: result.ok ? "ok" : "error",
      latency_ms: result.latency_ms,
      message: `raw-invoke ${cfg.name}: ${result.status}`,
    });
    res.status(result.ok ? 200 : 502).json(result);
    console.log(`[/sap/raw-invoke] reply sent name=${cfg.name} total=${Date.now() - tReq}ms`);
    return;
  } catch (e) {
    console.error(`[/sap/raw-invoke] failed after ${Date.now() - tReq}ms`, e.message);
    if (cfgId) {
      await writeLog({
        configId: cfgId,
        status: "error",
        latency_ms: 0,
        message: `raw-invoke: ${e.message}`.slice(0, 500),
      });
    }
    return res.status(500).json({ ok: false, error: e.message });
  }
});


// ---------- Named business endpoints ----------
// These aliases make the middleware log human-readable. Each one resolves a
// config by NAME (not UUID) via the same /api/public/middleware/config route,
// then runs the same invoke pipeline as /sap/invoke. Add a new route here
// whenever you wire a new SAP API into the app.
const NamedInvokeBody = z.object({
  inputs: z.record(z.string(), z.unknown()).optional().default({}),
});

function namedInvokeRoute(path, configName) {
  app.post(path, requireSharedSecret, async (req, res) => {
    const parsed = NamedInvokeBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ ok: false, error: parsed.error.message });
    const { inputs } = parsed.data;

    let cfgId = null;
    try {
      const cfg = await loadConfig(configName);
      cfgId = cfg.id;
      console.log(`[${path}] config name=${cfg.name} id=${cfg.id} url=${cfg.endpoint_url} method=${cfg.http_method}`);
      console.log(`[${path}] inputs from app =`, JSON.stringify(inputs));
      const result = await invokeSap(cfg, inputs);
      const fullBody = typeof result.data === "string"
        ? result.data
        : JSON.stringify(result.data);
      console.log(`[${path}] sap status=${result.status} latency=${result.latency_ms}ms body=`, clipLog(fullBody));
      await writeLog({
        configId: cfg.id,
        status: result.ok ? "ok" : "error",
        latency_ms: result.latency_ms,
        message: `${path}: ${result.status} ${fullBody.slice(0, 1900)}`,
      });

      if (!result.ok) {
        return res.status(502).json({
          ok: false,
          status: result.status,
          latency_ms: result.latency_ms,
          error: `SAP returned ${result.status}`,
          data: result.data,
        });
      }
      return res.status(200).json(result);
    } catch (e) {
      console.error(`[${path}] failed`, e.message);
      if (cfgId) {
        await writeLog({
          configId: cfgId,
          status: "error",
          latency_ms: 0,
          message: `${path}: ${e.message}`.slice(0, 500),
        });
      }
      return res.status(500).json({ ok: false, error: e.message });
    }
  });
}

// Printing very large SAP bodies to a Windows console is slow enough to stall
// the request, so bodies above this size are logged as a short preview only.
const LOG_FULL_LIMIT = 20000;
function clipLog(text) {
  const t = typeof text === "string" ? text : String(text ?? "");
  if (t.length <= LOG_FULL_LIMIT) return t;
  return `${t.slice(0, 500)}… [truncated, ${t.length} chars total]`;
}

// Raw passthrough invoker — sends inputs verbatim as the SAP request body.
// Used for write endpoints (e.g. Approve/Reject) where the caller has already
// shaped the exact SAP payload and field mapping must NOT be applied.
async function invokeSapRaw(cfg, rawBody) {
  const url = cfg.endpoint_url;
  const method = (cfg.http_method || "PUT").toUpperCase();
  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...cfg.credentials.extra_headers,
    ...(await buildAuthHeaders(cfg)),
  };
  const body = JSON.stringify(rawBody);
  console.log(`[raw-invoke] ${method} ${url} payload=`, clipLog(body));
  console.log(`[raw-invoke] SAP call started (timeout ${TIMEOUT_MS}ms)`);
  const t0 = Date.now();
  const res = await fetchWithTimeout(url, { method, headers, body });
  const headers_ms = Date.now() - t0;
  const contentType = res.headers.get("content-type") ?? "";
  const text = await res.text().catch(() => "");
  const latency_ms = Date.now() - t0;
  console.log(`[raw-invoke] SAP answered status=${res.status} headers_in=${headers_ms}ms body_in=${latency_ms}ms size=${Buffer.byteLength(text)} bytes`);
  // Full unmasked response log — the middleware never masks SAP responses.
  // Kept full-length (not sliced) so operators can verify the exact value SAP
  // returned (e.g. ZPASSWORD in the Forgot flow).
  console.log(`[raw-invoke] ${method} ${url} status=${res.status} raw=`, clipLog(text));
  const parsedRaw = contentType.includes("application/json") || /^\s*[\[{]/.test(text)
    ? safeParseSapJson(text)
    : { value: text, repaired: false };
  const data = parsedRaw.value;
  if (parsedRaw.repaired) {
    console.log(`[raw-invoke] NOTE: SAP JSON was malformed and repaired (string-safe)`);
  }
  if (Array.isArray(data)) console.log(`[raw-invoke] rows=${data.length}`);
  if (Buffer.byteLength(text) <= LOG_FULL_LIMIT) {
    console.log(`[raw-invoke] ${method} ${url} parsed=`,
      typeof data === "string" ? data : JSON.stringify(data));
  }

  return { ok: res.ok, status: res.status, latency_ms, data };
}

function namedRawInvokeRoute(path, configName) {
  app.post(path, requireSharedSecret, async (req, res) => {
    const parsed = NamedInvokeBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ ok: false, error: parsed.error.message });
    const { inputs } = parsed.data;

    let cfgId = null;
    try {
      const cfg = await loadConfig(configName);
      cfgId = cfg.id;
      const result = await invokeSapRaw(cfg, inputs);
      await writeLog({
        configId: cfg.id,
        status: result.ok ? "ok" : "error",
        latency_ms: result.latency_ms,
        message: `${path}: ${result.status}`,
      });
      return res.status(result.ok ? 200 : 502).json(result);
    } catch (e) {
      console.error(`[${path}] failed`, e.message);
      if (cfgId) {
        await writeLog({
          configId: cfgId,
          status: "error",
          latency_ms: 0,
          message: `${path}: ${e.message}`.slice(0, 500),
        });
      }
      return res.status(500).json({ ok: false, error: e.message });
    }
  });
}

// SD — Price Approvals
namedInvokeRoute("/price_approval/Fetch",                "Price_Approval_Fetch");
namedRawInvokeRoute("/price_approval/Price_Approve_Reject", "Price_Approve_Reject");

// SD — Contract Approvals
namedInvokeRoute("/contract_approval/Fetch",                      "Contract_Approval_Fetch");
namedRawInvokeRoute("/contract_approval/Contract_Approve_Reject", "Contract_Approve_Reject");

// SD — Sales Order Approvals
namedInvokeRoute("/sales_order_approval/Fetch",                   "Sales_Approval_Fetch");
namedRawInvokeRoute("/sales_order_approval/Sales_Order_Approve_Reject", "Sales_Order_Approve_Reject");

// SD — Service Certificate & SO Approvals (raw passthrough; sends inputs verbatim)
namedRawInvokeRoute("/service_certificate/Fetch", "Sevice_Certificate_Fetch");
namedRawInvokeRoute("/service_certificate/Service_Certificate_Approve_Reject", "Service_Certificate_Approve_Reject");

// Auth — Login (raw passthrough; sends { LOGIN: { USER, PASSWORD } } verbatim)
namedRawInvokeRoute("/login/Login_API", "Login_API");
namedRawInvokeRoute("/login/Forgot_API", "Forgot_API");

// MM — Gate Process (named alias for cleaner logs; same pipeline as /sap/invoke)
namedInvokeRoute("/gate_pass/Fetch", "Gate_Pass_Fetch_API");





// Error handler
app.use((err, _req, res, _next) => {
  console.error("[unhandled]", err.message);
  res.status(500).json({ ok: false, error: err.message });
});

const server = app.listen(PORT, () => {
  console.log(`[sap-middleware] listening on :${PORT} (${MOCK_MODE ? "mock" : "live"} mode)`);
  console.log(`[sap-middleware] build=${new Date().toISOString()} — response bodies are NEVER masked (only outbound request-log keys password/pswd/secret are redacted for console safety)`);
  if (!MOCK_MODE) console.log(`[sap-middleware] app: ${APP_BASE_URL}`);
  console.log(`[sap-middleware] timeouts request=${TIMEOUT_MS}ms headers=${HEADERS_TIMEOUT_MS}ms body=${BODY_TIMEOUT_MS}ms keepAlive=${CONNECT_TIMEOUT_MS}ms`);
});

server.headersTimeout   = HEADERS_TIMEOUT_MS;
server.requestTimeout   = BODY_TIMEOUT_MS;
server.keepAliveTimeout = CONNECT_TIMEOUT_MS;
