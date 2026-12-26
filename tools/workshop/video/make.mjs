// Makes the card as a video for Instagram (1080x1920, 30 frames a second, with sound): the puzzle, a finger solving it, and the whole ending.
// node tools/workshop/video/make.mjs [video.mp4] [photo.jpg] [out.mp4]   (a static server at the repo root on 127.0.0.1:8777 first; needs ffmpeg)
//   video.mp4: the card video to take pictures and sound from (default media/card/card.mp4; the original recording looks better)
//   photo.jpg: a larger copy of the card photo, if there is one     out.mp4: default tools/workshop/out/video/card.mp4
// How: rec.mjs plays the page on a stepped clock and saves every frame, with the video's pictures fed in frame by frame; aud.mjs plays it
// again in real time and records the page's own sounds; the two runs follow the same script (gest.mjs) and are lined up on the moment the
// stars snap into place; the video's sound goes in where the page starts the video.
import {execFileSync} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),BASE='http://127.0.0.1:8777/',DIR=path.resolve('tools/workshop/out/video');
const VIDEO=path.resolve(process.argv[2]||'media/card/card.mp4'),PHOTO=process.argv[3]?path.resolve(process.argv[3]):'',OUT=path.resolve(process.argv[4]||DIR+'/card.mp4');
const run=(cmd,args)=>execFileSync(cmd,args,{stdio:['ignore','inherit','inherit']});
fs.rmSync(DIR+'/vsrc',{recursive:true,force:true});fs.mkdirSync(DIR+'/vsrc',{recursive:true});
run('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',VIDEO,'-vf','fps=30','-q:v','1','-pix_fmt','yuvj444p',DIR+'/vsrc/v-%05d.jpg']);
run('node',[here+'/rec.mjs',BASE,DIR].concat(PHOTO?[PHOTO]:[]));run('node',[here+'/aud.mjs',BASE,DIR]);
const F=JSON.parse(fs.readFileSync(DIR+'/frames.json','utf8')),A=JSON.parse(fs.readFileSync(DIR+'/aud.json','utf8'));
/* a frame saved after the step to time t is shown at t - 1/30 */
const lead=1/30,pageAt=Math.max(0,A.recStart+(F.events.snapping-A.events.snapping)-lead),videoAt=F.events.videoStart-lead,dur=F.frames/30;
console.log('the page\'s sounds at',pageAt.toFixed(3),'s; the video\'s sound at',videoAt.toFixed(3),'s; the two runs differ by',(F.events.videoStart-F.events.snapping-(A.events.videoStart-A.events.snapping)).toFixed(3),'s at the video');
run('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','30','-i',DIR+'/frames/f-%05d.jpg','-i',DIR+'/page.webm','-i',VIDEO,'-filter_complex',
  '[0:v]scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p[v];[1:a]aresample=48000,volume=6dB,adelay='+Math.round(pageAt*1000)+':all=1[p];[2:a]aresample=48000,adelay='+Math.round(videoAt*1000)+':all=1[m];'+
  '[p][m]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.89:level=false,afade=t=out:st='+(dur-1.2).toFixed(2)+':d=1.2[a]',
  '-map','[v]','-map','[a]','-t',dur.toFixed(4),'-c:v','libx264','-preset','slow','-crf','22','-profile:v','high','-level','4.2','-r','30','-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',
  '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-map_metadata','-1',OUT]);
console.log('wrote',OUT,(fs.statSync(OUT).size/1e6).toFixed(1)+' MB',dur.toFixed(1)+' s');
