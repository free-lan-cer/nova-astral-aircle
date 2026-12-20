// Export the two transparent source sheets using their measured gutters.
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
 const page=await browser.newPage();
 const source=async name=>(await readFile('art-source/'+name+'.png')).toString('base64');
 const output=await page.evaluate(async({walk,icons})=>{
   async function decode(src){
     const image=new Image();
     image.src='data:image/png;base64,'+src;
     await image.decode();
     return image;
   }
   const enemies=await decode(walk),items=await decode(icons);
   if(enemies.width!==1448||items.width!==1254)throw Error('Check source sheet dimensions');
   const canvas=document.createElement('canvas');
   const ctx=canvas.getContext('2d');
   const webp=()=>canvas.toDataURL('image/webp',.94).split(',')[1];
   const size=192;
   canvas.width=4*size;canvas.height=3*size;
   ctx.imageSmoothingQuality='high';
   // Align foot contacts, retaining the different positions of raised legs.
   const rows=[
     {x:[194,554,915,1276],top:3,base:318,h:323,scale:.52},
     {x:[184,548,912,1276],top:364,base:631,h:277,scale:.52},
     {x:[184,545,911,1273],top:647,base:1026,h:392,scale:.46}
   ];
   rows.forEach(({x,top,base,h,scale},row)=>{
     x.forEach((cx,col)=>{
       const y=row*size+size-9-(base-top)*scale;
       ctx.drawImage(enemies,cx-178,top,356,h,col*size+size/2-178*scale,y,356*scale,h*scale);
     });
   });
   const out={'enemies/walk':webp()};
   const names=['potion','nova','vacuum','ward','boots','fury','bomb','butterfly','garden'];
   const boxes=[[45,10,324,392],[431,16,394,384],[852,25,370,373],
    [35,415,350,400],[413,421,416,376],[843,413,406,402],
    [15,816,370,427],[406,828,436,412],[843,817,411,426]];
   canvas.width=canvas.height=160;
   ctx.imageSmoothingQuality='high';
   boxes.forEach(([x,y,w,h],i)=>{
     const k=156/Math.max(w,h);
     ctx.clearRect(0,0,160,160);
     ctx.drawImage(items,x,y,w,h,80-w*k/2,80-h*k/2,w*k,h*k);
     out['icons/'+names[i]]=webp();
   });
   return out;
 },{walk:await source('enemy-walk'),icons:await source('field-icons')});
 for(const [file,data] of Object.entries(output)){
   await writeFile('public/assets/'+file+'.webp',Buffer.from(data,'base64'));
 }
}finally{await browser.close()}
