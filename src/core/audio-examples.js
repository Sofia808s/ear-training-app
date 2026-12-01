import { pulseOffsets } from './rhythm.js';
export function playAudioExample(audio,example,onPosition){
 if(example.type==='score')return audio.playScore(example.score,({index})=>onPosition(index));
 if(example.type==='pattern-comparison')return audio.playPattern(example,({index,sound})=>onPosition(sound?index:-1));
 if(example.type==='pulse'){const offsets=pulseOffsets(example.bpm,example.beats||6);return audio.playPulse({offsets,durationSeconds:offsets.at(-1)+.25},({index})=>onPosition(index));}
 return audio.play(example.notes,onPosition);
}
