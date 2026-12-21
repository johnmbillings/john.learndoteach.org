// Node check of the B recognizer alone (no browser): node tools/gestures/test.mjs
import {createRequire} from 'node:module';import {samples} from './samples.mjs';
const require=createRequire(import.meta.url);const {isLetterB}=require('../../advent/bgesture.js');
let bad=0;for(const s of samples){const got=isLetterB(s.strokes);const want=s.want==='B';if(got!==want){bad++;console.log((want?"MISSED ":"FALSE+ ")+s.name+"  "+(got?"":isLetterB.why));}}
console.log(`${samples.length-bad}/${samples.length} B samples as expected`);process.exit(bad?1:0);
