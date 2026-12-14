#!/usr/bin/env node
/**
 * Builds music/v6/registry.json — the single metadata source of the V6 music registry —
 * and the lesson-binding table, from the imported, hash-checked V6 package.
 *
 *   node tools/music-v6/build-registry.mjs [--csv <path>]
 *
 * It reads only music/v6/package (the approved archive, byte-for-byte), the earlier R5
 * rights register (music/v6/legacy) and the V5 status register. It never changes notes.
 * Re-running it gives the same file.
 */
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {prepareTimeline} from '../../src/music/timeline.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const PACKAGE = path.join(ROOT, 'music/v6/package');
const OUT = path.join(ROOT, 'music/v6/registry.json');

const read = file => readFileSync(path.join(PACKAGE, file));
const json = file => JSON.parse(read(file).toString('utf8'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

// ------------------------------------------------------------------ CSV

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const source = text.replace(/^﻿/, '');
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && source[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.map(cells => Object.fromEntries(head.map((key, i) => [key, cells[i] ?? ''])));
}

const csvCell = value => {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

// ------------------------------------------------------------------ R5 register

function parseR5(markdown) {
  const entries = {};
  for (const block of markdown.split(/^## /m).slice(1)) {
    const [idLine, ...lines] = block.split('\n');
    const id = idLine.trim();
    const field = name => lines.find(l => l.startsWith(`- ${name}:`))?.slice(name.length + 3).trim() ?? '';
    entries[id] = {
      status: field('Статус'),
      license: field('Ліцензія'),
      digitalEditor: field('Автор цифрової редакції'),
      source: field('Джерело'),
      conditions: field('Умови')
    };
  }
  return entries;
}

const unquote = text => text.replace(/^"+|"+$/g, '').trim();

/** V6 wins where the two registers differ; R5 details that V6 does not repeat are kept. */
function mergeRights(id, v6, r5) {
  // "provenance pending" (UA10 R8) holds publication just like an explicit HOLD.
  const v6Hold = /^HOLD|pending/i.test(v6?.status || '');
  const r5Hold = r5?.status === 'hold';
  const notes = [];
  if (r5 && v6Hold !== r5Hold) {
    notes.push(v6Hold
      ? 'V6 повернув статус HOLD; R5 мав documented_conditions. Діє V6.'
      : 'R5 мав hold; V6 змінив редакцію або статус. Діє V6, публічний реліз однаково не дозволено.');
  }
  return {
    status: v6?.status || r5?.status || 'unknown',
    hold: v6Hold || (!v6 && r5Hold),
    latest: unquote(v6?.latest_rights || ''),
    evidenceUrl: v6?.evidence_url || '',
    editorialAction: v6?.editorial_action || '',
    sourceFile: v6?.source || '',
    sourceSha256: v6?.source_sha256 || '',
    r5: r5 || null,
    notes
  };
}

// ------------------------------------------------------------------ V5 context

/** V5 lesson ids whose example a V6 work could later replace; stable ids are never changed. */
const V5_ALIASES = {
  UA01: ['shchedryk'], UA02: ['dudaryk'], UA04: ['lysenko-elegy'], UA06: ['oi-khodyt-son'],
  UA07: ['nova-radist'], UA10: ['vyshnevyi-sad'], W01: ['fur-elise'], W02: ['ode-to-joy'],
  W04: ['bach-prelude'], W05: ['mozart-k265'], W06: ['pachelbel-canon'], W07: ['satie-gymnopedie-1'],
  W08: ['joplin-entertainer'], W10: ['grieg-morning'], W12: ['frere-jacques'], 'EXT-SCARBOROUGH': ['scarborough']
};

/** Pilot lessons keep their own data in src/pilots-v1 (B-block acceptance). */
const PILOT_SOURCES = {
  '1.1': 'pitch-direction (без твору, еталон 1.1)',
  '1.2': 'REPERTOIRE.shchedryk (pilots-v1 pulse)',
  '2.4': 'REPERTOIRE.furElise (pilots-v1 thirds)',
  '3.1': 'REPERTOIRE.twinkle (pilots-v1 tonic)',
  '4.4': 'REPERTOIRE.prelude (pilots-v1 inversions)',
  '5.6': 'REPERTOIRE.lullaby (pilots-v1 dictation)'
};

function v5Sources() {
  const result = {};
  const base = path.join(ROOT, 'src/lessons-v5');
  for (const course of readdirSync(base).filter(name => name.startsWith('course'))) {
    for (const file of readdirSync(path.join(base, course))) {
      const text = readFileSync(path.join(base, course, file), 'utf8');
      const keys = [...new Set([...text.matchAll(/fromRepertoire\('([A-Za-z0-9]+)'/g)].map(m => `REPERTOIRE.${m[1]}`))];
      if (/AUTHORED/.test(text)) keys.push('навчальна композиція (AUTHORED)');
      result[file.replace(/\.js$/, '')] = keys.length ? keys.join(' + ') : 'власні дані уроку';
    }
  }
  return result;
}

// ------------------------------------------------------------------ musical hints

const INTERVAL_WINDOWS = {
  fourth: [[5]], fifth: [[7]], tritone: [[6]], 'minor-seventh': [[10]], 'major-seventh': [[11]],
  'augmented-triad': [[4, 4]], 'diminished-triad': [[3, 3]], 'diminished-components': [[3, 3], [3], [6]]
};

/**
 * A technical hint only (never acceptance): does the window contain the named interval
 * between successive notes of one layer, or a chord stack of the named thirds?
 */
function intervalHint(prepared, window) {
  const patterns = INTERVAL_WINDOWS[window.id];
  if (!patterns) return '';
  const inside = prepared.events.filter(e => e.startBeat >= window.startBeat - 1e-6 && e.startBeat < window.endBeat - 1e-6);
  const found = [];
  for (const pattern of patterns) {
    if (pattern.length === 1) {
      const byLayer = new Map();
      for (const e of inside) byLayer.set(e.layer, [...(byLayer.get(e.layer) || []), e]);
      for (const list of byLayer.values()) {
        for (let i = 1; i < list.length; i++) {
          if (Math.abs(list[i].midi - list[i - 1].midi) === pattern[0]) found.push(`мелодично ${list[i - 1].midi}→${list[i].midi}`);
        }
      }
      const byStart = new Map();
      for (const e of inside) byStart.set(e.startBeat, [...(byStart.get(e.startBeat) || []), e.midi]);
      for (const chord of byStart.values()) {
        const pitches = [...new Set(chord)].sort((a, b) => a - b);
        for (let i = 0; i < pitches.length; i++) for (let j = i + 1; j < pitches.length; j++) {
          if (pitches[j] - pitches[i] === pattern[0]) found.push(`гармонічно ${pitches[i]}+${pitches[j]}`);
        }
      }
    } else {
      const sounding = beat => [...new Set(prepared.events.filter(e => e.startBeat <= beat + 1e-6 && e.endBeat > beat + 1e-6).map(e => e.midi % 12))];
      for (const beat of new Set(inside.map(e => e.startBeat))) {
        const classes = sounding(beat).sort((a, b) => a - b);
        for (const root of classes) {
          const want = [root, (root + pattern[0]) % 12, (root + pattern[0] + pattern[1]) % 12];
          if (want.every(pc => classes.includes(pc)) && classes.length === 3) found.push(`акорд на долі ${beat}`);
        }
      }
    }
  }
  return found.length ? `знайдено: ${[...new Set(found)].slice(0, 3).join('; ')}` : 'названий інтервал/акорд не знайдено автоматично';
}

// ------------------------------------------------------------------ build

function build() {
  const catalog = json('catalog.json');
  const art = json('design/art-manifest.json').covers;
  const finalStatus = json('docs/FINAL_STATUS.json');
  const focus = json('docs/reference_specs_R4/listening-focus.json');
  const lessonMap = json('docs/lesson-map.json');
  const rightsV6 = Object.fromEntries(parseCsv(read('docs/35_rights.csv').toString('utf8')).map(r => [r.id, r]));
  const r5 = parseR5(readFileSync(path.join(ROOT, 'music/v6/legacy/RIGHTS_AND_CREDITS_R5.md'), 'utf8'));
  const additional = Object.fromEntries(json('docs/reference_specs_R4/additional-R3.json').map(a => [a.id, a]));
  const libraryIds = catalog.map(c => c.id);
  // Melody origin, kept apart from the arranger (Package 02.A.2 §7): music/v6/work-origins.json.
  const origins = JSON.parse(readFileSync(path.join(ROOT, 'music/v6/work-origins.json'), 'utf8')).works;
  // The owner's release decision (13.12.2026): music/v6/release-decision.json.
  const decision = JSON.parse(readFileSync(path.join(ROOT, 'music/v6/release-decision.json'), 'utf8'));
  const contentIds = readdirSync(path.join(PACKAGE, 'content')).sort();
  const lessonsByWork = {};
  for (const entry of lessonMap) for (const ref of entry.references) (lessonsByWork[ref.id] ||= []).push(entry.lesson);

  const prepared = {};
  const works = contentIds.map(id => {
    const fullFile = `content/${id}/timeline.json`;
    const fullBytes = read(fullFile);
    const full = JSON.parse(fullBytes.toString('utf8'));
    const p = prepareTimeline(full, 'full');
    prepared[id] = p;
    const card = catalog.find(c => c.id === id) || null;
    let excerpt = null;
    if (card) {
      const excerptBytes = read(card.listeningTimeline);
      const e = prepareTimeline(JSON.parse(excerptBytes.toString('utf8')), 'excerpt');
      excerpt = {
        path: card.listeningTimeline, midi: card.listeningMidi, sha256: sha256(excerptBytes), notes: e.events.length,
        durationBeat: e.durationBeat, durationSeconds: round(e.duration), declaredSeconds: card.listeningDurationSeconds
      };
    }
    const cover = art.find(c => c.id === id) || null;
    const meaningfulLayers = p.layers.every(l => !/^Доріжка\s/.test(l.label));
    // The owner may lift a date in the release decision (notBefore: null), as for UA04/UA05 on 14.12.2026.
    const opened = decision.works[id];
    const releaseNotBefore = opened && 'notBefore' in opened ? opened.notBefore : finalStatus.releaseNotBefore?.[id] || null;
    const rights = openRights(mergeRights(id, rightsV6[id], r5[id]), decision.works[id], decision);
    const extra = additional[id];
    return {
      id,
      kind: card ? 'library' : 'training',
      title: card?.title || extra?.title || decision.works[id]?.title || full.title || id,
      composer: card?.composer || full.composer || decision.works[id]?.composer || '',
      region: card?.region || (id.startsWith('UA') ? 'UA' : 'WORLD'),
      skills: card?.skills || [],
      engine: card?.engine || null,
      description: card?.description || full.description || '',
      editorialRevision: card?.editorialRevision || (full.edition || '').split(' ')[0] || null,
      edition: full.edition || '',
      contentStatus: card?.contentStatus || full.quality || '',
      quality: full.quality || '',
      scoreVerified: Boolean(full.scoreVerified),
      technicalReady: Boolean(full.technicalReady ?? card?.technicalReady),
      sourceUrl: full.sourceUrl || card?.sourceUrl || '',
      // All 24 covers approved by the owner (09.12.2026; manifest statuses fixed 10.12.2026).
      cover: cover && {path: `design/${cover.path}`, width: cover.width, height: cover.height, sha256: cover.sha256, artStatus: cover.artStatus, ownerApproved: true, sceneQuality: cover.sceneQuality},
      full: {
        path: fullFile, midi: `content/${id}/performance.mid`, sha256: sha256(fullBytes), notes: p.events.length,
        durationBeat: p.durationBeat, durationSeconds: round(p.duration), polyphony: p.polyphony,
        layers: p.layers, windows: p.windows.map(w => ({id: w.id, label: w.label, status: w.status, startBeat: w.startBeat, endBeat: w.endBeat, start: round(w.start), end: round(w.end), notes: w.noteIds.length}))
      },
      excerpt,
      focus: focus[id] ? {headline: focus[id].headline, prompt: focus[id].prompt, button: focus[id].button, reflection: focus[id].reflection, previewWindow: focus[id].previewWindow, requiresReview: Boolean(focus[id].requiresReview)} : null,
      voiceControl: meaningfulLayers && p.layers.length > 1,
      pianoAdaptation: /хор|SATB|Сопрано|Скрипка|оркестр/i.test(`${p.layers.map(l => l.label).join(' ')} ${full.edition}`),
      rights,
      release: releaseOf(decision.works[id], rights, releaseNotBefore, decision),
      origin: origins[id] ? {melody: origins[id].melody, melodyNote: origins[id].melodyNote || '', arrangement: origins[id].arrangement || null, ...(origins[id].source ? {source: origins[id].source} : {})} : null,
      aliases: V5_ALIASES[id] || [],
      lessons: lessonsByWork[id] || []
    };
  });

  // ------------------------------------------------ lesson bindings
  const status = JSON.parse(readFileSync(path.join(ROOT, 'verification/v5/STATUS.json'), 'utf8')).lessons;
  const sources = v5Sources();
  const bindings = [];
  for (const entry of lessonMap) {
    const lesson = status.find(l => l.number === entry.lesson);
    entry.references.forEach((ref, index) => {
      const work = works.find(w => w.id === ref.id);
      const p = prepared[ref.id];
      const checks = [];
      const windowRows = ref.candidateWindows.map(windowId => {
        const w = p?.windows.find(x => x.id === windowId);
        if (!w) return {id: windowId, ok: false, text: `${windowId}: вікна немає`};
        const missing = w.noteIds.filter(n => !p.byId.has(n));
        const outside = w.noteIds.filter(n => {
          const e = p.byId.get(n);
          return e && (e.endBeat <= w.startBeat + 1e-6 || e.startBeat >= w.endBeat - 1e-6);
        });
        const seconds = w.end - w.start;
        return {
          id: windowId,
          ok: missing.length === 0 && outside.length === 0,
          seconds: round(seconds),
          status: w.status,
          text: `${windowId}: ${w.startBeat}–${w.endBeat} долі, ${round(seconds)} с, ${w.noteIds.length} нот${missing.length ? `, невідомі id ${missing.length}` : ''}${outside.length ? `, поза межами ${outside.length}` : ''}`,
          hint: intervalHint(p, w)
        };
      });
      const technicalOk = Boolean(work) && windowRows.every(w => w.ok);
      if (!work) checks.push('canonical ID не знайдено');
      const longWindows = windowRows.filter(w => w.ok && w.seconds > 75).map(w => w.id);
      const hints = windowRows.filter(w => w.hint).map(w => `${w.id} ${w.hint}`);
      const current = PILOT_SOURCES[entry.lesson] || sources[lesson?.id] || 'не визначено';
      bindings.push({
        lesson: entry.lesson,
        lessonId: lesson?.id || '',
        lessonTitle: lesson?.title || '',
        lessonStatus: lesson?.status || '',
        reference: index + 1,
        workId: ref.id,
        workTitle: work?.title || '',
        workKind: work?.kind || '',
        canonicalId: work ? 'ok' : 'missing',
        windows: windowRows.map(w => w.text).join(' | '),
        windowStatus: [...new Set(windowRows.map(w => w.status).filter(Boolean))].join(' '),
        noteIds: windowRows.every(w => w.ok) ? 'ok' : 'error',
        timeBounds: windowRows.every(w => w.ok) ? 'ok' : 'error',
        longWindows: longWindows.join(' '),
        musicalHint: hints.join(' | '),
        semanticVerified: ref.semanticVerified === true,
        rights: work?.rights.status || '',
        publicRelease: 'blocked',
        currentV5Source: current,
        decision: technicalOk ? 'keep-v5-example' : 'blocked-technical',
        bindingStatus: technicalOk ? 'candidate-technical-pass' : 'candidate-technical-fail',
        note: technicalOk
          ? 'Технічно валідний кандидат V6. Педагогічна відповідність і рівень не підтверджені (semanticVerified=false): чинний приклад V5 збережено, логіку уроку не змінено.'
          : checks.join('; ')
      });
    });
  }

  const registry = {
    schema: 'eartraining.music.registry.v1',
    generatedFrom: {
      package: 'EarTrainingApp_V6_Music_Final.zip',
      packageSha256: 'b3f29d2f5c7541e83476fd3e294294b1fbb61c956b01731422315e42d892028e',
      catalogSha256: sha256(read('catalog.json')),
      r5RightsSha256: sha256(readFileSync(path.join(ROOT, 'music/v6/legacy/RIGHTS_AND_CREDITS_R5.md')))
    },
    editorialRevisions: finalStatus.editorialRevisions,
    releasePolicy: {
      decision: {date: decision.date, decidedBy: decision.decidedBy, closed: decision.closed},
      releaseNotBefore: finalStatus.releaseNotBefore,
      rule: 'A work reaches the public build only with releaseReady=true set by a person after rights, score and listening acceptance, and after its notBefore date.'
    },
    libraryOrder: libraryIds,
    works,
    bindings
  };
  return registry;
}

/** An opened work: HOLD lifted by the owner's decision, the public licence and credit attached. */
function openRights(rights, opened, decision) {
  if (!opened) return rights;
  return {...rights, hold: false, heldBefore: rights.hold, public: {license: opened.license, credit: opened.credit}, decision: decision.date};
}

function releaseOf(opened, rights, notBefore, decision) {
  if (!opened) {
    return {
      releaseReady: false,
      rightsClearedForPublicRelease: false,
      notBefore,
      blockers: [
        decision.closed ? 'закрито рішенням авторки' : 'releaseReady=false у пакеті V6',
        'rightsClearedForPublicRelease=false',
        ...(rights.hold ? ['правовий статус HOLD'] : []),
        ...(notBefore ? [`не раніше ${notBefore}`] : [])
      ]
    };
  }
  return {
    releaseReady: true,
    rightsClearedForPublicRelease: true,
    notBefore,
    decidedBy: decision.decidedBy,
    decidedOn: decision.date,
    blockers: notBefore ? [`не раніше ${notBefore}`] : []
  };
}

function round(value) {
  return Math.round(value * 1000) / 1000;
}

function bindingsCsv(bindings) {
  const columns = ['lesson', 'lessonId', 'lessonTitle', 'lessonStatus', 'reference', 'workId', 'workTitle', 'workKind', 'canonicalId',
    'windows', 'windowStatus', 'noteIds', 'timeBounds', 'longWindows', 'musicalHint', 'semanticVerified', 'rights', 'publicRelease',
    'currentV5Source', 'decision', 'bindingStatus', 'note'];
  return [columns.join(','), ...bindings.map(b => columns.map(c => csvCell(b[c])).join(','))].join('\n') + '\n';
}

const registry = build();
writeFileSync(OUT, JSON.stringify(registry, null, 1) + '\n');
const csvArg = process.argv.indexOf('--csv');
if (csvArg > 0) writeFileSync(path.resolve(process.argv[csvArg + 1]), bindingsCsv(registry.bindings));
console.log(`registry: ${registry.works.length} works (${registry.works.filter(w => w.kind === 'library').length} library), ${registry.bindings.length} bindings`);
if (!existsSync(OUT)) process.exit(1);
