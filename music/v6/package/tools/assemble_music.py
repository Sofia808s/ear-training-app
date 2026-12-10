import json,zipfile,csv,math,collections,hashlib,shutil,wave,os
from pathlib import Path
import numpy as np
import mido
P=Path('/mnt/data'); O=P/'EarTrainingApp_V6_Music_Final'; O.mkdir(exist_ok=True)
def z(name): return zipfile.ZipFile(P/(name+'.zip'))
def read(zf,n):return json.loads(zf.read(n))
def put(p,d): p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8')
b=z('R6_editorial_baseline'); e=z('R6_excerpt_completion'); r=z('V6_MUSIC_REVIEW_R4 (8)')
full={n.split('/')[1]:read(b,n) for n in b.namelist() if n.endswith('/timeline.json')}; ex={n.split('/')[1]:read(e,n) for n in e.namelist() if n.endswith('/excerpt.json')}
updates={'UA01':('R7_Shchedryk','UA01_R7_full.json','UA01_R7_excerpt.json'),'UA02':('R7_Dudaryk','timeline.json','excerpt.json'),'UA03':('R11_UA03','timeline.json',None),'UA04':('R13_Elegia','timeline.json',None),'UA05':('R13_Barcarola','timeline.json',None),'UA10':('R8_UA10','timeline.json',None)}
for i,(a,f,g) in updates.items():
 zz=z(a); full[i]=read(zz,f);ex[i]=read(zz,g or f)
 for n in zz.namelist():
  if n.endswith(('.md','.csv')) and n not in ('35_rights_updated.csv','LISTENING_CHECKLIST.md'):
   p=O/'docs'/'editorial'/i/Path(n).name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(zz.read(n))
# keep approved assets and catalog only, not obsolete prototype or old audio
for n in r.namelist():
 rel=n.split('/',1)[1];
 if rel=='catalog.json' or rel.startswith('design/art/') or rel in ['design/art-manifest.json','design/ART_CONTRACT.md'] or (rel.startswith('docs/') and rel.endswith('.md')):
  p=O/rel;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(r.read(n))
# copy latest rights, map
(O/'docs').mkdir(exist_ok=True);(O/'docs'/'35_rights.csv').write_bytes(z('R8_UA10').read('35_rights_updated.csv'))
lm=read(b,'lesson-map.json'); issues=[]
for row in lm:
 for ref in row['references']:
  i=ref['id']; d=full[i]; available={w['id'] for w in d.get('studyWindows',[])}
  for w in ref['candidateWindows']:
   if w not in available:
    old=read(b,f'content/{i}/timeline.json'); ow=next((x for x in old.get('studyWindows',[]) if x['id']==w),None)
    if ow and ow['endBeat']<=d['durationBeat']:
     nw=dict(ow);nw['noteIds']=[n['id'] for n in d['notes'] if n['startBeat']<ow['endBeat'] and n['startBeat']+n['durationBeat']>ow['startBeat']];nw['status']='rebound_structural_only';d.setdefault('studyWindows',[]).append(nw);available.add(w);issues.append([row['lesson'],i,w,'rebound by original beat bounds; semantic review pending'])
    else: issues.append([row['lesson'],i,w,'unresolved'])
  ref['timeline']=f'content/{i}/timeline.json'
put(O/'docs'/'lesson-map.json',lm)
# standardize transport at 9600 PPQ to preserve source fractions; assign separate channel on overlapping same-pitch within layer
PPQ=9600; SR=22050
rows=[]; fixes=[]
def build(i,d,p,kind):
 p.mkdir(parents=True,exist_ok=True);d=json.loads(json.dumps(d)); notes=d['notes']; assert notes
 dur=float(d['durationBeat']); layers=[str(l['id']) for l in d['layers']]; used=set(str(n['layer']) for n in notes);assert used<=set(layers)
 assert len({n['id'] for n in notes})==len(notes)
 for n in notes:
  assert 0<=n['pitch']<=127 and 1<=n['velocity']<=127 and n['startBeat']>=0 and n['durationBeat']>0
  if n['startBeat']+n['durationBeat']>dur+1e-7: dur=n['startBeat']+n['durationBeat'];fixes.append([i,kind,'extended transport to preserve note tail'])
 d['durationBeat']=dur;d['technicalReady']=True;d['releaseReady']=False
 ts=sorted(d['tempo'],key=lambda x:x['beat']);assert ts[0]['beat']==0 and all(t['bpm']>0 for t in ts)
 def sec(b):return sum(max(0,min(b,ts[j+1]['beat'] if j+1<len(ts) else b)-t['beat'])*60/t['bpm'] for j,t in enumerate(ts))
 end=sec(dur); mid=mido.MidiFile(type=1,ticks_per_beat=PPQ);mt=mido.MidiTrack();mid.tracks.append(mt);prev=0
 for t in ts:
  if t['beat']>dur:continue
  tick=round(t['beat']*PPQ);mt.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(t['bpm']),time=tick-prev));prev=tick
 mt.append(mido.MetaMessage('end_of_track',time=round(dur*PPQ)-prev))
 # use distinct base channels, allocate spare for overlaps, avoiding percussion channel
 pool=[x for x in range(16) if x!=9]; base={l:pool.pop(0) for l in layers if l in used};expected=[];over=0;extra={};
 for l in layers:
  ns=sorted([n for n in notes if str(n['layer'])==l],key=lambda n:(n['startBeat'],n['pitch']));
  if not ns: continue
  ev=[];busy={};channels=[base[l]]
  for n in ns:
   st=round(n['startBeat']*PPQ);en=max(st+1,round((n['startBeat']+n['durationBeat'])*PPQ));pitch=n['pitch'];ch=next((c for c in channels if busy.get((c,pitch),-1)<=st),None)
   if ch is None:
    assert pool, (i,l,'no spare channel');ch=pool.pop(0);channels.append(ch);over+=1
   busy[ch,pitch]=en;v=n['velocity'];ev.extend([(st,1,ch,pitch,v),(en,0,ch,pitch,0)]);expected.append((ch,pitch,st,en,v))
  extra[l]=channels;tr=mido.MidiTrack();mid.tracks.append(tr);tr.append(mido.MetaMessage('track_name',name=l,time=0));prev=0
  for tick,on,ch,pitch,v in sorted(ev):
   tr.append(mido.Message('note_on' if on else 'note_off',channel=ch,note=pitch,velocity=v,time=tick-prev));prev=tick
  tr.append(mido.MetaMessage('end_of_track',time=max(0,round(dur*PPQ)-prev)))
 if over:fixes.append([i,kind,f'{over} overlapping same-pitch events routed to spare MIDI channels; JSON unchanged'])
 if set(layers)-used:fixes.append([i,kind,'empty declared layers omitted from MIDI (no musical events)'])
 d['midiChannelMap']=extra;put(p/'timeline.json',d);mid.save(p/'performance.mid');actual=[];re=mido.MidiFile(p/'performance.mid')
 for tr in re.tracks:
  tick=0;active={}
  for m in tr:
   tick+=m.time
   if m.type=='note_on' and m.velocity:
    key=(m.channel,m.note);assert key not in active;active[key]=(tick,m.velocity)
   elif m.type in ('note_off','note_on'):
    key=(m.channel,m.note);assert key in active;st,v=active.pop(key);actual.append((*key,st,tick,v))
  assert not active
 assert sorted(actual)==sorted(expected)
 assert abs(re.length-end)<.005,(i,re.length,end)
 if kind=='excerpt':
  # synthetic preview, exact tempo integration and short explicit tail; no original sample assets used
  arr=np.zeros(round((end+.25)*SR),dtype=np.float32)
  for n in notes:
   st=round(sec(n['startBeat'])*SR);en=round(sec(n['startBeat']+n['durationBeat'])*SR);length=max(1,en-st);t=np.arange(length)/SR;f=440*2**((n['pitch']-69)/12); env=np.minimum(1,t/.012)*np.minimum(1,np.arange(length)[::-1]/max(1,min(length//2,int(.035*SR)))); sig=(np.sin(2*np.pi*f*t)+.22*np.sin(4*np.pi*f*t)+.08*np.sin(6*np.pi*f*t))*env*n['velocity']/127
   arr[st:st+length]+=sig.astype(np.float32)
  peak=float(np.max(np.abs(arr)));assert peak>0;arr*=.85/peak; pcm=np.int16(np.clip(arr,-1,1)*32767)
  with wave.open(str(p/'preview.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(pcm.tobytes())
  with wave.open(str(p/'preview.wav'),'rb') as w:
   v=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2');assert len(v)==len(arr) and max(abs(v.astype(int)))<32767 and not np.any(v[-int(.2*SR):]);assert abs(w.getnframes()/SR-end-.25)<.001
  rows.append([i,len(notes),len(used),round(end,4),round(re.length,4),round(len(arr)/SR,4),over,'PASS'])
for i,d in sorted(full.items()):build(i,d,O/'content'/i,'full')
for i,d in sorted(ex.items()):build(i,d,O/'excerpts'/i,'excerpt')
assert len(full)==35 and len(ex)==24
for name,header,data in [('24_technical_audit.csv',['id','notes','nonempty_layers','json_seconds','midi_seconds','wav_seconds','overlap_channel_allocations','result'],rows),('technical_fixes.csv',['id','scope','action'],fixes),('lesson_window_changes.csv',['lesson','work','window','action'],issues)]:
 with open(O/'docs'/name,'w',encoding='utf-8-sig',newline='') as f:w=csv.writer(f);w.writerow(header);w.writerows(data)
print('24 audit',rows,'fixes',fixes,'lesson issues',issues)
