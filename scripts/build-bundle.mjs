#!/usr/bin/env node

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = process.cwd();
const SHOULD_PUSH = process.argv.includes("--push");

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? ROOT,
    stdio: options.capture ? ["ignore", "pipe", "pipe"] : "inherit",
    encoding: "utf8",
    shell: options.shell ?? false,
  });

  if (result.error) {
    throw result.error;
  }

  if (!options.allowFail && result.status !== 0) {
    const pretty = [command, ...args].join(" ");
    throw new Error(`Command failed (${result.status}): ${pretty}`);
  }

  return result;
}

function runShell(command, cwd) {
  const shell = process.platform === "win32" ? "powershell" : true;
  const args = process.platform === "win32" ? ["-NoProfile", "-Command", command] : [command];
  return run(shell, args, { cwd });
}

function hasStagedChanges(cwd) {
  const result = run("git", ["diff", "--cached", "--quiet"], { cwd, allowFail: true });
  if (result.status === 0) {
    return false;
  }
  if (result.status === 1) {
    return true;
  }
  throw new Error("Unable to determine staged diff state.");
}

function ensureFrontendBuild() {
  const frontendDir = join(ROOT, "frontend");

  try {
    runShell("npm install", frontendDir);
    runShell("npx ng build", frontendDir);
  } catch (error) {
    // Some local setups have broken npm/npx shims; fallback keeps the build script usable.
    console.warn("npm/npx build path failed; attempting pnpm fallback.");
    runShell("pnpm install", frontendDir);
    runShell("pnpm run build", frontendDir);
  }

  const expected = join(frontendDir, "dist", "snip-frontend", "browser", "index.html");
  if (!existsSync(expected)) {
    throw new Error("Frontend build output missing: frontend/dist/snip-frontend/browser/index.html");
  }
}

function assembleBundle() {
  const bundleDir = join(ROOT, "bundle");
  const backendServer = join(ROOT, "backend", "server.js");
  const cliScript = join(ROOT, "cli", "cli.js");
  const frontendOutput = join(ROOT, "frontend", "dist", "snip-frontend", "browser");
  const bundlePublic = join(bundleDir, "public");

  cpSync(backendServer, join(bundleDir, "server.js"));
  cpSync(cliScript, join(bundleDir, "cli.js"));

  rmSync(bundlePublic, { recursive: true, force: true });
  mkdirSync(bundlePublic, { recursive: true });
  cpSync(frontendOutput, bundlePublic, { recursive: true });

  writeFileSync(join(bundleDir, ".env"), "PUBLIC_DIR=./public\n");

  const pkg = {
    name: "snip-bundle",
    private: true,
    scripts: {
      start: "bun server.js",
    },
  };
  writeFileSync(join(bundleDir, "package.json"), `${JSON.stringify(pkg, null, 2)}\n`);

  const dockerfile = [
    "FROM oven/bun:1-alpine",
    "WORKDIR /app",
    "COPY . .",
    "ENV PORT=3000",
    "EXPOSE 3000",
    "CMD [\"bun\", \"server.js\"]",
    "",
  ].join("\n");
  writeFileSync(join(bundleDir, "Dockerfile"), dockerfile);

  const dockerignore = [
    ".git",
    "node_modules",
    "npm-debug.log",
    "pnpm-lock.yaml",
    "yarn.lock",
    "",
  ].join("\n");
  writeFileSync(join(bundleDir, ".dockerignore"), dockerignore);

  const railway = {
    "$schema": "https://railway.app/railway.schema.json",
    build: {
      builder: "DOCKERFILE",
      dockerfilePath: "Dockerfile",
    },
    deploy: {
      restartPolicyType: "ON_FAILURE",
      restartPolicyMaxRetries: 10,
    },
  };
  writeFileSync(join(bundleDir, "railway.json"), `${JSON.stringify(railway, null, 2)}\n`);
}

function commitBundleIfNeeded() {
  const bundleDir = join(ROOT, "bundle");
  run("git", ["add", "-A"], { cwd: bundleDir });

  if (!hasStagedChanges(bundleDir)) {
    console.log("bundle/: nothing to commit");
    return false;
  }

  run("git", ["commit", "-m", "Regenerate bundle output"], { cwd: bundleDir });
  console.log("bundle/: committed generated output");
  return true;
}

function commitSuperprojectIfNeeded() {
  run("git", ["add", "backend", "frontend", "cli", "bundle"], { cwd: ROOT });

  if (!hasStagedChanges(ROOT)) {
    console.log("superproject: nothing to commit");
    return false;
  }

  run("git", ["commit", "-m", "Bump submodule pointers"], { cwd: ROOT });
  console.log("superproject: committed submodule pointer bump");
  return true;
}

function pushIfRequested() {
  if (!SHOULD_PUSH) {
    return;
  }

  run("git", ["push", "origin", "HEAD:bundle"], { cwd: join(ROOT, "bundle") });
  run("git", ["push", "origin", "main"], { cwd: ROOT });
}

function main() {
  run("git", ["submodule", "update", "--init", "--remote", "backend", "frontend", "cli"], { cwd: ROOT });
  ensureFrontendBuild();
  assembleBundle();
  commitBundleIfNeeded();
  commitSuperprojectIfNeeded();
  pushIfRequested();
}

try {
  main();
} catch (error) {
  console.error(error.message || String(error));
  process.exit(1);
}
