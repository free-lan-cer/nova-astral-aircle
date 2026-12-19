// Pack the eight poses in screen-clockwise order, with the torso and boot baseline aligned.
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const source=await readFile('art-source/lyra-directions.png');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
  const page=await browser.newPage();
  const sheet=await page.evaluate(async data=>{
    const image=new Image();
    image.src='data:image/png;base64,'+data;
    await image.decode();
    if(image.width!==1774||image.height!==887)throw Error('Unexpected Lyra source dimensions');
    // [torso centre, boot baseline] in the original, starting at east.
    const anchors=[
      [1120,407],[684,408],[237,407],[1539,856],
      [1089,849],[673,846],[231,842],[1559,402]
    ];
    const canvas=document.createElement('canvas');
    const size=192;
    canvas.width=size*4;
    canvas.height=size*2;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingQuality='high';
    anchors.forEach(([x,y],i)=>{
      ctx.drawImage(image,x-220,y-420,440,440,(i%4)*size,Math.floor(i/4)*size,size,size);
    });
    return canvas.toDataURL('image/webp',.96).split(',')[1];
  },source.toString('base64'));
  await writeFile('public/assets/characters/lyra-directions.webp',Buffer.from(sheet,'base64'));

  // The hair trails behind the torso. Use body landmarks rather than centre the
  // whole silhouette, which would move the character sideways on every step.
  const rows=[
    {view:'east', x:[292,277,281,296,281,289], y:[14,14,13,13,15,14],scale:.37},
    {view:'se', x:[301,287,291,300,291,297], y:[10,10,3,7,9,8],scale:.35},
    {view:'southAlt', x:[268,269,269,269,269,269], y:[5,5,5,5,5,5],scale:.342,order:[0,4,5,1,2,3]},
    {view:'north', x:[297,270,226,296,272,232], y:[17,17,17,18,18,18],scale:.368},
    {view:'ne', x:[291,286,281,295,283,282], y:[14,14,14,14,15,15],scale:.37}
  ];
  const run=await page.evaluateHandle(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=6*224;canvas.height=5*224;
    return canvas;
  });
  for(const [row,layout] of rows.entries()){
    const file=await readFile('art-source/lyra-run-'+layout.view+'.png');
    await page.evaluate(async({run,src,row,layout})=>{
      const image=new Image();
      image.src='data:image/png;base64,'+src;
      await image.decode();
      if(image.width!==1536||image.height!==1024)throw Error('Unexpected run sheet '+layout.view);
      const ctx=run.getContext('2d');
      ctx.imageSmoothingQuality='high';
      for(let col=0;col<6;col++){
        const index=layout.order?.[col]??col;
        const scale=layout.scale;
        // Ground contact, weight transfer, then toe-off, once per foot.
        const top=[26,30,21][col%3];
        ctx.save();
        ctx.beginPath();ctx.rect(col*224,row*224,224,224);ctx.clip();
        ctx.drawImage(image,index%3*512,Math.floor(index/3)*512,512,512,
          col*224+112-layout.x[index]*scale,row*224+top-layout.y[index]*scale,512*scale,512*scale);
        ctx.restore();
      }
    },{run,row,layout,src:file.toString('base64')});
  }
  const motion=await run.evaluate(canvas=>canvas.toDataURL('image/webp',.94).split(',')[1]);
  await writeFile('public/assets/characters/lyra-run.webp',Buffer.from(motion,'base64'));
}finally{
  await browser.close();
}
