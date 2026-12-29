export const BGM={
 woodland:'audio/bgm-woodland.mp3',
 stage01:'audio/stage-01.mp3',stage02:'audio/stage-02.mp3',stage03:'audio/stage-03.mp3',stage04:'audio/stage-04.mp3',
 stage05:'audio/stage-05.mp3',stage06:'audio/stage-06.mp3',stage07:'audio/stage-07.mp3',stage08:'audio/stage-08.mp3',
 stage09:'audio/stage-09.mp3',stage10:'audio/stage-10.mp3',stage11:'audio/stage-11.mp3',stage12:'audio/stage-12.mp3',
 stage13:'audio/stage-13.mp3',stage14:'audio/stage-14.mp3',stage15:'audio/stage-15.mp3',stage16:'audio/stage-16.mp3',
 stage17:'audio/stage-17.mp3',stage18:'audio/stage-18.mp3',stage19:'audio/stage-19.mp3',stage20:'audio/stage-20.mp3',
 bossBattle:'audio/boss-battle.mp3',afterglow:'audio/afterglow.mp3'
} as const;
export type MusicId=keyof typeof BGM;
export interface MusicContext {stage:number;map:string;boss:boolean;bossDefeated?:boolean;phase:string}
const stageTrack=(stage:number):MusicId=>`stage${String(Math.max(0,Math.min(19,stage))+1).padStart(2,'0')}` as MusicId;
export function stagePlaylist(context:MusicContext):readonly MusicId[]{
 if(context.bossDefeated)return ['afterglow'];
 if(context.boss)return ['bossBattle'];
 return [stageTrack(context.stage)];
}

// A phase change swaps the stream immediately. Pause and volume changes retain its position.
export class Soundtrack {
 private current:MusicId|null=null;
 private failed=new Set<MusicId>();
 private audio:HTMLAudioElement;
 private url:(path:string)=>string;
 private playing=false;
 constructor(audio:HTMLAudioElement,url:(path:string)=>string){
  this.audio=audio;this.url=url;
  audio.preload='none';
  audio.onended=()=>{if(this.playing)this.play()};
  audio.onerror=()=>{
   if(!this.current)return;
   this.failed.add(this.current);
   this.current=null;
   if(this.playing)this.play('woodland');
  };
 }
 reset(){
  this.audio.pause();this.playing=false;this.current=null;this.failed.clear();
 }
 update(context:MusicContext|null,gain:number,hidden=false){
  if(!context||context.phase==='won'||context.phase==='lost'){this.reset();return}
  const track=stagePlaylist(context)[0];
  this.audio.volume=Math.max(0,Math.min(1,gain))*(track==='bossBattle'?.28:track==='afterglow'?.20:.23);
  this.playing=!hidden&&context.phase!=='paused'&&context.phase!=='upgrade'&&gain>0;
  if(!this.playing){this.audio.pause();return}
  this.play(track);
 }
 private play(id:MusicId=this.current??'woodland'){
  if(this.failed.has(id))id='woodland';
  if(this.failed.has(id)){this.audio.pause();return}
  if(this.current!==id){this.current=id;this.audio.src=this.url(BGM[id])}
  this.audio.playbackRate=1;
  void this.audio.play().catch(()=>{ /* The next play gesture can resume playback. */ });
 }
}
