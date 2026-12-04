"""Render the exact lab scores from decoded prepared assets; no subjective judgement."""
import json,math,pathlib,subprocess
import numpy as np
work=pathlib.Path('/tmp/ear-stage041');manifest=json.loads(pathlib.Path('public/audio/pianos/manifest.json').read_text());materials=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {LAB_MATERIAL} from './src/audio/lab-material.js';console.log(JSON.stringify(LAB_MATERIAL));"],text=True));rate=44100;cache={}
def render(score,bank=None):
 out=np.zeros((math.ceil((score['duration']+.1)*rate),2));poly=max(sum(len(x['notes']) for x in score['events'] if x['at']<=e['at']<x['at']+x['duration']) for e in score['events'])
 for e in score['events']:
  vel=e.get('velocity',math.sqrt(e.get('gain',1))*.72)
  for midi in e['notes']:
   start=round(e['at']*rate);duration=e['duration'];count=round(duration*rate);t=np.arange(count)/rate;peak=.65/poly*e.get('gain',1)
   if bank:
    layer=bank['layers'][0 if vel<.45 else 1 if vel<.82 else 2];s=min([s for s in bank['samples'] if s['layer']==layer],key=lambda s:abs(s['root']-midi));key=(bank['id'],s['root'],s['layer']);source=cache.setdefault(key,np.fromfile(work/f'{key[0]}-{key[1]}-{key[2]}.raw',dtype='<f4').reshape(-1,2));pitch=2**((midi-s['root'])/12+s['tuneCents']/1200);indices=(t+e.get('offset',0))*rate*pitch;data=np.stack([np.interp(indices,np.arange(len(source)),source[:,ch],left=0,right=0) for ch in [0,1]],axis=1);level=peak*bank['gain']*10**(s['volumeDb']/20)*(vel**1.4 if bank['id']=='vcsl' else math.sqrt(vel));attack=min(.002,duration*.1);release=min(.12,duration*.35)
   else:
    hz=440*2**((midi-69)/12);data=np.repeat((2/np.pi*np.arcsin(np.sin(2*np.pi*hz*t)))[:,None],2,axis=1);level=peak;attack=min(.025,duration*.15);release=min(.09,duration*.4)
   env=np.minimum(1,t/attack)*np.minimum(1,np.maximum(0,(duration-t)/release));out[start:start+count]+=data*env[:,None]*level
 return out
rows=[];reference={}
for material in materials:
 for id in ['legacy',*manifest['banks']]:
  data=render(material['score'],manifest['banks'].get(id));peak=float(np.max(abs(data)))*.8;rms=float(np.sqrt(np.mean(data**2)))*.8
  rows.append({'material':material['id'],'bank':id,'masterVolume':.8,'peak':peak,'rms':rms,'clippedSamples':int(np.count_nonzero(abs(data)*.8>=1))})
  if material['id']=='phrase':reference[id]=rms
# Only attenuate for A/B loudness matching. One constant per bank, never per answer/note.
target=min(reference.values());gains={id:target/rms for id,rms in reference.items()};pathlib.Path('src/audio/comparison-levels.js').write_text('// Generated from scripts/render-piano-checks.py; C4 E4 D4 D4 G4, common score and level.\nexport const COMPARISON_GAINS='+json.dumps(gains)+';\n');result={'method':'Offline PCM resampling, exact lab events/envelopes/polyphony, worst allowed master volume 0.8. Not a perceptual judgement.','referenceMaterial':'phrase','comparisonGains':gains,'maxPianoPeak':max(r['peak'] for r in rows if r['bank']!='legacy'),'rows':rows};pathlib.Path('verification/stage041').mkdir(parents=True,exist_ok=True);pathlib.Path('verification/stage041/render-analysis.json').write_text(json.dumps(result,indent=2)+'\n');print({k:v for k,v in result.items() if k!='rows'})
