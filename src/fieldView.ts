import type Phaser from 'phaser';
import { SPELLS } from './data.ts';
import { ITEMS } from './field.ts';
import type { GameModel, Garden } from './sim.ts';

type Graphics=Phaser.GameObjects.Graphics;
const {sin,cos,PI}=Math;

function vines(g:Graphics,bed:Garden){
  const {age,radius:r,evolved}=bed;
  const a=Math.min(1,(SPELLS.garden.duration-age)*4);
  const pulse=(1-age%SPELLS.garden.interval/SPELLS.garden.interval)*a;
  g.save().translateCanvas(bed.x,bed.y);
  g.fillStyle(0x062d25,.46*a).fillCircle(0,0,r)
    .lineStyle(3,0x74f69e,.75*a).strokeCircle(0,0,r);
  // Runners branch outward from the flower. Thorns rise on each damage pulse.
  for(let branch=0;branch<9;branch++){
    g.rotateCanvas(PI*2/9);
    let x=0,y=0;
    for(let i=1;i<=8;i++){
      const angle=.09*i+.19*sin(i*.87+branch*.68),d=r*i/8;
      const nx=d*cos(angle),ny=d*sin(angle);
      const side=i%2?1:-1,tip=ny+(10+14*pulse)*side;
      g.lineStyle(8,0x062b27,.95*a).lineBetween(x,y,nx,ny)
        .lineStyle(5,0x279059,.86*a).lineBetween(x,y,nx,ny)
        .lineStyle(1.5,0xa3ec83,.92*a).lineBetween(x,y-2,nx,ny-2)
        .fillStyle(evolved?0xe35a91:0x68c54d,.95*a).fillTriangle(nx-8,ny,nx+4,ny,nx-8,tip)
        .fillStyle(0xffedb2,.78*a).fillTriangle(nx-6,ny,nx-3,ny,nx-8,tip);
      if(i===6||i===3)g.fillStyle(0xffd8a3,pulse).fillCircle(nx-7,tip,3);
      x=nx;y=ny;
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
  draw(m:GameModel,g:Graphics){
    this.used=0;
    for(const garden of m.gardens){
      vines(g,garden);
      const alpha=Math.min(1,(SPELLS.garden.duration-garden.age)*4);
      this.image('garden',garden.x,garden.y,garden.evolved?84:54,2.1).setAlpha(alpha);
      for(let i=0;i<6;i++){
        const a=i*PI/3+.2,d=garden.radius*(i%2?.8:.58);
        const bloom=1+.18*sin(garden.age*12+i);
        this.image('garden',garden.x+d*cos(a),garden.y+d*sin(a),bloom*(garden.evolved?48:33),2.1)
          .setRotation(a).setAlpha(alpha*.94);
      }
    }
    for(const {kind,x,y} of m.field.items){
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
      const size=m.evolved.has('butterfly')?49:39;
      const flap=.52+.48*Math.abs(sin(m.time*17+b.remaining*.012));
      this.image('butterfly',b.x,b.y,size,3.3).setDisplaySize(size*flap,size)
        .setRotation(Math.atan2(b.vy,b.vx)+PI/2);
    }
    for(let i=this.used;i<this.sprites.length;i++)this.sprites[i].setVisible(false);
  }
}
