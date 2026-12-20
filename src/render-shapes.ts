import type Phaser from 'phaser';

// Phaser samples even a tiny Graphics.arc with 100 segments. Match tessellation
// to the arc's visible length instead, retaining smooth curves at this scale.
export function strokeArc(g:Phaser.GameObjects.Graphics,x:number,y:number,r:number,start:number,end:number){
  const segments=Math.max(1,Math.min(64,Math.ceil(Math.abs(end-start)*r/8)));
  g.beginPath().moveTo(x+Math.cos(start)*r,y+Math.sin(start)*r);
  for(let i=1;i<=segments;i++){
    const angle=start+(end-start)*i/segments;
    g.lineTo(x+Math.cos(angle)*r,y+Math.sin(angle)*r);
  }
  return g.strokePath();
}
