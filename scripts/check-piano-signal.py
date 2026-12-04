"""Offline PCM measurements, NOT a subjective listening test. Requires numpy/ffmpeg."""
import argparse,json,math,pathlib,subprocess,hashlib
import numpy as np
p=argparse.ArgumentParser();p.add_argument('--work',default='/tmp/ear-stage041');p.add_argument('--manifest',default='public/audio/pianos/manifest.json');p.add_argument('--report',default='verification/stage041/signal-analysis.json');p.add_argument('--calibrate',action='store_true');a=p.parse_args();work=pathlib.Path(a.work);path=pathlib.Path(a.manifest);manifest=json.loads(path.read_text());rows=[]
def frequency(data,rate,expected,start=.12,seconds=1.5):
 signal=data[int(start*rate):int((start+seconds)*rate)].mean(axis=1);signal=signal-np.mean(signal);n=2**math.ceil(math.log2(max(4096,len(signal)*4)));spectrum=np.abs(np.fft.rfft(signal*np.hanning(len(signal)),n));freq=np.fft.rfftfreq(n,1/rate);indices=np.where((freq>=expected*2**(-50/1200))&(freq<=expected*2**(50/1200)))[0];i=indices[np.argmax(spectrum[indices])];v=np.log(spectrum[i-1:i+2]+1e-18);delta=.5*(v[0]-v[2])/(v[0]-2*v[1]+v[2]);return (i+delta)*rate/n
def harmonic_frequency(data,rate,expected,start,seconds):
 # Lowest piano strings often have a weak fundamental. Fit partials 2..7 to
 # (f_n/n)^2 = f0^2 + f0^2 * B * n^2, retaining natural inharmonicity B.
 signal=data[int(start*rate):int((start+seconds)*rate),0];N=1048576;sp=np.abs(np.fft.rfft((signal-np.mean(signal))*np.hanning(len(signal)),N));freq=np.fft.rfftfreq(N,1/rate);parts=[]
 for harmonic in range(2,8):
  expected_partial=expected*harmonic;ii=np.where((freq>expected_partial*2**(-70/1200))&(freq<expected_partial*2**(70/1200)))[0];i=ii[np.argmax(sp[ii])];v=np.log(sp[i-1:i+2]+1e-18);delta=.5*(v[0]-v[2])/(v[0]-2*v[1]+v[2]);parts.append((harmonic,(i+delta)*rate/N,sp[i]))
 parts=np.array(parts);parts=parts[parts[:,2]>parts[:,2].max()*.05];n,fn,w=parts.T;w=np.sqrt(w/w.max());A=np.stack([np.ones(len(n)),n*n],axis=1);co=np.linalg.lstsq(A*w[:,None],(fn/n)**2*w,rcond=None)[0]
 if co[0]<=0:return expected,float('inf')
 error=float(max(abs(1200*np.log2(fn/(n*np.sqrt(co[0]+co[1]*n*n))))));return math.sqrt(co[0]),error
for bank in manifest['banks'].values():
 for s in bank['samples']:
  data=np.fromfile(work/f"{s['bank']}-{s['root']}-{s['layer']}.raw",dtype='<f4').reshape(-1,2);expected=440*2**((s['root']-69)/12);measured=frequency(data,44100,expected,start=.03 if s['root']>=84 else .12,seconds=.7 if s['root']>=84 else 2.5 if s['root']<48 else 1.5);fit_error=None
  if s['root']<36:measured,fit_error=harmonic_frequency(data,44100,expected,.12,2.5)
  correction=1200*math.log2(expected/measured)
  reliable=math.isfinite(correction) and abs(correction)<60 and (fit_error is None or fit_error<10)
  if a.calibrate and reliable:s.setdefault('sourceTuneCents',s['tuneCents']);s['tuneCents']=round(correction,6);s['measuredFundamentalHz']=round(measured,6)
  if a.calibrate:s['calibrationStatus']=('harmonic-intercept-model' if s['root']<36 else 'measured-fundamental') if reliable else 'source-mapping-only; requires listening'
  corrected=measured*2**(s['tuneCents']/1200);error=1200*math.log2(corrected/expected)
  # Independent time window: piano decay/inharmonicity can change the estimated fundamental slightly.
  later=frequency(data,44100,expected,start=.18 if s['root']>=84 else .35,seconds=.5 if s['root']>=84 else 1.2)*2**(s['tuneCents']/1200);
  if s['root']<36:later=harmonic_frequency(data,44100,expected,.35,1.2)[0]*2**(s['tuneCents']/1200)
  later_error=1200*math.log2(later/expected)
  rows.append({'bank':bank['id'],'midi':s['root'],'layer':s['layer'],'expectedHz':expected,'measuredHz':measured,'correctionCents':s['tuneCents'],'harmonicFitErrorCents':fit_error,'calibrationStatus':s.get('calibrationStatus'),'correctedErrorCents':error if reliable else None,'laterWindowErrorCents':later_error if reliable else None,'decodedPeak':float(np.max(np.abs(data))),'trailingPeak':float(np.max(np.abs(data[-100:]))),'duration':len(data)/44100})
if a.calibrate:manifest['tuning']='A4=440 Hz, scientific C4=MIDI60. Per-sample fundamental correction measured from the encoded/decoded waveform; original SFZ correction retained as sourceTuneCents. Acoustic inharmonicity is retained.';path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
report={'method':'FFT with Hann window and log-parabolic interpolation; bass below C2 uses a weighted inharmonic partial-intercept fit. Cross-check in another time window. No microphone or subjective audition.','sampleCount':len(rows),'maxCorrectedErrorCents':max(abs(r['correctedErrorCents']) for r in rows if r['correctedErrorCents'] is not None),'maxLaterWindowErrorCents':max(abs(r['laterWindowErrorCents']) for r in rows if r['laterWindowErrorCents'] is not None),'maxDecodedPeak':max(r['decodedPeak'] for r in rows),'rows':rows};pathlib.Path(a.report).parent.mkdir(parents=True,exist_ok=True);pathlib.Path(a.report).write_text(json.dumps(report,indent=2)+'\n');print({k:v for k,v in report.items() if k!='rows'})

if a.calibrate:pathlib.Path("src/audio/asset-version.js").write_text("// Content-addressed piano metadata; regenerate after any manifest change.\nexport const PIANO_MANIFEST_URL=\'/audio/pianos/manifest.json?v="+hashlib.sha256(path.read_bytes()).hexdigest()[:16]+"\';\n")
