import {access} from 'node:fs/promises';
const assets=['maps/sanctuary.webp','characters/lyra.png','enemies/wisp.png','enemies/construct.png','enemies/eclipse.png','portraits/lyra.webp','effects/glow.png',...['star','frost','orbit','flare','gravity','prism','sunwheel','heal','vigor','haste'].map(x=>'icons/'+x+'.png'),...['cast','hit','collect','level','boss','ambient'].map(x=>'audio/'+x+'.wav')];
for(const asset of assets)await access('public/assets/'+asset);
console.log(`${assets.length} game assets present.`);
