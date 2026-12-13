/**
 * Serves and builds V6 music under /music/v6/ through the release gate (Package 01 §10).
 *
 * The music package lives in music/v6/package, outside public/, so Vite never copies it by
 * itself. This plugin is the only way music files reach a browser:
 *  - dev server: channel 'preview' (internal development), files served from the package;
 *  - `vite build --mode preview` (npm run build:preview): channel 'preview', files emitted;
 *  - `vite build` (npm run build): channel 'public', only works that pass the public gate.
 *    Today no work passes, so the public dist gets an index with no works and no music files.
 *
 * Never served in any channel: MIDI, control WAVs, docs, editorial archives, reference_only,
 * the R5 register. The service worker never precaches /music/ (public/app-sw.js).
 */
import {readFileSync, existsSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {registryForChannel, servedFiles} from '../src/music/release-gate.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const PACKAGE = path.join(ROOT, 'music/v6/package');
const REGISTRY = path.join(ROOT, 'music/v6/registry.json');
export const MUSIC_BASE = '/music/v6/';
const EXPLORATIONS = path.join(ROOT, 'src/music/explorations');
const VIRTUAL = 'virtual:music-explorations';
const RESOLVED = '\0' + VIRTUAL;

const TYPES = {'.json': 'application/json; charset=utf-8', '.webp': 'image/webp'};

function channelIndex(channel) {
  const registry = JSON.parse(readFileSync(REGISTRY, 'utf8'));
  const index = registryForChannel(registry, {channel});
  return {index, files: new Set(servedFiles(index))};
}

/**
 * The exploration configs (and their derived study timelines) a channel may carry: every one in
 * the preview channel, only those of works the release gate opened in the public build. A closed
 * work's config never becomes a chunk of the public bundle.
 */
export function explorationModule(channel) {
  const {index} = channelIndex(channel);
  const open = new Set(index.works.map(w => w.id));
  const configs = readdirSync(EXPLORATIONS).filter(f => /\.json$/.test(f) && open.has(f.replace(/\.json$/, ''))).sort();
  const derived = [];
  for (const file of configs) {
    const config = JSON.parse(readFileSync(path.join(EXPLORATIONS, file), 'utf8'));
    const name = config.derivedTimeline?.file;
    if (name && open.has(config.derivedTimeline.sourceWorkId)) derived.push(name);
  }
  const entry = (key, file) => `  ${JSON.stringify(key)}: () => import(${JSON.stringify(path.join(EXPLORATIONS, file))}).then(m => m.default)`;
  return [
    `export const LOADERS = {\n${configs.map(f => entry(`./${f}`, f)).join(',\n')}\n};`,
    `export const DERIVED = {\n${derived.map(f => entry(`./derived/${f}`, `derived/${f}`)).join(',\n')}\n};`
  ].join('\n');
}

export function musicChannelPlugin() {
  let channel = 'public';
  return {
    name: 'ear-training-music-v6',
    config(_, {command, mode}) {
      channel = command === 'serve' || mode === 'preview' ? 'preview' : 'public';
      return {define: {__MUSIC_CHANNEL__: JSON.stringify(channel)}};
    },
    resolveId(id) {
      return id === VIRTUAL ? RESOLVED : null;
    },
    load(id) {
      return id === RESOLVED ? explorationModule(channel) : null;
    },
    configureServer(server) {
      server.middlewares.use(MUSIC_BASE, (request, response, next) => {
        const name = decodeURIComponent((request.url || '').split('?')[0]).replace(/^\/+/, '');
        const {index, files} = channelIndex(channel);
        if (name === 'index.json') {
          response.setHeader('Content-Type', TYPES['.json']);
          response.setHeader('Cache-Control', 'no-store');
          response.end(JSON.stringify(index));
          return;
        }
        const file = path.join(PACKAGE, name);
        if (!files.has(name) || !file.startsWith(PACKAGE) || !existsSync(file)) {
          response.statusCode = 404;
          response.end('Not found');
          return;
        }
        response.setHeader('Content-Type', TYPES[path.extname(name)] || 'application/octet-stream');
        response.end(readFileSync(file));
        return undefined;
      });
    },
    generateBundle() {
      const {index, files} = channelIndex(channel);
      this.emitFile({type: 'asset', fileName: `music/v6/index.json`, source: JSON.stringify(index)});
      for (const name of files) {
        this.emitFile({type: 'asset', fileName: `music/v6/${name}`, source: readFileSync(path.join(PACKAGE, name))});
      }
    }
  };
}
