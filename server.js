import { join, normalize, sep } from "node:path";

const PORT = Number.parseInt(process.env.PORT ?? "3000", 10) || 3000;
const PUBLIC_DIR = process.env.PUBLIC_DIR ? normalize(process.env.PUBLIC_DIR) : null;
const links = new Map();

const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

function buildBaseUrl() {
  if (process.env.BASE_URL) {
    return process.env.BASE_URL.replace(/\/+$/, "");
  }

  if (process.env.RAILWAY_PUBLIC_DOMAIN) {
    return `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`.replace(/\/+$/, "");
  }

  return `http://localhost:${PORT}`;
}

const BASE_URL = buildBaseUrl();

function jsonResponse(status, data) {
  return Response.json(data, {
    status,
    headers: corsHeaders(),
  });
}

function textResponse(status, text) {
  return new Response(text, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      ...corsHeaders(),
    },
  });
}

function isHttpUrl(value) {
  if (typeof value !== "string") {
    return false;
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function randomCode(length = 6) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);

  let code = "";
  for (const byte of bytes) {
    code += BASE62[byte % BASE62.length];
  }

  return code;
}

function createUniqueCode() {
  let code;
  do {
    code = randomCode(6);
  } while (links.has(code));

  return code;
}

async function tryServeStatic(pathname) {
  if (!PUBLIC_DIR) {
    return null;
  }

  if (pathname.includes("\0")) {
    return null;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const relativePath = decodedPath === "/" ? "index.html" : decodedPath.slice(1);
  const filePath = normalize(join(PUBLIC_DIR, relativePath));
  const allowedPrefix = PUBLIC_DIR.endsWith(sep) ? PUBLIC_DIR : PUBLIC_DIR + sep;

  if (filePath !== PUBLIC_DIR && !filePath.startsWith(allowedPrefix)) {
    return null;
  }

  const file = Bun.file(filePath);
  if (!(await file.exists())) {
    return null;
  }

  const headers = new Headers(corsHeaders());
  if (file.type) {
    headers.set("Content-Type", file.type);
  }

  return new Response(file, {
    status: 200,
    headers,
  });
}

Bun.serve({
  port: PORT,
  async fetch(req) {
    const { pathname } = new URL(req.url);

    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(),
      });
    }

    if (req.method === "POST" && pathname === "/api/links") {
      let body;
      try {
        body = await req.json();
      } catch {
        return textResponse(400, "Invalid JSON");
      }

      if (!isHttpUrl(body?.url)) {
        return textResponse(400, "URL must start with http:// or https://");
      }

      const code = createUniqueCode();
      const createdAt = new Date().toISOString();
      const link = {
        code,
        url: body.url,
        shortUrl: `${BASE_URL}/${code}`,
        hits: 0,
        createdAt,
      };

      links.set(code, link);
      return jsonResponse(201, link);
    }

    if (req.method === "GET" && pathname === "/api/links") {
      return jsonResponse(200, Array.from(links.values()));
    }

    if (req.method === "GET") {
      const staticFileResponse = await tryServeStatic(pathname);
      if (staticFileResponse) {
        return staticFileResponse;
      }

      const code = pathname.slice(1);
      if (!code || code.includes("/")) {
        return textResponse(404, "Not found");
      }

      const link = links.get(code);
      if (!link) {
        return textResponse(404, "Not found");
      }

      link.hits += 1;
      return new Response(null, {
        status: 302,
        headers: {
          Location: link.url,
          ...corsHeaders(),
        },
      });
    }

    return textResponse(404, "Not found");
  },
});

console.log(`Snip backend running on ${BASE_URL} (listening on port ${PORT})`);
