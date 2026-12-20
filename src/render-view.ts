import type {GameModel,FX} from './sim.ts';

// Cull drawing commands before Phaser tessellates Graphics paths. Image culling
// alone does not prevent off-screen paths in a shared Graphics object.
export class RenderView {
  private left=0;private top=0;private right=0;private bottom=0;
  sync(m:GameModel){
    const camera=m.camera;
    this.left=camera.x;this.top=camera.y;
    this.right=camera.x+m.viewWidth;this.bottom=camera.y+m.viewHeight;
  }
  contains(x:number,y:number,padding=100){
    return x+padding>=this.left&&x-padding<=this.right&&y+padding>=this.top&&y-padding<=this.bottom;
  }
  effect(f:FX){
    // Include the entire reach of beams, chains and expanding impact fragments.
    return this.contains(f.x,f.y,f.r*2.5+f.width+32);
  }
}
