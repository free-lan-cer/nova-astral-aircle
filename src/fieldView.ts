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
  g.save().translateCanvas(field.x,field.y);
  g.fillStyle(0x9ee8ff,.025).fillCircle(0,0,radius);
  g.lineStyle(1,0x8ed9ee,.25).strokeCircle(0,0,radius);
  g.lineStyle(1.5,0xe0fbff,pulse*.28).strokeCircle(0,0,radius*(1-pulse*.12));
  const count=evolved?12:8;
  for(let i=0;i<count;i++){
    const angle=i*PI*2/count;
    const shimmer=.4+.2*sin(age*2+i*2.1);
    const size=6+(evolved?3:0)+pulse*2;
    const x=cos(angle)*radius*.82,y=sin(angle)*radius*.82;
    g.fillStyle(0x86cfe8,shimmer).fillTriangle(x-3,y,x+3,y,x,y-size);
    g.fillStyle(0xe5fcff,shimmer+.15).fillTriangle(x-2,y,x,y+4,x,y-size);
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
      const size=m.evolved.has('butterfly')?49:39;
      const flap=.52+.48*Math.abs(sin(m.time*17+b.remaining*.012));
      this.image('butterfly',b.x,b.y,size,3.3).setDisplaySize(size*flap,size)
        .setRotation(Math.atan2(b.vy,b.vx)+PI/2);
    }
    for(let i=this.used;i<this.sprites.length;i++)this.sprites[i].setVisible(false);
  }
}
