import {writeFileSync} from 'node:fs';

// Small, original combat cues. A seeded noise source keeps exports reproducible.
const rate=44100;
let seed=12345;
const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
const sine=(cycles)=>Math.sin(2*Math.PI*cycles);
const env=(t,length,decay)=>Math.min(1,t/.012)*Math.exp(-t*decay)*Math.min(1,(length-t)/.035);
const cues={
 butterfly:[.46,t=>env(t,.46,5)*(.35*sine(780*t+190*t*t)+.19*sine(1170*t-220*t*t)+.12*sine(1560*t)*sine(21*t))],
 garden:[.48,t=>env(t,.48,7)*(.22*sine(880*t+90*t*t)+.13*sine(1320*t)+.08*sine(2240*t)*Math.exp(-t*12))],
 thunder:[.62,t=>env(t,.62,5)*(.35*noise()*(.5+.5*sine(29*t))+.28*sine(115*t-40*t*t)+.12*sine(635*t-120*t*t))],
 explosion:[.78,t=>env(t,.78,5)*(.42*sine(82*t-39*t*t)+.35*noise()*Math.exp(-t*6)+.12*sine(270*t-120*t*t))],
 bomb:[1.05,t=>env(t,1.05,3.6)*(.48*sine(58*t-19*t*t)+.32*noise()*Math.exp(-t*4)+.12*sine(185*t-75*t*t))],
 'boss-warn':[.95,t=>env(t,.95,1.5)*(.27*sine(135*t+95*t*t)+.23*sine(202*t+140*t*t))*(.55+.45*sine(5*t))],
 'boss-blast':[.92,t=>env(t,.92,3)*(.5*sine(65*t-22*t*t)+.25*noise()*Math.exp(-t*5)+.15*sine(155*t-60*t*t))],
 chain:[.48,t=>env(t,.48,6)*(.28*noise()*Math.abs(sine(35*t))+.24*sine(1350*t-1100*t*t)+.14*sine(280*t))],
};
const only=process.argv.find(arg=>arg.startsWith('--only='))?.slice(7);
for(const [name,[length,sample]] of Object.entries(cues)){
  if(only&&name!==only)continue;
  const frames=Math.round(rate*length),wav=Buffer.alloc(44+frames*2);
  wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
  wav.write('data',36);wav.writeUInt32LE(frames*2,40);
  for(let i=0;i<frames;i++)wav.writeInt16LE(Math.round(Math.max(-1,Math.min(1,sample(i/rate)))*32767),44+i*2);
  writeFileSync(new URL(`../public/assets/audio/${name}.wav`,import.meta.url),wav);
}
