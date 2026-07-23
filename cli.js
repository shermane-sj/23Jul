#!/usr/bin/env node

const { spawn } = require("node:child_process");

const DEFAULT_API = "http://localhost:3000";
const API_BASE = (process.env.SNIP_API || DEFAULT_API).replace(/\/+$/, "");

function usage() {
  return [
    "snip <command>",
    "",
    "Commands:",
    "  snip add <url>    Create a short link and print shortUrl",
    "  snip ls           List links as code/hits/url",
    "  snip open <code>  Resolve code and open target URL in browser",
    "  snip help         Show this help",
  ].join("\n");
}

function printErrorAndExit(message) {
  console.error(message);
  process.exit(1);
}

function validateHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

async function request(path, options) {
  try {
    return await fetch(`${API_BASE}${path}`, options);
  } catch {
    throw new Error(`Backend unreachable at ${API_BASE}`);
  }
}

async function readErrorMessage(response) {
  try {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await response.json();
      if (body && typeof body.error === "string") {
        return body.error;
      }
      return JSON.stringify(body);
    }

    const text = await response.text();
    return text || response.statusText;
  } catch {
    return response.statusText || "Request failed";
  }
}

async function addLink(url) {
  if (!url || !validateHttpUrl(url)) {
    throw new Error("Invalid URL. Use an http:// or https:// URL.");
  }

  const response = await request("/api/links", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    const message = await readErrorMessage(response);
    throw new Error(`API error (${response.status}): ${message}`);
  }

  const body = await response.json();
  if (!body || typeof body.shortUrl !== "string") {
    throw new Error("API returned an unexpected response.");
  }

  console.log(body.shortUrl);
}

function pad(value, width) {
  return String(value).padEnd(width, " ");
}

function padLeft(value, width) {
  return String(value).padStart(width, " ");
}

async function listLinks() {
  const response = await request("/api/links", { method: "GET" });

  if (!response.ok) {
    const message = await readErrorMessage(response);
    throw new Error(`API error (${response.status}): ${message}`);
  }

  const links = await response.json();
  if (!Array.isArray(links)) {
    throw new Error("API returned an unexpected response.");
  }

  if (links.length === 0) {
    console.log("No links yet.");
    return;
  }

  const codeWidth = Math.max("CODE".length, ...links.map((item) => String(item.code || "").length));
  const hitsWidth = Math.max("HITS".length, ...links.map((item) => String(item.hits ?? "").length));

  console.log(`${pad("CODE", codeWidth)}  ${padLeft("HITS", hitsWidth)}  URL`);
  for (const link of links) {
    console.log(`${pad(link.code, codeWidth)}  ${padLeft(link.hits, hitsWidth)}  ${link.url}`);
  }
}

function openInBrowser(targetUrl) {
  if (process.platform === "win32") {
    const child = spawn("cmd", ["/c", "start", "", targetUrl], {
      detached: true,
      stdio: "ignore",
      windowsHide: true,
    });
    child.unref();
    return;
  }

  const command = process.platform === "darwin" ? "open" : "xdg-open";
  const child = spawn(command, [targetUrl], {
    detached: true,
    stdio: "ignore",
  });
  child.unref();
}

async function openCode(code) {
  if (!code || code.includes("/")) {
    throw new Error("Invalid code.");
  }

  const response = await request(`/${encodeURIComponent(code)}`, {
    method: "GET",
    redirect: "manual",
  });

  if (response.status === 404) {
    throw new Error(`Unknown code: ${code}`);
  }

  if (response.status < 300 || response.status > 399) {
    const message = await readErrorMessage(response);
    throw new Error(`Expected redirect for code ${code}. Received ${response.status}: ${message}`);
  }

  const location = response.headers.get("location");
  if (!location) {
    throw new Error(`No redirect target returned for code ${code}.`);
  }

  openInBrowser(location);
  console.log(location);
}

async function main() {
  const [command, arg] = process.argv.slice(2);

  if (!command || command === "help" || command === "--help" || command === "-h") {
    console.log(usage());
    return;
  }

  if (command === "add") {
    await addLink(arg);
    return;
  }

  if (command === "ls") {
    await listLinks();
    return;
  }

  if (command === "open") {
    await openCode(arg);
    return;
  }

  throw new Error(`Unknown command: ${command}`);
}

main().catch((error) => {
  printErrorAndExit(error.message || String(error));
});
