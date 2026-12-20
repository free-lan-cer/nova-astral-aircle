// Original scored game music. Offline synthesis only; no samples or runtime API.
// Set FFMPEG_PATH to a local ffmpeg with libmp3lame, then run node scripts/build-bgm.mjs.
import {mkdirSync,writeFileSync,unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const rate=22050,tau=Math.PI*2;
const scores=[
 {id:'woodland',bpm:108,beats:3,root:50,scale:[0,2,3,5,7,9,10],chords:[0,5,3,6,0,2,5,4],motif:[0,2,4,3,2,1,2,4,6,4,3,2,1,0,-1,0],lead:'pluck',arp:'bell',drums:.55},
 {id:'frost',bpm:92,beats:4,root:52,scale:[0,2,3,5,7,8,10],chords:[0,5,2,6,0,3,5,4],motif:[4,6,7,9,8,6,4,3,5,7,6,4,3,2,1,0],lead:'bell',arp:'pluck',drums:.25},
 {id:'embers',bpm:136,beats:4,root:50,scale:[0,1,3,5,7,8,10],chords:[0,1,5,1,0,3,1,4],motif:[0,0,2,3,4,3,1,0,2,4,5,4,3,1,0,-1],lead:'brass',arp:'pluck',drums:1},
 {id:'tides',bpm:98,beats:3,root:45,scale:[0,2,3,5,7,9,10],chords:[0,3,6,4,0,5,3,4],motif:[4,5,7,6,4,2,3,1,2,4,5,4,3,2,1,0],lead:'flute',arp:'bell',drums:.4},
 {id:'clockwork',bpm:120,beats:4,root:45,scale:[0,2,3,5,7,8,11],chords:[0,5,3,4,0,2,5,4],motif:[0,4,3,6,2,5,1,4,3,7,6,4,2,3,1,0],lead:'bell',arp:'pluck',drums:.7},
 {id:'boss',bpm:144,beats:4,root:38,scale:[0,2,3,5,7,8,11],chords:[0,5,1,4,0,3,5,4],motif:[0,2,4,7,6,4,3,2,5,4,2,1,3,2,1,0],lead:'brass',arp:'strings',drums:1.2}
];
const output=new URL('../public/assets/audio/',import.meta.url);
const work=join(tmpdir(),'nova-original-bgm');mkdirSync(work,{recursive:true});
for(const score of scores){
 if(process.argv.includes('--only')&&score.id!==process.argv[process.argv.indexOf('--only')+1])continue;
 const beat=60/score.bpm,bar=score.beats*beat,duration=bar*32,frames=Math.round(duration*rate);
 const left=new Float32Array(frames),right=new Float32Array(frames);
 let seed=8317+score.root*97;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pitch=degree=>score.root+score.scale[((degree%7)+7)%7]+12*Math.floor(degree/7);
 function tone(start,length,midi,gain,voice,pan=0){
  const frequency=440*2**((midi-69)/12),count=Math.ceil(length*rate),offset=Math.round(Math.max(0,start)*rate);
  const lg=Math.sqrt((1-pan)/2)*gain,rg=Math.sqrt((1+pan)/2)*gain;
  const vibrato=voice==='flute'?.004:voice==='strings'?.002:0;
  let phase=0;
  for(let i=0;i<count;i++){
   const t=i/rate,p=t/length;
   phase+=tau*frequency/rate*(1+vibrato*Math.sin(tau*5.1*t));
   let value,envelope;
   if(voice==='bell'){
    value=Math.sin(phase+1.6*Math.exp(-t*4)*Math.sin(phase*2.01))*.7+Math.sin(phase*3.99)*.16*Math.exp(-t*8);
    envelope=Math.min(1,t/.004)*Math.exp(-t*2.9);
   }else if(voice==='pluck'){
    value=Math.sin(phase)+.28*Math.sin(phase*2)+.13*Math.sin(phase*3);
    envelope=Math.min(1,t/.006)*Math.exp(-t*5.4);
   }else if(voice==='bass'){
    value=Math.sin(phase)+.22*Math.sin(phase*2);
    envelope=Math.min(1,t/.012)*Math.exp(-t*2.1);
   }else if(voice==='flute'){
    value=Math.sin(phase)+.13*Math.sin(phase*2)+.035*(random()*2-1);
    envelope=Math.min(1,t/.075)*Math.min(1,(length-t)/.16)*(.83+.07*Math.sin(tau*4.7*t));
   }else if(voice==='brass'){
    value=.64*Math.sin(phase)+.27*Math.sin(phase*2)+.15*Math.sin(phase*3)+.07*Math.sin(phase*4);
    envelope=Math.min(1,t/.035)*Math.min(1,(length-t)/.12)*(.75+.25*Math.exp(-t*4));
   }else{
    value=.56*Math.sin(phase)+.28*Math.sin(phase*1.003)+.22*Math.sin(phase*.997)+.09*Math.sin(phase*2);
    envelope=Math.min(1,t/.22)*Math.min(1,(length-t)/.5)*(.8+.06*Math.sin(tau*.7*t));
   }
   const fade=Math.min(1,(1-p)*30),sample=value*envelope*fade;
   let at=offset+i;if(at>=frames)at-=frames;
   left[at]+=sample*lg;right[at]+=sample*rg;
  }
 }
 function drum(start,type,velocity){
  const length=type==='hat'?.085:type==='snare'?.21:.4,offset=Math.round(start*rate);
  let previous=0;
  for(let i=0;i<length*rate;i++){
   const t=i/rate,n=random()*2-1,high=n-previous;previous=n;
   const value=type==='kick'?Math.sin(tau*(46*t+2.3*(1-Math.exp(-t/0.035))))*Math.exp(-t*12)*.42:
    type==='snare'?(high*.12+Math.sin(tau*176*t)*.14)*Math.exp(-t*23):high*.045*Math.exp(-t*65);
   const envelope=Math.min(1,t/.003),at=(offset+i)%frames;
   left[at]+=value*velocity*envelope*(type==='hat'?.6:1);
   right[at]+=value*velocity*envelope*(type==='hat'?1:.98);
  }
 }
 for(let b=0;b<32;b++){
  const time=b*bar,degree=score.chords[b%8],section=Math.floor(b/8),intensity=b<4?.65:section===2?.85:1;
  for(const [i,step] of [0,2,4,6].entries())tone(time,bar+0.5,pitch(degree+step)+12,.035*intensity,'strings',(i-1.5)*.3);
  tone(time,beat*.9,pitch(degree)-12,.18*intensity,'bass');
  tone(time+beat*(score.beats===3?1.5:2),beat*.8,pitch(degree+4)-12,.13*intensity,'bass');
  const subdivisions=score.beats===3?6:8;
  for(let n=0;n<subdivisions;n++){
   const step=[0,4,2,6,4,2,7,4][n];
   tone(time+n*bar/subdivisions,beat*.75,pitch(degree+step)+12,.052*intensity,score.arp,Math.sin(n*1.7)*.45);
  }
  for(let n=0;n<4;n++){
   if(b<2&&n%2===1)continue;
   const position=(score.beats===3?[0,.75,1.5,2.5]:[0,1,1.75,3])[n];
   let note=score.motif[(b%4)*4+n]+(b%8>=4?2:0);
   if(b%8===7&&n===3)note=0;
   const octave=score.id==='boss'?24:24+(section===2?12:0);
   tone(time+position*beat+(random()-.5)*.009,beat*(n===2?1.1:.7),pitch(note)+octave,.1*intensity,score.lead,.09*Math.sin(b));
  }
  if(b>=4){
   drum(time,'kick',score.drums);drum(time+beat*(score.beats===3?2:2),'kick',score.drums*.7);
   drum(time+beat,'snare',score.drums*.7);
   if(score.beats===4)drum(time+beat*3,'snare',score.drums*.8);
   for(let n=0;n<subdivisions;n++)drum(time+n*bar/subdivisions,'hat',score.drums*(n%2?.6:.9));
   if(b%8===7)for(let n=0;n<3;n++)drum(time+bar-beat*(.75-n*.25),'snare',score.drums*(.35+n*.12));
  }
 }
 const dryL=left.slice(),dryR=right.slice();
 for(const [seconds,gain] of [[.137,.16],[.281,.11],[.433,.075],[.619,.045]]){
  const delay=Math.round(rate*seconds);
  for(let i=0;i<frames;i++){let at=i-delay;if(at<0)at+=frames;left[i]+=dryR[at]*gain;right[i]+=dryL[at]*gain}
 }
 let peak=.01,sum=0;
 for(let i=0;i<frames;i++){left[i]=Math.tanh(left[i]*1.2);right[i]=Math.tanh(right[i]*1.2);peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));sum+=left[i]**2+right[i]**2}
 const wav=Buffer.alloc(44+frames*4),scale=.84/peak;
 wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);
 wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*4,28);
 wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(frames*4,40);
 for(let i=0;i<frames;i++){wav.writeInt16LE(Math.round(left[i]*scale*32767),44+i*4);wav.writeInt16LE(Math.round(right[i]*scale*32767),46+i*4)}
 const raw=join(work,score.id+'.wav'),file=new URL('bgm-'+score.id+'.mp3',output);
 writeFileSync(raw,wav);
 execFileSync(process.env.FFMPEG_PATH||'ffmpeg',['-y','-hide_banner','-loglevel','error','-i',raw,'-af','loudnorm=I=-18:TP=-2:LRA=9','-ar','44100','-codec:a','libmp3lame','-b:a','96k','-map_metadata','-1',fileURLToPath(file)]);
 unlinkSync(raw);
 console.log(score.id,duration.toFixed(2)+'s',score.bpm+' BPM','RMS '+Math.sqrt(sum/(frames*2)).toFixed(3));
}
