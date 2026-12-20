// Offline atlas export from the original VARCO images. No API access.
import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try {
 const page=await browser.newPage();
 async function split(sheet,items){
  const data=(await readFile('art-source/varco-'+sheet+'.png')).toString('base64');
  const results=await page.evaluate(async({data,items})=>{
   const img=new Image();
   img.src='data:image/png;base64,'+data;
   await img.decode();
   return items.map(([name,x,y,w,h,width=w,height=h])=>{
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,x,y,w,h,0,0,width,height);
    if(name==='effects/impact'){
     // Map the navy backing to alpha for additive blending.
     const pixels=ctx.getImageData(0,0,width,height);
     const p=pixels.data;
     for(let i=0;i<p.length;i+=4){
      p[i+3]=Math.max(0,(p[i]-34)*1.17);
      p[i]=p[i+1]=p[i+2]=255;
     }
     ctx.putImageData(pixels,0,0);
    }
    return canvas.toDataURL('image/webp',.93).split(',')[1];
   });
  },{data,items});
  for(const [i,[name]] of items.entries()){
   await writeFile('public/assets/'+name+'.webp',Buffer.from(results[i],'base64'));
  }
 }
 // The black background of the VARCO spell art disappears in additive blending.
 const ultimates=['void','meteor','sun','storm','ice','blade','seal','shatter','slash'];
 await split('ultimates',ultimates.map((id,i)=>[
   'effects/ult-'+id, [48,368,687][i%3], [48,368,687][Math.floor(i/3)],288,288,256,256
 ]));
 if(!process.argv.includes('--ultimates')){
 // Generated sheets have uneven gutters and slightly off-centre seams.
 const ids=['star','frost','orbit','flare','gravity','prism','sunwheel','awaken','impact'];
 await split('spells',ids.map((key,i)=>[
   (i===8?'effects/':'icons/')+key,[54,367,683][i%3],[61,375,687][Math.floor(i/3)],278,278,160,160
 ]));
 await split(1,[['maps/lagoon',0,0,864,608],['maps/clock',0,617,864,567]]);
 await split(2,[['maps/roses',0,0,864,588],['maps/storm',0,599,864,585]]);
 await split(3,[['maps/observatory',0,0,1184,864]]);
 }
} finally {
 await browser.close();
}
