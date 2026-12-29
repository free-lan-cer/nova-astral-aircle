import type {Vec} from './sim.ts';
import {BOSS_WARNING_SECONDS} from './data.ts';

export const SHOT_LIMIT=48;
export const CORE_RADIUS=6, ORB_RADIUS=8;
export const WINDUP=.65;
type Pattern='fan'|'ring'|'spiral';
type Shot=Vec & {vx:number;vy:number;life:number;turn?:number};
type Charge=Vec & {pattern:Pattern;angles:number[];left:number;speed:number;turn:number};

// All directions are fixed when the tell appears. The boss pauses during the tell.
export class Barrage {
  shots:Shot[]=[];
  charge?:Charge;
  private wait=.55;
  private round=0;

  // Open one firing window between successive ground attacks.
  afterBlast(){this.wait=.22}

  prepare(dt:number,boss:Vec,player:Vec,stage:number,hard:boolean,touch:boolean,pulse:number){
    const c=this.charge;
    if(c){
      c.left-=dt;
      if(c.left>0)return;
      for(const angle of c.angles){
        if(this.shots.length>=SHOT_LIMIT)break;
        this.shots.push({x:c.x,y:c.y,vx:Math.cos(angle)*c.speed,vy:Math.sin(angle)*c.speed,turn:c.turn,life:3.65});
      }
      this.charge=undefined;
      return;
    }
    this.wait-=dt;
    if(this.wait>0||pulse<BOSS_WARNING_SECONDS+WINDUP)return;
    const dx=player.x-boss.x,dy=player.y-boss.y;
    const d=Math.hypot(dx,dy);
    if(d<145||d>640)return;
    this.wait=Infinity;
    const round=this.round++;
    const pattern:Pattern=(['fan','ring','spiral'] as const)[(round+stage)%3];
    const aim=Math.atan2(dy,dx);
    const tier=Math.min(3,Math.floor(stage/5)+(hard?1:0));
    const angles:number[]=[];
    if(pattern==='fan'){
      const half=2+tier;
      const spread=Math.max(.29,Math.min(.42,76/d));
      for(let i=-half;i<=half;i++)angles.push(aim+i*spread);
    }else{
      // Leave a wider lane between two petals, alternating sides each cast.
      const count=(pattern==='ring'?12:10)+tier*2;
      const side=round%2===0?1:-1;
      for(let i=0;i<count;i++)if(i!==1)angles.push(aim+side*i*2*Math.PI/count);
    }
    const speed=(206+stage*3+(hard?14:0))*(touch?.88:1);
    this.charge={x:boss.x,y:boss.y,pattern,angles,left:WINDUP,speed,
      turn:pattern==='spiral'?(round%2===0?.48:-.48):0};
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
