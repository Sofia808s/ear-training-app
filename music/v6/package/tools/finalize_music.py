from pathlib import Path
import json,csv,zipfile,hashlib,shutil,collections
P=Path('/mnt/data'); O=P/'EarTrainingApp_V6_Music_Final'
def get(p):return json.loads(p.read_text())
def put(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2),encoding='utf-8')
rows=list(csv.DictReader(open(O/'docs/24_technical_audit.csv',encoding='utf-8-sig'))); rights={r['id']:r for r in csv.DictReader(open(O/'docs/35_rights.csv',encoding='utf-8-sig'))}; audits={r['id']:r for r in rows}; catalog=get(O/'catalog.json'); revisions={'UA01':'R7','UA02':'R7','UA03':'R11','UA04':'R13','UA05':'R13','UA10':'R8'}
for c in catalog:
 i=c['id']; t=get(O/'content'/i/'timeline.json'); c['description']=t.get('description',c.get('description',''));c['contentStatus']=t.get('quality',c['contentStatus']);c['timeline']=f'content/{i}/timeline.json';c['listeningTimeline']=f'excerpts/{i}/timeline.json';c['listeningMidi']=f'excerpts/{i}/performance.mid';c['listeningPreview']=f'excerpts/{i}/preview.wav';c['listeningDurationSeconds']=float(audits[i]['json_seconds']);c['technicalReady']=True;c['releaseReady']=False;c['rightsStatus']=rights[i]['status'];c['editorialRevision']=revisions.get(i,'R6 baseline');
 if i in ('UA04','UA05'):c['releaseNotBefore']='2027-01-01'
 if i=='UA10':c['composer']='Українська народна пісня; нова навчальна гармонізація R8';c['sourceUrl']=t.get('source','');c['sourceUrlRole']='provenance only; lower parts not used'
put(O/'catalog.json',catalog)
lm=get(O/'docs/lesson-map.json'); refs=0
for row in lm:
 for ref in row['references']:
  d=get(O/ref['timeline']); windows={w['id']:w for w in d.get('studyWindows',[])};ids={n['id'] for n in d['notes']};assert all(w in windows for w in ref['candidateWindows']);assert all(set(windows[w].get('noteIds',[]))<=ids and windows[w]['endBeat']<=d['durationBeat']+1e-6 for w in ref['candidateWindows']);refs+=1
assert len(lm)==60 and refs==66
for c in catalog:
 for key in ['timeline','cover','listeningTimeline','listeningMidi','listeningPreview']:assert (O/c[key]).is_file(),(c['id'],key)
# Preserve original pedagogical specs as reference only (not runtime state).
r=zipfile.ZipFile(P/'V6_MUSIC_REVIEW_R4 (8).zip'); dest=O/'docs'/'reference_specs_R4';dest.mkdir(exist_ok=True)
for n in ['studies.json','listening-focus.json','additional-R3.json','duration-review-R4.json']:(dest/n).write_bytes(r.read('V6_MUSIC_REVIEW_R4/docs/'+n))
put(O/'docs'/'FINAL_STATUS.json',{'scope':'V6 Explore / Music integration package, not full application source or public release','technicalAcceptance':'PASS','mainWorks':24,'technicalTriplesPassed':24,'fullTimelinesAndMidi':35,'covers':24,'lessonCount':60,'lessonReferences':66,'editorialRevisions':revisions,'humanListening':'user after integration','productionSamplesTested':False,'runtimeIntegrationTested':False,'rightsClearedForPublicRelease':False,'releaseNotBefore':{'UA04':'2027-01-01','UA05':'2027-01-01'},'technicalFixes':'docs/technical_fixes.csv','lessonSemanticAcceptance':'not asserted; V5 replacement gate retained','previewTailSeconds':.25})
(O/'README.md').write_text('''# EarTrainingApp V6 — Music | єдиний пакет інтеграції\n\nДата: 2026-12-10. Технічне приймання файлів: 24/24. Це фінальна збірка музичних даних для внутрішньої інтеграції, НЕ повний код застосунку або дозвіл на публічний реліз.\n\n- `content/`: 35 цифрових партитур і MIDI, включно з 11 додатковими навчальними творами.\n- `excerpts/`: 24 слухацькі фрагменти, кожний містить timeline.json, performance.mid, preview.wav.\n- `catalog.json`: актуальні шляхи до повної партитури, окремого фрагмента та обкладинки.\n- `design/art/`: 24 затверджені WebP без змін.\n- `docs/lesson-map.json`: 60 уроків, 66 посилань; перевірено існування вікон та нотних ID. Семантичне приймання не підмінено структурним.\n- `docs/24_technical_audit.csv`, `technical_fixes.csv`, `35_rights.csv`, `FINAL_STATUS.json`: результати й обмеження.\n\nMIDI перегенеровано з актуальних JSON (9600 PPQ); окремі MIDI-канали усувають колізії перекритих нот однакової висоти. Нотні висоти, моменти початку та тривалості не змінено, крім транспортного округлення до MIDI ticks. WAV — контрольний синтез, моно 22 050 Гц, PCM 16 bit, із 0.25 с тиші після номінальної тривалості. Не є фінальними семплами застосунку. Треки нот не порожні; метатрек темпу не вважається музичним треком.\n\nОстанні редакції: UA01 R7, UA02 R7, UA03 R11, UA04 R13, UA05 R13, UA10 R8. Для UA01/UA02 повна форма відокремлена від слухацького фрагмента. Решта — R6 baseline / excerpt completion.\n\n## Перед інтеграцією\nЗастосовувати `excerpts/` для основного слухання; `content/` для навчальних вікон. Відтворення має враховувати tempo map, ідентифікатори шарів і midiChannelMap. Не копіювати старий HTML-прототип як фінальну реалізацію. Збережено V5 releaseRule.\n\n## Межі приймання\nУсі 24 комплекти пройшли програмні тести; художнє прослуховування в реальних семплах користувач здійснює після інтеграції. Правові обмеження збережені: UA04/UA05 не раніше 2027-01-01; права конкретних редакцій, походження мелодичного варіанта UA10 та ліцензії семплів потребують окремого підтвердження. Всі releaseReady=false до дозволу на публікацію. Не поширювати непідтверджені матеріали публічно.\n''',encoding='utf-8')
# Reproducibility scripts: assembler references original revision archives, finalizer references R4 specs.
(O/'tools').mkdir(exist_ok=True);shutil.copy('/tmp/assemble_music.py',O/'tools/assemble_music.py');shutil.copy('/tmp/finalize_music.py',O/'tools/finalize_music.py')
# Checksums of final files
(O/'SHA256SUMS.txt').write_text(''.join(f'{hashlib.sha256(f.read_bytes()).hexdigest()}  {f.relative_to(O)}\n' for f in sorted(O.rglob('*')) if f.is_file() and f.name!='SHA256SUMS.txt'))
output=P/'EarTrainingApp_V6_Music_Final.zip'
with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as zz:
 for f in sorted(O.rglob('*')):
  if f.is_file():zz.write(f,f.relative_to(O))
with zipfile.ZipFile(output) as zz: assert zz.testzip() is None; print('ZIP files',len(zz.namelist()),'bytes',output.stat().st_size,'refs',refs,'24 passes',sum(r['result']=='PASS' for r in rows))
