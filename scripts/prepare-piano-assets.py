"""One-off reproducible asset preparation. Requires ffmpeg and numpy, NOT app dependencies.
Run with the isolated tooling described in docs/stage041-audio.json.
Pinned source revisions; downloaded originals stay in a temporary directory.
"""
import argparse, concurrent.futures, hashlib, json, math, os, pathlib, re, subprocess, time, urllib.parse, urllib.request, wave
import numpy as np
p=argparse.ArgumentParser();p.add_argument('--ffmpeg',required=True);p.add_argument('--work',default='/tmp/ear-stage041');p.add_argument('--out',default='public/audio/pianos');a=p.parse_args();work=pathlib.Path(a.work);work.mkdir(parents=True,exist_ok=True);out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True)
SAL='3382bf9496bba2486f5ab0de55a264d1dfc38404';VCS='c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e'
def get(url,path):
 if path.exists() and path.stat().st_size>0:return
 for attempt in range(4):
  try:
   with urllib.request.urlopen(url,timeout=90) as r: path.write_bytes(r.read())
   return
  except Exception:
   if attempt==3:raise
   time.sleep(attempt+1)
def raw(repo,rev,path):return 'https://raw.githubusercontent.com/'+repo+'/'+rev+'/'+urllib.parse.quote(path)
def run(*args):subprocess.run([a.ffmpeg,'-hide_banner','-loglevel','error','-y',*map(str,args)],check=True)
# Pinned mapping metadata, fetched independently of the large original audio files.
MAP_REV='dfcf4a4918771eee884b96ad4493de82ef84daf6'
for repo,rev,path,name in [('sfzinstruments/SalamanderGrandPiano',SAL,'Data/region.txt','sal-region.txt'),('sfzinstruments/SalamanderGrandPiano',SAL,'Data/tune_ret.txt','sal-tune.txt'),('sgossner/VCSL',MAP_REV,'Chordophones/Zithers/Grand Piano, Steinway B.sfz','vcsl-map.txt')]:get(raw(repo,rev,path),work/name)
# Take mappings from the instrument author, never infer scientific octaves from a UI convention.
sal_regions=(work/'sal-region.txt').read_text();tunes={int(i):int(c) for i,c in re.findall(r'\$TUNE(\d+)\s+(-?\d+)',(work/'sal-tune.txt').read_text())}
items=[]
for line in sal_regions.splitlines():
 if 'pitch_keycenter=' not in line:continue
 root=int(re.search(r'pitch_keycenter=(\d+)',line)[1]);idx=int(re.search(r'region_label=(\d+)',line)[1]);name=re.search(r'sample=(.*?)\$VEL',line)[1]
 for layer in [4,8,12]:items.append(dict(bank='salamander',root=root,layer=layer,volumeDb=0,tuneCents=tunes[idx],path=f'Samples/{name}v{layer}.flac',repo='sfzinstruments/SalamanderGrandPiano',revision=SAL))
for region in (work/'vcsl-map.txt').read_text().split('<region>')[1:]:
 s=re.search(r'^sample=(.+NoSus/.+\.wav)',region,re.M)
 if not s:continue
 sample=s[1];root=int(re.search(r'pitch_keycenter=(\d+)',region)[1]);layer=int(re.search(r'_vl(\d+)_',sample)[1]);volume=float(re.search(r'^volume=([-\d.]+)',region,re.M)[1]);items.append(dict(bank='vcsl',root=root,layer=layer,volumeDb=volume,tuneCents=0,path='Chordophones/Zithers/'+sample,repo='sgossner/VCSL',revision=VCS))
def prepare(item):
 bank=out/item['bank'];bank.mkdir(exist_ok=True);key=f"{item['bank']}-{item['root']}-{item['layer']}";source=work/(key+pathlib.Path(item['path']).suffix);url=raw(item['repo'],item['revision'],item['path']);get(url,source)
 pcm=work/(key+'-pcm.wav');run('-i',source,'-ar','44100','-ac','2','-c:a','pcm_s16le',pcm)
 with wave.open(str(pcm),'rb') as f:data=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').reshape(-1,2).astype(np.float64)/32768
 rate=44100;energy=np.max(np.abs(data),axis=1);threshold=max(float(energy.max())*.001,1/32768);onset=np.flatnonzero(energy>threshold);trim=max(0,min(int(onset[0]) if len(onset) else 0,int(rate*.15))-int(rate*.002));data=data[trim:].copy();fade=min(len(data),int(rate*.02));data[-fade:]*=np.linspace(1,0,fade)[:,None]
 trimmed=work/(key+'-trim.wav')
 with wave.open(str(trimmed),'wb') as f:f.setparams((2,2,rate,0,'NONE','not compressed'));f.writeframes((np.clip(data,-1,1-1/32768)*32768).astype('<i2').tobytes())
 encoded=work/(key+'.m4a');run('-i',trimmed,'-c:a','aac','-b:a','192k','-movflags','+faststart',encoded)
 # Inspect decoded compressed output, not merely the original, for peak and calibration.
 decoded=work/(key+'-decoded.wav');run('-i',encoded,'-c:a','pcm_f32le','-f','f32le',work/(key+'.raw'))
 decoded_data=np.fromfile(work/(key+'.raw'),dtype='<f4').reshape(-1,2);peak=float(np.max(np.abs(decoded_data)));rms=float(np.sqrt(np.mean(decoded_data[:int(rate*.8)]**2)))
 # AAC can overshoot. Store only assets with safe decoded amplitudes; gain is common per bank later.
 sha=hashlib.sha256(encoded.read_bytes()).hexdigest();filename=f"{item['root']}-{item['layer']}-{sha[:12]}.m4a";(bank/filename).write_bytes(encoded.read_bytes())
 result={**item,'url':f"/audio/pianos/{item['bank']}/{filename}",'sourceURL':url,'sourceSHA256':hashlib.sha256(source.read_bytes()).hexdigest(),'sha256':sha,'bytes':encoded.stat().st_size,'duration':len(decoded_data)/rate,'trimStartSeconds':trim/rate,'decodedPeak':peak,'referenceRMS':rms,'channels':2,'sampleRate':rate}
 return result
samples=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
 for i,result in enumerate(pool.map(prepare,items)):
  samples.append(result)
  if i%15==0:print('Prepared',i+1,'/',len(items),flush=True)
banks={}
for bank,label,author,license,repo,rev,layers in [('salamander','Salamander Grand Piano V3 — Yamaha C5','Alexander Holm; retuning Markus Fiedler; SFZ remap kinwie','CC-BY-3.0','sfzinstruments/SalamanderGrandPiano',SAL,[4,8,12]),('vcsl','VCSL — Steinway B, close / pedal up','Versilian Studios / VCSL contributors; original JHPiano file identifiers retained','CC0-1.0','sgossner/VCSL',VCS,[2,3,4])]:
 rows=[s for s in samples if s['bank']==bank];maximum=max(s['decodedPeak']*10**(s['volumeDb']/20) for s in rows);banks[bank]={'id':bank,'label':label,'author':author,'license':license,'source':f'https://github.com/{repo}/tree/{rev}','revision':rev,'layers':layers,'minMidi':21,'maxMidi':108,'gain':1.8/maximum,'maxAmplitude':1.8,'bytes':sum(s['bytes'] for s in rows),'samples':rows};get(raw(repo,rev,'LICENSE'),out/bank/'LICENSE.txt')
manifest={'version':1,'format':'AAC-LC / M4A, stereo, 44.1 kHz, nominal 192 kbit/s','changes':'Three velocity layers selected. Original relative gains retained; leading silence trimmed with 2ms safety, complete original recorded tails preserved, with only a 20ms final safety fade. AAC encoding. Per-bank peak bound and source hashes retained. No pedal/resonance/release-trigger samples in this compact subset.','mappingRevision':{'salamander':SAL,'vcsl':MAP_REV},'banks':banks}
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');print({b:{'samples':len(v['samples']),'MiB':round(v['bytes']/1048576,2),'gain':v['gain']} for b,v in banks.items()},flush=True)
