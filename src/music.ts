export const BGM={
 garden1:'audio/garden-1.mp3',garden2:'audio/garden-2.mp3',afterglow:'audio/afterglow.wav',
 woodland:'audio/bgm-woodland.mp3',frost:'audio/bgm-frost.mp3',embers:'audio/bgm-embers.mp3',
 tides:'audio/bgm-tides.mp3',clockwork:'audio/bgm-clockwork.mp3',boss:'audio/bgm-boss.mp3'
} as const;
export type MusicId=keyof typeof BGM;
export interface MusicContext {stage:number;map:string;boss:boolean;phase:string}
export function stagePlaylist(context:MusicContext):readonly MusicId[]{
 if(context.boss)return context.stage>=10?['boss','afterglow']:['boss','embers'];
 if(context.stage===11)return ['frost','clockwork'];
 if(context.stage===14)return ['garden2','woodland'];
 if(context.stage===17||context.stage===19)return ['afterglow','clockwork'];
 const biome=context.map.split('/').at(-1)?.replace('.webp','');
 switch(biome){
  case 'sanctuary':return ['garden1','garden2','woodland'];
  case 'grove':return ['woodland','garden2'];
  case 'glacier':return ['frost','tides'];
  case 'embers':return ['embers','clockwork'];
  case 'eclipse':return ['afterglow','clockwork'];
  case 'lagoon':return ['tides','woodland'];
  case 'clock':return ['clockwork','afterglow'];
  case 'roses':return ['woodland','afterglow'];
  case 'storm':return ['embers','frost'];
  case 'observatory':return ['clockwork','garden2'];
  default:return ['woodland','garden1'];
 }
}

// Stream only the current track. The normal stage track is allowed to finish before
// the boss track begins, so a boss spawn never cuts the stage music in half.
export class Soundtrack {
 private context:MusicContext|null=null;
 private group='';private cursor=0;private current:MusicId|null=null;
 private playlist:readonly MusicId[]=[];
 private bossPending=false;private bossMode=false;
 private failed=new Set<MusicId>();
 private gain=1;private hidden=false;
 private audio:HTMLAudioElement;
 private url:(path:string)=>string;
 constructor(audio:HTMLAudioElement,url:(path:string)=>string){
  this.audio=audio;this.url=url;
  audio.preload='none';
  audio.onended=()=>{if(this.canPlay)this.next()};
  audio.onerror=()=>{if(this.current){this.failed.add(this.current);if(this.canPlay)this.next()}};
 }
 reset(){this.audio.pause();this.context=null;this.group='';this.cursor=0;this.current=null;this.playlist=[];this.bossPending=false;this.bossMode=false;this.failed.clear()}
 update(context:MusicContext|null,gain:number,hidden=false){
  this.context=context;this.gain=Math.max(0,Math.min(1,gain));this.hidden=hidden;
  if(!context||context.phase==='won'||context.phase==='lost'){this.reset();return}
  const group=context.stage+':'+context.map;
  if(group!==this.group){
   this.group=group;this.cursor=0;this.playlist=stagePlaylist({...context,boss:false});this.current=null;
   this.bossPending=false;this.bossMode=false;
  }
  if(context.boss)this.bossPending=true;
  if(!context.boss&&this.bossMode){
   this.bossPending=false;this.bossMode=false;this.cursor=0;this.playlist=stagePlaylist({...context,boss:false});this.current=null;
  }
  this.audio.volume=this.gain*(this.bossMode?.31:.23);
  this.audio.playbackRate=this.bossMode?1.04:1;
  if(!this.canPlay){this.audio.pause();return}
  this.play();
 }
 private get canPlay(){return !!this.context&&this.context.phase!=='paused'&&this.context.phase!=='won'&&this.context.phase!=='lost'&&this.gain>0&&!this.hidden}
 private next(){
  if(this.bossPending&&!this.bossMode){
   this.bossMode=true;this.cursor=0;this.playlist=stagePlaylist({...this.context!,boss:true});this.current=null;this.play();return;
  }
  this.cursor=(this.cursor+1)%this.playlist.length;this.play();
 }
 private play(){
  for(let i=0;i<this.playlist.length;i++){
   const id=this.playlist[this.cursor];
   if(this.failed.has(id)){this.cursor=(this.cursor+1)%this.playlist.length;continue}
   if(this.current!==id){this.current=id;this.audio.src=this.url(BGM[id])}
   // Source changes can reset playbackRate in some browsers.
   this.audio.playbackRate=this.bossMode?1.04:1;
   void this.audio.play().catch(()=>{ /* Browser activation or an interrupted source change. */ });
   return;
  }
  this.audio.pause();
 }
}
