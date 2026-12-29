import test from 'node:test';
import assert from 'node:assert/strict';
import {BGM,Soundtrack,stagePlaylist,type MusicContext} from '../src/music.ts';
class AudioStub {
 preload='auto';volume=1;playbackRate=1;paused=true;currentTime=0;calls=0;loads=0;
 private path='';onended:(()=>void)|null=null;onerror:(()=>void)|null=null;
 get src(){return this.path}set src(path:string){this.path=path;this.currentTime=0;this.loads++}
 play(){this.paused=false;this.calls++;return Promise.resolve()}
 pause(){this.paused=true}
}
const field=(map='grove',stage=1):MusicContext=>({map:'maps/'+map+'.webp',stage,boss:false,phase:'playing'});
function setup(){const audio=new AudioStub();return {audio,player:new Soundtrack(audio as unknown as HTMLAudioElement,path=>'/nova/'+path)}}
test('each campaign stage selects its attached track and bosses use the dedicated track',()=>{
 const starts=[0,1,2,5,9,14,19].map(stage=>stagePlaylist({...field(),stage})[0]);
 assert.deepEqual(starts,['stage01','stage02','stage03','stage06','stage10','stage15','stage20']);
 assert.equal(stagePlaylist({...field(),boss:true})[0],'bossBattle');
 assert.equal(new Set(Array.from({length:20},(_,stage)=>BGM[stagePlaylist({...field(),stage})[0]])).size,20);
});
test('stage and boss transitions change sources, volume and pause preserve the current position',()=>{
 const {audio,player}=setup();player.update(field(),1);
 assert.equal(audio.preload,'none');assert.equal(audio.src,'/nova/'+BGM.stage02);
 audio.currentTime=17;player.update(field(),.4);assert.equal(audio.currentTime,17);assert.equal(audio.loads,1);
 assert.equal(audio.volume,.09200000000000001);
 player.update({...field(),phase:'paused'},.4);assert.equal(audio.paused,true);assert.equal(audio.currentTime,17);
 player.update(field(),.4);assert.equal(audio.paused,false);assert.equal(audio.currentTime,17);
 player.update(field('glacier',2),.4);assert.equal(audio.src,'/nova/'+BGM.stage03);
 player.update({...field('glacier',2),boss:true},.4);
 assert.equal(audio.src,'/nova/'+BGM.stage03);
 assert.equal(audio.playbackRate,1);
 audio.onended!();
 assert.equal(audio.src,'/nova/'+BGM.bossBattle);
 assert.ok(audio.playbackRate>1);
});
test('ended rotates through the current playlist and does not keep playing when muted or hidden',()=>{
 const {audio,player}=setup();player.update(field('sanctuary',0),1);
 audio.onended!();assert.equal(audio.src,'/nova/'+BGM.stage01);
 player.update(field('sanctuary',0),0);assert.equal(audio.paused,true);
 const calls=audio.calls;audio.onended!();assert.equal(audio.calls,calls);
 player.update(field('sanctuary',0),1,true);assert.equal(audio.paused,true);
 player.update(field('sanctuary',0),1);assert.equal(audio.paused,false);
 player.update(null,1);assert.equal(audio.paused,true);
});
test('a failed music file falls back once per available track and stops without retry loops',()=>{
 const {audio,player}=setup();player.update(field(),1);
 audio.onerror!();assert.equal(audio.src,'/nova/'+BGM.woodland);
 audio.onerror!();assert.equal(audio.paused,true);
 const calls=audio.calls;audio.onerror!();assert.equal(audio.calls,calls);
 player.reset();player.update(field(),1);assert.equal(audio.src,'/nova/'+BGM.stage02);assert.equal(audio.paused,false);
});
