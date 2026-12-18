import {access} from 'node:fs/promises';
const assets=[...['sanctuary','grove','glacier','embers','eclipse'].map(x=>'maps/'+x+'.webp'),'characters/lyra.png','enemies/wisp.png','enemies/construct.png','enemies/eclipse.png','portraits/lyra.webp','effects/glow.png',...['star','frost','orbit','flare','gravity','prism','sunwheel','heal','vigor','haste'].map(x=>'icons/'+x+'.png'),...['power','focus','magnet','armor','regen','wisdom'].map(x=>'icons/'+x+'.svg'),...['cast','hit','collect','level','boss','ambient'].map(x=>'audio/'+x+'.wav')];
for(const asset of assets)await access('public/assets/'+asset);
console.log(`${assets.length} game assets present.`);
