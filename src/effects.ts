import type Phaser from 'phaser';
import { SPELLS } from './data.ts';
import type { GameModel, Vec } from './sim.ts';
import {CORE_RADIUS,ORB_RADIUS,WINDUP} from './barrage.ts';
import { blastRadius, METEOR_FLIGHT, type Ultimate } from './ultimates.ts';
import type {RenderView} from './render-view.ts';
import {strokeArc} from './render-shapes.ts';

type Graphics=Phaser.GameObjects.Graphics;
const {cos,sin,PI}=Math;
const tau=2*PI;
function flare(g:Graphics,x:number,y:number,size:number,c:number,a:number){
  g.fillStyle(c,a*.25).fillEllipse(x,y,size*1.5,size*1.5,12);
  for(const d of [-1,1]){
    g.fillStyle(c,a).fillTriangle(x-2,y,x+2,y,x,y+size*d)
      .fillTriangle(x,y-2,x,y+2,x+size*d*.72,y);
  }
  const core=size*.21;
  g.fillStyle(0xffffff,a).fillTriangle(x-core,y,x,y-core,x+core,y).fillTriangle(x-core,y,x,y+core,x+core,y);
}

// Bright cores and tapering, offset wakes remain aligned with the velocity on return.
export function trails(g:Graphics,m:GameModel,view:RenderView){
  for(const b of m.bullets){
    if(!view.contains(b.x,b.y,180))continue;
    if(b.spell==='butterfly'){
      g.save().translateCanvas(b.x,b.y).rotateCanvas(Math.atan2(b.vy,b.vx));
      for(const side of [-1,1])for(let i=1;i<=6;i++){
        const y=side*(6+5*sin(m.time*16-i*.75));
        flare(g,-i*10,y,8-i,side>0?0xff98ee:0xc09cff,1-i*.12);
      }
      g.restore();
      continue;
    }
    if(b.spell==='blade'){
      g.save().translateCanvas(b.x,b.y).rotateCanvas(Math.atan2(b.vy,b.vx));
      g.fillStyle(0xffce65,.34).fillTriangle(-60,-9,-60,9,-156,0);
      g.fillStyle(0xfffaeb,.72).fillTriangle(-73,-3,-73,3,-129,0);
      for(let i=0;i<5;i++)flare(g,-63-20*i,16*sin(i*3+m.time*20),6-i,0xffdf99,.84);
      g.restore();
      continue;
    }
    const c=SPELLS[b.spell].color,fire=b.spell==='flare'||b.spell==='sunwheel';
    const size=fire?16:b.spell==='frost'?8:10;
    const t=m.time*(fire?19:12);
    g.save().translateCanvas(b.x,b.y).rotateCanvas(Math.atan2(b.vy,b.vx));
    // The pooled glow sprite supplies the halo; keep the wake directional.
    g.fillStyle(c,.18).fillTriangle(-size*5,0,0,-size,0,size);
    for(let i=0;i<(fire?9:4);i++){
      const j=i*2.4+t,tail=size*(4+2*sin(j)),shift=size*cos(j);
      const col=fire?(i%2?0xff6438:0xffc65f):i%2?c:0xd6ffff;
      g.fillStyle(col,.48).fillTriangle(0,shift,0,shift+4,-tail,shift*1.5);
      const dot=1.2+i%3;
      g.fillStyle(col,.85).fillRect(-tail-dot,shift*1.5-dot,dot*2,dot*2);
    }
    if(b.spell==='sunwheel'){
      for(let i=0;i<4;i++){
        const a=m.time*19+i*PI/2;
        strokeArc(g.lineStyle(5,0xff8933,.78),0,0,31,a,a+1.15);
        flare(g,31*cos(a),31*sin(a),7,0xffef91,.95);
      }
    }else if(b.spell==='star'){
      flare(g,-22,0,12+4*sin(t),0xbaffff,1);
      flare(g,-48,0,6,c,.9);
    }else if(b.spell==='frost'){
      for(const d of [-1,1])g.fillStyle(0xcefbff,.85).fillTriangle(-25,13*d,-20,9*d,-7,11*d);
    }
    g.restore();
  }
  for(const b of m.blades){
    g.save().translateCanvas(m.player.x,m.player.y).rotateCanvas(b.angle);
    for(let i=0;i<12;i++){
      const a=-i*.105,d=m.spellGrowth('orbit').range+11*sin(i*.52);
      strokeArc(g.lineStyle(10-i*.8,i%2?0xffffd9:0xffb849,.65-i*.05),0,0,d,a-.115,a);
      if(i%3===0)flare(g,d*cos(a),d*sin(a),9-i*.5,0xffedbe,.9);
    }
    g.restore();
  }
  for(const f of m.fx){
    if(!view.effect(f))continue;
    const a=f.life/f.maxLife;
    if(f.kind==='chain'){
      const target={x:f.x+cos(f.angle)*f.r,y:f.y+sin(f.angle)*f.r};
      bolt(g,f,target,m.time+f.width*.17,a);
    }else if(f.kind==='beam'){
      g.save().translateCanvas(f.x,f.y).rotateCanvas(f.angle);
      const colors=[0xff70b1,0xffc775,0xffff94,0x75ffdf,0x80caff,0xd1a5ff];
      colors.forEach((c,i)=>{
        const y=(i-2.5)*6*a;
        g.fillStyle(c,a*.76).fillTriangle(0,0,f.r,y-4,f.r,y+4);
        flare(g,f.r*((i+1-a)/6),y,14,c,a);
      });
      g.restore();
    }else if(f.kind==='rift'){
      g.save().translateCanvas(f.x,f.y).rotateCanvas(f.angle);
      for(let i=0;i<24;i++){
        const d=f.width*a*(i%2?1:-1),x=f.r*i/24,y=d*(.65+.32*cos(i*5));
        g.fillStyle(0x461d78,a).fillTriangle(x,y,x+10,y+7,x+19,y*.6)
          .fillStyle(0xe3b4ff,a).fillTriangle(x,y,x+12,y-3,x+19,y*.6);
        g.lineStyle(1.5,0xbc8cff,a).lineBetween(x+5,d,x+18,y*.48);
      }
      g.restore();
    }else if(f.kind==='burst'&&f.color===SPELLS.flare.color){
      explosion(g,f,f.r,a);
    }
  }
}

function explosion(g:Graphics,p:Vec,r:number,a:number){
  g.save().translateCanvas(p.x,p.y);
  g.fillStyle(0xff5e17,.32*a).fillCircle(0,0,r);
  g.fillStyle(0xffdb85,.6*a).fillCircle(0,0,r*a*.7);
  for(let i=0;i<16;i++){
    g.rotateCanvas(tau/16);
    const x=r*(1-a*.76),end=x+r*a*(.7+.24*sin(i*5));
    g.fillStyle(i%2?0xff6729:0xffcd52,a).fillTriangle(x*.55,-10,x,9,end,0);
    g.fillStyle(0xffefb0,a).fillCircle(end,4,3*a);
  }
  g.restore();
}

function bolt(g:Graphics,from:Vec,to:Vec,t:number,a:number){
  const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy);
  g.save().translateCanvas(from.x,from.y).rotateCanvas(Math.atan2(dy,dx));
  const n=Math.max(4,Math.ceil(len/22));
  let y=0;
  for(let i=1;i<=n;i++){
    const x=(i-1)*len/n,ny=i===n?0:sin(i*17+Math.floor(t*21))*15;
    g.lineStyle(18,0x625bff,a*.5).lineBetween(x,y,x+len/n,ny)
      .lineStyle(7,0x80bcff,a).lineBetween(x,y,x+len/n,ny)
      .lineStyle(3,0xfcffff,a).lineBetween(x,y,x+len/n,ny);
    if(i%3===0)g.lineStyle(2,0x9dedff,a).lineBetween(x,y,x+26,y*3);
    y=ny;
  }
  g.restore();
  flare(g,to.x,to.y,36,0x98faff,a);
}

// Shared trajectory for the rock sprite, flame wake and landing circle.
export function meteorPose(u:Ultimate,s:Vec){
  const progress=Math.max(0,Math.min(1,u.strikeAge/METEOR_FLIGHT));
  const angle=.5+.22*sin(u.nextPulse*9);
  const height=420*(1-progress**1.6);
  const decay=Math.max(0,1-(u.strikeAge-METEOR_FLIGHT)/(u.spec.interval-METEOR_FLIGHT));
  return {x:s.x+height*sin(angle),y:s.y-height*cos(angle),angle,progress,fade:Math.min(1,decay)};
}

function meteor(g:Graphics,u:Ultimate,s:Vec){
  const {x,y,angle,progress,fade}=meteorPose(u,s);
  if(progress<1){
    g.lineStyle(3,0xffc15b,.74).strokeCircle(s.x,s.y,blastRadius)
      .lineStyle(2,0xffebbc,.86).strokeCircle(s.x,s.y,blastRadius*(1-progress));
    g.save().translateCanvas(x,y).rotateCanvas(angle);
    for(let i=0;i<10;i++){
      const d=40+160*((u.age*3+i*.37)%1);
      const offset=sin(i*9)*(48+d*.13);
      g.lineStyle(3,0xffb242,.8).lineBetween(offset,-d,offset*1.1,-d-12);
    }
    g.fillStyle(0xff8c26,.8).fillCircle(0,0,52).fillStyle(0xffed95,1).fillCircle(0,0,47);
    g.restore();
  }else{
    const r=blastRadius*(1-fade**3);
    g.lineStyle(3+7*fade,0xffdf93,fade).strokeCircle(s.x,s.y,r);
    for(let i=0;i<14;i++){
      const theta=i*tau/14+u.nextPulse;
      const d=r*(.75+.32*sin(i*14));
      const dx=cos(theta),dy=sin(theta);
      g.lineStyle(2+4*fade,i%2?0xf75514:0xffde73,fade)
        .lineBetween(s.x+d*dx,s.y+d*dy,s.x+(d+42*fade)*dx,s.y+(d+42*fade)*dy);
    }
    flare(g,s.x,s.y,76*fade,0xffb031,fade);
  }
}

export function drawBarrage(g:Graphics,m:GameModel,view:RenderView){
  const {charge,shots}=m.barrage;
  if(charge){
    const progress=1-charge.left/WINDUP;
    for(const s of charge.lanes){
      g.save().translateCanvas(s.x,s.y).rotateCanvas(Math.atan2(s.vy,s.vx));
      g.lineStyle(4,0x420e34,.9).lineBetween(0,0,55,0)
        .lineStyle(2,0xffabc3,1).lineBetween(0,0,55,0);
      if(s.turn){
        const bend=Math.sign(s.turn);
        g.lineStyle(3,0x31213e,.9).lineBetween(48,0,63,11*bend)
          .lineStyle(2,0x9eefff,1).lineBetween(48,0,63,11*bend)
          .fillStyle(0x9eefff,1).fillCircle(63,11*bend,3);
      }
      const d=16+36*progress;
      g.fillStyle(0xff3666,1).fillTriangle(d+9,0,d-4,7,d-4,-7);
      g.lineStyle(2,0xffd6d4,1).strokeCircle(0,0,13-6*progress);
      g.restore();
    }
  }
  for(const s of shots){
    const {x,y}=s;
    if(!view.contains(x,y,35))continue;
    const star=s.style==='star'||s.style==='crystal',color=star?(s.color??0x64e7ff):0xff476b;
    g.lineStyle(star?3:5,color,.38).lineBetween(x,y,x-s.vx*.075,y-s.vy*.075);
    if(star){
      // The white centre is inside the unchanged circular hitbox.
      g.fillStyle(0x203149,.8).fillCircle(x,y,6)
        .fillStyle(0xffffff,1).fillCircle(x,y,3);
    }else{
      g.fillStyle(0x5e092c,.32).fillCircle(x,y,ORB_RADIUS+5)
        .fillStyle(0x8e103c,.95).fillCircle(x,y,ORB_RADIUS+1)
        .fillStyle(0xff5279,1).fillCircle(x,y,ORB_RADIUS-1)
        .fillStyle(0xffe7de,1).fillCircle(x-1,y-1,3);
    }
  }
  if(charge||shots.length){
    const {x,y}=m.player;
    g.fillStyle(0x071627,1).fillCircle(x,y,CORE_RADIUS+2)
      .fillStyle(0x5af9ff,1).fillCircle(x,y,CORE_RADIUS)
      .fillStyle(0xffffff,1).fillCircle(x,y,3);
  }
}

export function drawUltimate(g:Graphics,u:Ultimate){
  const {radius:r,interval,duration}=u.spec,t=u.age,p=u.center;
  const a=Math.min(1,(duration-t)*3),pulse=Math.max(0,(u.nextPulse-t)/interval);
  if(u.id==='blade')return;
  if(u.id==='storm'||u.id==='meteor'){
    let from=p;
    for(const s of u.strikes){
      if(u.id==='storm')bolt(g,from,s,t,pulse);
      else meteor(g,u,s);
      from=s;
    }
    if(!u.strikes.length)flare(g,p.x,p.y-56,15+6*cos(t*9),u.id==='storm'?0xadcaff:0xffb464,a);
    return;
  }
  g.save().translateCanvas(p.x,p.y);
  if(u.id==='void'){
    g.fillStyle(0x180837,.32*a).fillCircle(0,0,r);
    for(let j=0;j<6;j++){
      g.rotateCanvas(tau/6);
      for(let i=1;i<=24;i++){
        const d=r*i/24,theta=t*2.7-i*.095,last=theta+.095;
        g.lineStyle(18-i*.65,j%2?0x985bff:0x84c9ff,a*(1-i/26)*.78)
          .lineBetween((d-r/24)*cos(last),(d-r/24)*sin(last),d*cos(theta),d*sin(theta));
        if(i%6===0)flare(g,d*cos(theta),d*sin(theta),9,0xe0c8ff,a);
      }
    }
    const core=56+pulse*8;
    g.lineStyle(20,0xa066ff,a*.6).strokeCircle(0,0,core)
      .lineStyle(5,0xffddff,a).strokeCircle(0,0,core)
      .fillStyle(0x09031b,a).fillCircle(0,0,core-2)
      .rotateCanvas(-.36).lineStyle(4,0xe7bbff,a).strokeEllipse(0,0,228,34);
  }else if(u.id==='dawn'){
    const wave=r*(1-pulse**2);
    g.lineStyle(3+12*pulse,0xff974c,a*pulse).strokeCircle(0,0,wave)
      .lineStyle(3,0xfff3d5,a*pulse).strokeCircle(0,0,wave*.94);
    for(let i=0;i<24;i++){
      g.rotateCanvas(tau/24);
      const tip=wave+(i%2?42:85)*pulse;
      g.fillStyle(0xffcf71,a*pulse*.66).fillTriangle(wave*.7,-5,wave*.7,5,tip,0);
      if(i%2===0)flare(g,wave,0,19*pulse,0xffe998,a*pulse);
    }
  }else if(u.id==='harvest'){
    // Wisps spiral inward as the healing pulse returns to the caster.
    for(let i=0;i<12;i++){
      const angle=t*1.5+i*tau/12;
      const d=36+(r-36)*((pulse+(i%2)*.5)%1);
      strokeArc(g.lineStyle(2,0x69ffcb,a*.57),0,0,d,angle-.31,angle);
      flare(g,d*cos(angle),d*sin(angle),10+8*pulse,0xbbffbc,a);
    }
  }else if(u.id==='bastion'){
    const side=r*Math.tan(PI/10),d=r*cos(PI/10);
    g.rotateCanvas(t*.23);
    for(let i=0;i<10;i++){
      g.rotateCanvas(tau/10);
      const w=side*.84,h=23+14*pulse;
      g.fillStyle(0x429dff,.17*a).fillTriangle(d,-w,d,w,d-h*2,0);
      g.lineStyle(4,0x88ccff,.85*a).lineBetween(d,-w,d,w)
        .lineStyle(2,0xdfffff,a).lineBetween(d,-w,d-h,0).lineBetween(d-h,0,d,w);
      g.fillStyle(0xcaffff,a).fillTriangle(d+12,0,d-5,-8,d-5,8);
      flare(g,d,0,11+7*pulse,0x9af4ff,a);
    }
  }else if(u.id==='endstar'){
    g.rotateCanvas(-t*.42);
    for(let i=0;i<8;i++){
      g.rotateCanvas(PI/4);
      const tip=r*(1-pulse*.7),w=6+pulse*16;
      g.fillStyle(0xa723b7,.28*a).fillTriangle(45,-w*2,45,w*2,tip,0)
        .fillStyle(0xffbbef,.84*a*pulse).fillTriangle(60,-w,60,w,tip,0);
      flare(g,tip,0,26,0xff82c6,pulse*a);
    }
  }else if(u.id==='sun'){
    g.fillStyle(0xff6721,.12*a).fillCircle(0,0,r);
    g.rotateCanvas(t*1.6);
    for(let i=0;i<48;i++){
      g.rotateCanvas(tau/48);
      const d=r*(.73+.13*sin(i*3+t*11));
      g.fillStyle(0xff541d,.65*a).fillTriangle(d,-44,r,0,d-38,52)
        .fillStyle(0xffce59,.93*a).fillTriangle(d-15,-35,d+11,0,d-33,64);
      if(i%4===0)flare(g,d,0,14,0xffef94,a);
    }
    g.lineStyle(3,0xffed8c,a).strokeCircle(0,0,57+pulse*14);
  }else{
    g.fillStyle(0x61ceff,.15*a).fillCircle(0,0,r);
    g.lineStyle(3,0xbffaff,.7*a).strokeCircle(0,0,r);
    g.rotateCanvas(t*.16);
    for(let i=0;i<6;i++){
      g.rotateCanvas(PI/3);
      g.lineStyle(4,0x9adeff,a*.48).lineBetween(45,0,r,0);
      for(const sign of [-1,1])for(let j=1;j<4;j++){
        const d=j*r/4,x=d+49,y=sign*64;
        g.lineStyle(3,0xbbfaff,.5*a).lineBetween(d,0,x,y);
        const h=15+13*sin(j*7+i*3+t*6);
        g.fillStyle(0x74caff,a).fillTriangle(x-8,y,x+8,y,x,y-h)
          .fillStyle(0xeaffff,a).fillTriangle(x-8,y,x,y+13,x,y-h);
      }
      flare(g,r,0,21,0xcfffff,a);
    }
  }
  g.restore();
}
