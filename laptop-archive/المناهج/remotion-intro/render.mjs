import {bundle} from '@remotion/bundler';
import {renderStill, renderMedia, selectComposition} from '@remotion/renderer';
import path from 'path';
const mode=process.argv[2]||'stills';
const serveUrl=await bundle({entryPoint:path.resolve('src/index.ts')});
const opts={serveUrl,id:'Intro'};
const comp=await selectComposition(opts);
console.log('frames',comp.durationInFrames);
if(mode==='stills'){
  const frames=(process.argv[3]||'60,200,330,400,470,540,640,760').split(',').map(Number);
  for(const f of frames){await renderStill({...opts,composition:comp,frame:Math.min(f,comp.durationInFrames-1),output:`out/still_${f}.png`});console.log('still',f);}
}else{
  await renderMedia({...opts,composition:comp,codec:'h264',outputLocation:'out/intro.mp4',crf:20,x264Preset:'veryfast',concurrency:null});
  console.log('done');
}
