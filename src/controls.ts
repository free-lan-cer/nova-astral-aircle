const turn=Math.PI/4;
export const ULTIMATE_KEYS=['Y','U','I','O','P','G','H','J','K','L'] as const;
export function dragHeading(dx:number,dy:number,previous:number){
  const angle=Math.atan2(dy,dx);
  const delta=Math.atan2(Math.sin(angle-previous*turn),Math.cos(angle-previous*turn));
  return Math.abs(delta)<=Math.PI/8+.12?previous:(Math.round(angle/turn)+8)%8;
}
export class KeyboardMovement {
  private facing=2;
  private pending=-1;
  private pendingAt=0;
  reset(){this.facing=2;this.pending=-1}
  read(x:number,y:number,now:number){
    if(!x&&!y){this.pending=-1;return {x,y,facing:this.facing}}
    const candidate=(Math.round(Math.atan2(y,x)/turn)+8)%8;
    const previousX=Math.round(Math.cos(this.facing*turn)),previousY=Math.round(Math.sin(this.facing*turn));
    const releasingDiagonal=this.facing%2===1&&(!x||!y)&&(!x||x===previousX)&&(!y||y===previousY);
    if(releasingDiagonal){
      if(this.pending!==candidate){this.pending=candidate;this.pendingAt=now}
      if(now-this.pendingAt<75)return {x,y,facing:this.facing};
    }
    this.facing=candidate;this.pending=-1;
    return {x,y,facing:this.facing};
  }
}
// Keep movement on the left so the right hand can cast without starting an edge swipe.
export function dragControl(surface:HTMLElement,enabled:()=>boolean){
  const ring=document.createElement('div'),knob=document.createElement('i');
  ring.id='stick';ring.hidden=true;ring.append(knob);surface.after(ring);
  let pointer:number|null=null,x=0,y=0;
  const input={x:0,y:0,facing:2};
  function reset(){
    input.x=input.y=0;
    ring.hidden=true;
    const id=pointer;pointer=null;
    if(id!==null&&surface.hasPointerCapture(id))surface.releasePointerCapture(id);
  }
  function move(e:PointerEvent){
    if(e.pointerId!==pointer)return;
    const dx=e.clientX-x,dy=e.clientY-y,d=Math.hypot(dx,dy);
    if(d>=8){
      input.facing=input.x||input.y?dragHeading(dx,dy,input.facing):(Math.round(Math.atan2(dy,dx)/turn)+8)%8;
    }
    input.x=d<8?0:Math.round(Math.cos(input.facing*turn));
    input.y=d<8?0:Math.round(Math.sin(input.facing*turn));
    const scale=Math.min(1,39/(d||1));
    x=e.clientX-dx*scale;y=e.clientY-dy*scale;
    ring.style.left=x+'px';ring.style.top=y+'px';
    knob.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';
  }
  surface.addEventListener('pointerdown',e=>{
    if(pointer!==null||!enabled()||e.button!==0)return;
    if(e.pointerType==='touch'){
      const rect=surface.getBoundingClientRect();
      if(e.clientX<rect.left+24||e.clientX>rect.left+rect.width*.58||e.clientY<rect.top+24)return;
    }
    pointer=e.pointerId;surface.setPointerCapture(pointer);
    x=e.clientX;y=e.clientY;ring.hidden=false;
    move(e);
  });
  surface.addEventListener('pointermove',move);
  for(const event of ['pointerup','pointercancel','lostpointercapture'] as const){
    surface.addEventListener(event,e=>{if(e.pointerId===pointer)reset()});
  }
  return {input,reset};
}
