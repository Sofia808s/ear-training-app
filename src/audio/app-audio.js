import {LessonAudio} from '../core/audio.js';
import {createPianoProvider,resolveInstrument} from './piano.js';
export function createAppAudio(config,{instrument='salamander'}={}){const audio=new LessonAudio(config),id=resolveInstrument(instrument);if(id!=='legacy')audio.setInstrument(createPianoProvider(id));return audio;}
