// A relative stick lets either thumb start anywhere and change direction at the screen edge.
export function dragControl(surface:HTMLElement,enabled:()=>boolean){
  const ring=document.createElement('div'),knob=document.createElement('i');
  ring.id='stick';ring.hidden=true;ring.append(knob);surface.after(ring);
  let pointer:number|null=null,x=0,y=0;
  const input={x:0,y:0};
  function reset(){
    input.x=input.y=0;
    ring.hidden=true;
    const id=pointer;pointer=null;
    if(id!==null&&surface.hasPointerCapture(id))surface.releasePointerCapture(id);
  }
  function move(e:PointerEvent){
    if(e.pointerId!==pointer)return;
    const dx=e.clientX-x,dy=e.clientY-y,d=Math.hypot(dx,dy);
    const angle=Math.round(Math.atan2(dy,dx)*4/Math.PI)*Math.PI/4;
    input.x=d<8?0:Math.round(Math.cos(angle));
    input.y=d<8?0:Math.round(Math.sin(angle));
    const scale=Math.min(1,39/(d||1));
    x=e.clientX-dx*scale;y=e.clientY-dy*scale;
    ring.style.left=x+'px';ring.style.top=y+'px';
    knob.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';
  }
  surface.addEventListener('pointerdown',e=>{
    if(pointer!==null||!enabled()||e.button!==0)return;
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
