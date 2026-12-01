// Diatonic spelling is presentation metadata; audio remains exact MIDI.
const natural=[0,2,4,5,7,9,11],names=['До','Ре','Мі','Фа','Соль','Ля','Сі'];
const roots=[[0,0],[1,-1],[1,0],[2,-1],[2,0],[3,0],[3,1],[4,0],[5,-1],[5,0],[6,-1],[6,0]];
export const intervalLetters={unison:0,m2:1,M2:1,m3:2,M3:2,P4:3,tritone:3,P5:4,m6:5,M6:5,m7:6,M7:6,octave:7};
export function spellPitch(midi,root,letterSteps){const [rootLetter,acc]=roots[((root%12)+12)%12],rootOctave=Math.floor((root-acc)/12)-1,total=rootOctave*7+rootLetter+letterSteps,octave=Math.floor(total/7),letter=((total%7)+7)%7,alter=midi-(12*(octave+1)+natural[letter]);if(Math.abs(alter)>2)throw Error('Unrepresentable diatonic spelling');return names[letter]+(alter>0?'♯'.repeat(alter):'♭'.repeat(-alter))+octave;}
export function labelInterval(score,id){const delta=intervalLetters[id],root=score.events[0].notes[0];for(const event of score.events)event.labels=event.notes.map(n=>spellPitch(n,root,n===root?0:(n<root?-1:1)*delta));return score;}
export function labelChord(score,root,offsets){for(const event of score.events)event.labels=event.notes.map(n=>spellPitch(n,root,offsets.indexOf(n-root)*2));return score;}
export function labelScale(score,root,offsets,id){const letters=id==='pentatonic'?[0,1,2,4,5,7]:offsets.map((_,i)=>i);for(const event of score.events)event.labels=event.notes.map(n=>spellPitch(n,root,letters[offsets.indexOf(n-root)]));return score;}
