import type Phaser from 'phaser';
import { SPELLS } from './data.ts';
import { ITEMS } from './field.ts';
import type { GameModel, Garden } from './sim.ts';
import type {RenderView} from './render-view.ts';

type Graphics=Phaser.GameObjects.Graphics;
const {sin,cos,PI}=Math;

function frostField(g:Graphics,field:Garden){
  const {age,radius,evolved}=field;
  const pulse=1-age%SPELLS.garden.interval/SPELLS.garden.interval;
  const glow=.5+.5*sin(age*2.4);
  g.save().translateCanvas(field.x,field.y);
  g.fillStyle(0x58b8de,.035).fillCircle(0,0,radius*.94);
  g.fillStyle(0xc4f6ff,.018).fillCircle(0,0,radius*.72);
  g.lineStyle(6,0x12374e,.3).strokeCircle(0,0,radius*.96);
  g.lineStyle(2.5,0x8ce4fa,.5+glow*.12).strokeCircle(0,0,radius*.96);
  g.lineStyle(1,0xd8fbff,.26).strokeCircle(0,0,radius*.88);
  g.lineStyle(1,0x8ee3ff,.18).strokeCircle(0,0,radius*.69);
  g.lineStyle(2,0xe8fcff,.09+pulse*.28).strokeCircle(0,0,radius*(.78+pulse*.17));

  const spokes=evolved?8:6;
  for(let i=0;i<spokes;i++){
    const angle=i*PI*2/spokes+age*.075;
    const x=cos(angle)*radius*.8,y=sin(angle)*radius*.8;
    g.save().translateCanvas(x,y).rotateCanvas(angle+PI/2);
    g.lineStyle(1.5,0xb7f2ff,.46).lineBetween(0,-radius*.15,0,radius*.15);
    g.lineStyle(1,0xe9fdff,.45).lineBetween(-radius*.075,-radius*.065,radius*.075,radius*.065)
      .lineBetween(radius*.075,-radius*.065,-radius*.075,radius*.065);
    g.fillStyle(0x4bafd6,.2).fillTriangle(0,-radius*.15,radius*.035,0,0,radius*.15);
    g.fillStyle(0xe2fbff,.68).fillTriangle(0,-radius*.13,-radius*.025,0,0,radius*.13);
    g.restore();
  }

  const flecks=evolved?16:12;
  for(let i=0;i<flecks;i++){
    const angle=i*PI*2/flecks-age*.14;
    const distance=radius*(.57+.14*sin(age*.9+i*2.3));
    const x=cos(angle)*distance,y=sin(angle)*distance;
    const twinkle=.22+.35*(.5+.5*sin(age*3+i*2.7));
    g.lineStyle(1,0xc9f7ff,twinkle).lineBetween(x-3,y,x+3,y).lineBetween(x,y-3,x,y+3);
  }
  if(evolved){
    g.lineStyle(1,0xc8f7ff,.22+glow*.15).strokeCircle(0,0,radius*.51);
    for(let i=0;i<4;i++){
      const angle=i*PI/2-age*.12,x=cos(angle)*radius*.51,y=sin(angle)*radius*.51;
      g.fillStyle(0xd8faff,.45).fillCircle(x,y,2);
    }
  }
  g.restore();
}

export class FieldView {
  private sprites:Phaser.GameObjects.Image[]=[];
  private used=0;
  private scene:Phaser.Scene;
  constructor(scene:Phaser.Scene){this.scene=scene}
  private image(name:string,x:number,y:number,size:number,depth:number){
    const v=this.sprites[this.used]??=this.scene.add.image(x,y,name);
    this.used++;
    if(v.texture.key!==name)v.setTexture(name);
    return v.setVisible(true).setPosition(x,y).setRotation(0).setDepth(depth).setDisplaySize(size,size).setAlpha(1);
  }
  clear(){
    for(const v of this.sprites)v.setVisible(false);
  }
  draw(m:GameModel,g:Graphics,view:RenderView){
    this.used=0;
    for(const field of m.gardens)frostField(g,field);
    for(const {kind,x,y} of m.field.items){
      if(!view.contains(x,y,64))continue;
      const c=ITEMS[kind].color,h=sin(m.time*3+x)*3;
      g.fillStyle(0x011428,.68).fillEllipse(x,y+13,53,18)
        .lineStyle(2,c,.85).strokeEllipse(x,y+13,49,16)
        .fillStyle(c,.16).fillCircle(x,y-6,26+h)
        .fillStyle(c,.92).fillTriangle(x-4,y-30+h,x+4,y-30+h,x,y-24+h);
      this.image(kind,x,y-6+h,38,2.8);
    }
    const p=m.player,buffs=m.field.buffs;
    if(buffs.ward>0)g.lineStyle(3,0x98ceff,.92).strokeCircle(p.x,p.y,47)
      .fillStyle(0x3eabff,.16).fillCircle(p.x,p.y,47);
    for(const b of m.bullets){
      if(b.spell!=='butterfly')continue;
      if(!view.contains(b.x,b.y,60))continue;
      const size=m.evolved.has('butterfly')?64:52;
      const flap=.52+.48*Math.abs(sin(m.time*17+b.remaining*.012));
      this.image('forge-butterfly',b.x,b.y,size,3.3).setDisplaySize(size*flap,size)
        .setRotation(Math.atan2(b.vy,b.vx)+PI/2);
    }
    for(let i=this.used;i<this.sprites.length;i++)this.sprites[i].setVisible(false);
  }
}
