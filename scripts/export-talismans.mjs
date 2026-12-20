import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
  const page=await browser.newPage();
  const data=(await readFile('art-source/varco-talismans.png')).toString('base64');
  const icons=await page.evaluate(async data=>{
    const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
    return Array.from({length:4},(_,i)=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
      const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
      const size=image.width/2,margin=size*.1;
      ctx.drawImage(image,(i%2)*size+margin,Math.floor(i/2)*size+margin,size-margin*2,size-margin*2,0,0,192,192);
      return canvas.toDataURL('image/webp',.92).split(',')[1];
    });
  },data);
  await mkdir('public/assets/talismans',{recursive:true});
  for(const [i,id] of ['ember','moon','hourglass','soul'].entries()){
    await writeFile(`public/assets/talismans/${id}.webp`,Buffer.from(icons[i],'base64'));
  }
}finally{await browser.close()}
