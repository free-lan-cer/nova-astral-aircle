// Technical atlas preparation from the VARCO source sheets: remove backing,
// trim each reviewed cell and bake four small footfall poses for mobile rendering.
import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const layouts={
 mobs:{columns:6,rows:4,size:192,walk:true,cells:[0,1,2,3,5,6,7,10,9,11,12,13,15,16,17,18,20,14,21,22]},
 bosses:{columns:6,rows:4,size:192,walk:true,cells:[0,1,2,4,5,6,8,9,10,11,7,13,14,15,16,12,19,20,21,22]},
 props:{columns:5,rows:4,size:160,walk:false,cells:[0,1,2,3,4,5,6,7,8,13,10,11,12,9,14,15,16,17,18,19]},
 fauna:{columns:7,rows:4,size:96,walk:false,cells:[0,1,3,4,6,7,9,10,12,13,14,16,17,18,20,22,23,24,25,26]}
};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const walkOnly=process.argv.includes('--walk-only');
try{
 const page=await browser.newPage();
 for(const [kind,layout] of Object.entries(layouts)){
  if(walkOnly&&!layout.walk)continue;
  const data=(await readFile('art-source/varco-stage-'+kind+'.png')).toString('base64');
  const result=await page.evaluate(async({data,layout,kind})=>{
   const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
   const {size,columns,rows,walk,cells}=layout;
   const atlas=document.createElement('canvas');atlas.width=(walk?4:5)*size;atlas.height=(walk?20:4)*size;
   const out=atlas.getContext('2d');out.imageSmoothingQuality='high';
   // White gutters occur on some generated sheets. Keep an inner margin and
   // remove only backing connected to the cell border, preserving black details.
   const margin=kind==='fauna'?12:kind==='props'?14:9;
   for(let index=0;index<20;index++){
    const cell=cells[index],cw=image.width/columns,ch=image.height/rows;
    const tile=document.createElement('canvas');tile.width=Math.floor(cw-2*margin);tile.height=Math.floor(ch-2*margin);
    const ctx=tile.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,(cell%columns)*cw+margin,Math.floor(cell/columns)*ch+margin,cw-2*margin,ch-2*margin,0,0,tile.width,tile.height);
    const pixels=ctx.getImageData(0,0,tile.width,tile.height),p=pixels.data,w=tile.width,h=tile.height;
    const visited=new Uint8Array(w*h),queue=[];
    const add=(x,y)=>{
     if(x<0||x>=w||y<0||y>=h)return;
     const k=y*w+x;if(visited[k])return;visited[k]=1;
     const j=k*4,lo=Math.min(p[j],p[j+1],p[j+2]),hi=Math.max(p[j],p[j+1],p[j+2]);
     const gutter=(x<16||x>=w-16||y<16||y>=h-16)&&hi-lo<26;
     if(hi<38||(lo>230&&hi-lo<16)||gutter){p[j+3]=0;queue.push(k)}
    };
    for(let x=0;x<w;x++){add(x,0);add(x,h-1)}
    for(let y=0;y<h;y++){add(0,y);add(w-1,y)}
    for(let q=0;q<queue.length;q++){const k=queue[q],x=k%w,y=Math.floor(k/w);add(x-1,y);add(x+1,y);add(x,y-1);add(x,y+1)}
    if(kind==='props'){
     // Discard detached, pale grid strips while retaining separate prop parts
     // such as telescope legs, arch flowers and the dark base of a moon statue.
     const labels=new Int32Array(w*h);let label=0;
     for(let k=0;k<w*h;k++){
      if(labels[k]||p[k*4+3]===0)continue;
      label++;const component=[k];labels[k]=label;
      let left=w,top=h,right=0,bottom=0,pale=0;
      for(let q=0;q<component.length;q++){
       const c=component[q],x=c%w,y=Math.floor(c/w);
       left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
       const j=c*4,lo=Math.min(p[j],p[j+1],p[j+2]),hi=Math.max(p[j],p[j+1],p[j+2]);
       if(lo>100&&hi-lo<26)pale++;
       for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
        if(nx<0||nx>=w||ny<0||ny>=h)continue;
        const n=ny*w+nx;if(!labels[n]&&p[n*4+3]>0){labels[n]=label;component.push(n)}
       }
      }
      const bw=right-left+1,bh=bottom-top+1;
      if(pale/component.length>.75&&(bw<12||bh<12||component.length/(bw*bh)<.18)){
       for(const c of component)p[c*4+3]=0;
      }
     }
    }
    let minX=w,minY=h,maxX=0,maxY=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(p[(y*w+x)*4+3]>0){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
    if(minX>maxX||minY>maxY)throw new Error('Empty source cell '+index);
    ctx.putImageData(pixels,0,0);
    const sprite=document.createElement('canvas');sprite.width=sprite.height=size;
    const s=sprite.getContext('2d');s.imageSmoothingQuality='high';
    const bw=maxX-minX+1,bh=maxY-minY+1,scale=Math.min((size-22)/bw,(size-20)/bh),dw=bw*scale,dh=bh*scale;
    const ground=size-(walk?14:10);
    s.drawImage(tile,minX,minY,bw,bh,(size-dw)/2,ground-dh,dw,dh);
    if(walk){
     const pose=document.createElement('canvas');pose.width=pose.height=size;
     const pctx=pose.getContext('2d');
     const hip=ground-dh*.46;
     for(let frame=0;frame<4;frame++){
      const stride=[0,1,0,-1][frame],ox=frame*size,oy=index*size;
      pctx.clearRect(0,0,size,size);
      for(let y=0;y<size;y++){
       const t=Math.max(0,Math.min(1,(y-hip)/(ground-hip)));
       const next=Math.max(0,Math.min(1,(y+1-hip)/(ground-hip)));
       // Alternate the two sides of the lower body, keeping the torso anchored.
       const shift=stride*11*t*t,nextShift=stride*11*next*next;
       const spread=stride*3*t;
       pctx.drawImage(sprite,0,y,size/2,1,-spread,y+shift,size/2,Math.max(1.1,1.2+nextShift-shift));
       pctx.drawImage(sprite,size/2,y,size/2,1,size/2+spread,y-shift,size/2,Math.max(1.1,1.2-nextShift+shift));
      }
      out.drawImage(pose,ox,oy);
     }
    }else out.drawImage(sprite,(index%5)*size,Math.floor(index/5)*size);
   }
   return {data:atlas.toDataURL('image/webp',.9).split(',')[1],width:atlas.width,height:atlas.height};
  },{data,layout,kind});
  const dir=layout.walk?'enemies':'scenery';await mkdir('public/assets/'+dir,{recursive:true});
  const file='public/assets/'+dir+'/stage-'+kind+'.webp';const buffer=Buffer.from(result.data,'base64');await writeFile(file,buffer);
  console.log(file,result.width+'x'+result.height,buffer.length+' bytes');
 }
 for(const name of (walkOnly?[]:['forest','crystal'])){
  const data=(await readFile('art-source/varco-boss-'+name+'.wav')).toString('base64');
  const samples=await page.evaluate(async data=>{
   const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
   const decoder=new OfflineAudioContext(1,1,22050),audio=await decoder.decodeAudioData(bytes.buffer);
   const render=new OfflineAudioContext(1,Math.ceil(audio.duration*22050),22050),source=render.createBufferSource();
   source.buffer=audio;source.connect(render.destination);source.start();
   const result=(await render.startRendering()).getChannelData(0);
   let peak=.01;for(const value of result)peak=Math.max(peak,Math.abs(value));
   return Array.from(result,value=>Math.round(Math.max(-1,Math.min(1,value*.8/peak))*32767));
  },data);
  const wav=Buffer.alloc(44+samples.length*2);
  wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);
  wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(22050,24);wav.writeUInt32LE(44100,28);
  wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(samples.length*2,40);
  samples.forEach((value,i)=>wav.writeInt16LE(value,44+i*2));
  await writeFile('public/assets/audio/boss-'+name+'.wav',wav);
  console.log('boss-'+name+'.wav',wav.length+' bytes');
 }
}finally{await browser.close()}
