import type {Vec} from './sim.ts';
import {BOSS_WARNING_SECONDS} from './data.ts';

export const SHOT_LIMIT=48;
export const CORE_RADIUS=6, ORB_RADIUS=8;
export const WINDUP=.95;
type Shot=Vec & {vx:number;vy:number;life:number;turn?:number;style?:'star'|'orb'|'crystal';color?:number};
type Charge={pattern:'rain'|'slant'|'wave';lanes:Shot[];left:number};

// The warning fixes the launch line in world space. Moving the camera cannot
// steer a shot toward Lyra or bring the marked lane along with her.
export class Barrage {
  shots:Shot[]=[];
  charge?:Charge;
  private wait=10;
  private round=0;
  private seed:number;
  constructor(seed=73189){this.seed=seed>>>0}
  private random(){
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }

  prepare(dt:number,camera:Vec,w:number,h:number,player:Vec,stage:number,touch:boolean,boss:boolean,groundPulse:number){
    const c=this.charge;
    if(c){
      c.left-=dt;
      // Hold a visible warning just before a ground strike. The release waits
      // until the blast resolves, leaving travel time to react to the wave.
      c.left=Math.max(0,c.left);
      if(c.left>0||groundPulse<.45)return;
      {
        for(const s of c.lanes){
          if(this.shots.length>=SHOT_LIMIT)break;
          if(Math.hypot(s.x-player.x,s.y-player.y)>135)this.shots.push(s);
        }
      }
      this.charge=undefined;
      return;
    }
    this.wait-=dt;
    if(this.wait>0||groundPulse<.6)return;
    const n=this.round++,level=Math.min(stage,19);
    this.wait=(7.6-.26*level)*(boss?1.05:1)*(touch?1.18:1)
      *(.92+this.random()*.16);
    const pattern=(['rain','slant','wave'] as const)[Math.floor(this.random()*3)];
    // Prefer the longer edge. Never start a wave right under the player.
    const edges=[0,1,2,3]; // top, right, bottom, left
    const distances=[player.y-camera.y,camera.x+w-player.x,camera.y+h-player.y,player.x-camera.x];
    const preferred=Math.floor(this.random()*4);
    const side=edges.map(i=>(preferred+i)%4).find(i=>distances[i]>Math.min(235,Math.min(w,h)*.43))??preferred;
    const vertical=side%2===0,span=vertical?w:h,depth=vertical?h:w;
    const dir=side===0||side===3?1:-1;
    const count=Math.min(6+Math.floor(level*.74),Math.max(4,Math.floor(span/(touch?67:53))));
    const step=span/count,along=vertical?player.x-camera.x:player.y-camera.y;
    const near=Math.min(count-1,Math.max(0,Math.floor(along/step)));
    const opening=near===0?1:near===count-1?near-1:near+(this.random()<.5?1:-1);
    const opening2=opening<count-1?opening+1:opening-1;
    const speed=(176+level*3.2)*(touch?.88:1);
    // One shared turn direction per wave makes curved crystals readable.
    const waveOffset=(this.random()-.5)*.20;
    const bendSign=this.random()<.5?-1:1;
    const lanes:Shot[]=[];
    for(let i=0;i<count;i++){
      if(i===opening||(level>=10&&i===opening2))continue;
      const pos=(i+.5+(this.random()-.5)*.34)*step;
      const start=dir===1?20:depth-20;
      const tilt=pattern==='slant'?(n%2?1:-1)*.16:0;
      const baseAngle=Math.atan2(vertical?dir:tilt,vertical?tilt:dir);
      // A wave has one seeded heading and a gentle ordered fan.
      const angle=baseAngle+waveOffset+(i-(count-1)/2)/count*.1;
      const crystal=(i+n+stage)%4===1;
      lanes.push({
        x:camera.x+(vertical?pos:start),y:camera.y+(vertical?start:pos),
        style:(i+n+stage)%4===0?'orb':(i+n+stage)%4===1?'crystal':'star',
        color:[0x64e7ff,0xff8ad8,0xffd76b,0xac9bff,0x87ffbb][Math.floor(this.random()*5)],
        vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),
        life:Math.min(9,(depth+140)/speed),
        turn:crystal?bendSign*.08:0
      });
    }
    this.charge={pattern,lanes,left:WINDUP};
  }

  move(dt:number,from:Vec,to:Vec){
    let hit=false,keep=0;
    for(const s of this.shots){
      s.life-=dt;
      if(s.life<=0)continue;
      if(s.turn){
        const a=s.turn*dt,x=s.vx,y=s.vy;
        s.vx=x*Math.cos(a)-y*Math.sin(a);
        s.vy=x*Math.sin(a)+y*Math.cos(a);
      }
      // Sweep in player space so crossing paths cannot tunnel on slow frames.
      const x=s.x-from.x,y=s.y-from.y;
      s.x+=s.vx*dt;s.y+=s.vy*dt;
      const dx=s.x-to.x-x,dy=s.y-to.y-y;
      const t=Math.min(1,Math.max(0,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
      if((x+t*dx)**2+(y+t*dy)**2<=(CORE_RADIUS+ORB_RADIUS)**2){hit=true;continue}
      this.shots[keep++]=s;
    }
    this.shots.length=keep;
    return hit;
  }
}
