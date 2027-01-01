// Makes the New Year's card as a video for Instagram (1080x1920, 30 frames a second, with sound): the puzzle, a finger solving it, the
// whole ending and the slideshow to its last photo. node tools/workshop/video/make-nye.mjs [out.mp4]   (a static server at the repo root
// on 127.0.0.1:8777 first; needs ffmpeg). Default out: media/nye/john_brandi_new_year_party_card.mp4. Make it again when the card changes.
// How: rec.mjs plays the page on a stepped clock and saves every frame; aud.mjs plays it again in real time and records the page's own
// sounds (the music box, the count, the bells); the two runs follow the same script (gest.mjs) and are lined up on the moment the stars snap.
import {execFileSync} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),BASE='http://127.0.0.1:8777/',DIR=path.resolve('tools/workshop/out/video-nye');
const OUT=path.resolve(process.argv[2]||'media/nye/john_brandi_new_year_party_card.mp4'),env=Object.assign({},process.env,{CARD_PAGE:'john_brandi_new_year_party_card.html'});
const run=(cmd,args,e)=>execFileSync(cmd,args,{stdio:['ignore','inherit','inherit'],env:e||process.env});
fs.rmSync(DIR,{recursive:true,force:true});fs.mkdirSync(DIR,{recursive:true});
run('node',[here+'/rec.mjs',BASE,DIR],env);run('node',[here+'/aud.mjs',BASE,DIR],env);
const F=JSON.parse(fs.readFileSync(DIR+'/frames.json','utf8')),A=JSON.parse(fs.readFileSync(DIR+'/aud.json','utf8'));
const lead=1/30,pageAt=Math.max(0,A.recStart+(F.events.snapping-A.events.snapping)-lead),dur=F.frames/30;
console.log('the page\'s sounds at',pageAt.toFixed(3),'s; the runs differ by',(F.events.again-F.events.snapping-(A.events.again-A.events.snapping)).toFixed(3),'s at the end');
run('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','30','-i',DIR+'/frames/f-%05d.jpg','-i',DIR+'/page.webm','-filter_complex',
  '[0:v]scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p[v];[1:a]aresample=48000,volume=6dB,adelay='+Math.round(pageAt*1000)+':all=1,alimiter=limit=0.89:level=false,afade=t=out:st='+(dur-1.5).toFixed(2)+':d=1.5[a]',
  '-map','[v]','-map','[a]','-t',dur.toFixed(4),'-c:v','libx264','-preset','slow','-crf','22','-profile:v','high','-level','4.2','-r','30','-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',
  '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-map_metadata','-1',OUT]);
console.log('wrote',OUT,(fs.statSync(OUT).size/1e6).toFixed(1)+' MB',dur.toFixed(1)+' s');
