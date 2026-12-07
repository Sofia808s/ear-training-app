import {fileURLToPath} from 'node:url';
import {execSync} from 'node:child_process';
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Build identity for acceptance (V4 A01): the commit the bundle was built from,
 * whether the working tree had uncommitted changes, and the build time.
 * It is never shown in the public UI: see src/core/build-info.js.
 */
function buildIdentity() {
  const run = command => {
    try { return execSync(command, {stdio: ['ignore', 'pipe', 'ignore']}).toString().trim(); }
    catch { return ''; }
  };
  const head = run('git rev-parse --short HEAD') || 'unknown';
  const dirty = run('git status --porcelain --untracked-files=no') !== '';
  return {head, dirty, builtAt: new Date().toISOString()};
}

export default defineConfig({
  plugins: [react()],
  define: {__BUILD_INFO__: JSON.stringify(buildIdentity())},
  build: {rolldownOptions: {output:{codeSplitting:{groups:[{name:'vendor',test:/node_modules/}]}},input: {main:fileURLToPath(new URL('./index.html',import.meta.url)),audioLab:fileURLToPath(new URL('./audio-lab/index.html',import.meta.url))}}}
});
