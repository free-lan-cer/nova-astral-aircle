import type Phaser from 'phaser';
import type {GameModel} from './sim.ts';
import type {RenderView} from './render-view.ts';

// Scenery and harmless wildlife never enter the combat model or consume its RNG.
export class SceneryView {
  private stage=-1;
  private props:Phaser.GameObjects.Image[]=[];
  private fauna:{image:Phaser.GameObjects.Image,x:number,y:number,speed:number}[]=[];
  constructor(private scene:Phaser.Scene){}
  clear(){this.stage=-1;for(const image of this.props)image.setVisible(false);for(const f of this.fauna)f.image.setVisible(false)}
  draw(m:GameModel,view:RenderView){
    const theme=Math.min(19,m.stageIndex);
    if(this.stage!==m.stageIndex){
      this.stage=m.stageIndex;
      let seed=98317+theme*317;
      const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      for(let i=0;i<24;i++){
        const v=this.props[i]??=this.scene.add.image(0,0,'stage-props').setDepth(.7).setAlpha(.62);
        let x=100+random()*(m.stage.width-200),y=100+random()*(m.stage.height-200);
        if(Math.hypot(x-m.stage.width/2,y-m.stage.height/2)<240)x=x<m.stage.width/2?150:m.stage.width-150;
        const size=96+random()*46;
        v.setTexture('stage-props',theme).setPosition(x,y).setDisplaySize(size,size);
      }
      for(let i=0;i<10;i++){
        const image=this.fauna[i]?.image??this.scene.add.image(0,0,'stage-fauna').setDepth(1).setAlpha(.65);
        const size=20+random()*10;
        image.setTexture('stage-fauna',theme).setDisplaySize(size,size);
        this.fauna[i]={image,x:80+random()*(m.stage.width-160),y:80+random()*(m.stage.height-160),speed:.35+random()*.35};
      }
    }
    for(const v of this.props)v.setVisible(view.contains(v.x,v.y,95));
    for(const [i,f] of this.fauna.entries()){
      const x=f.x+Math.sin(m.time*f.speed+i)*24,y=f.y+Math.cos(m.time*f.speed*.7+i)*15;
      const visible=view.contains(x,y,35);f.image.setVisible(visible);
      if(visible)f.image.setPosition(x,y).setFlipX(Math.cos(m.time*f.speed+i)<0).setRotation(Math.sin(m.time*2+i)*.08);
    }
  }
}
