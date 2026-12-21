import {access} from 'node:fs/promises';
const spells=['star','frost','orbit','flare','gravity','prism','sunwheel','awaken'];
const maps=['sanctuary','grove','glacier','embers','eclipse','lagoon','clock','roses','storm','observatory'];
const ultimates=['void','meteor','sun','storm','ice','blade'];
const assets=[
 ...['ember','moon','hourglass','soul'].map(id=>'talismans/'+id+'.webp'),
 ...[...ultimates,'seal','shatter','slash'].map(x=>'effects/ult-'+x+'.webp'),
 ...[...ultimates,'slice'].map(x=>'audio/ult-'+x+'.wav'),
 ...maps.map(x=>'maps/'+x+'.webp'),
 'characters/lyra-directions.webp','characters/lyra-run.webp',
 'enemies/stage-mobs.webp','enemies/stage-bosses.webp','scenery/stage-props.webp','scenery/stage-fauna.webp',
 'audio/boss-forest.wav','audio/boss-crystal.wav',
 ...['potion','nova','vacuum','ward','boots','fury','bomb','butterfly','garden'].map(id=>'icons/'+id+'.webp'),
 'enemies/wisp.png','enemies/construct.png','enemies/eclipse.png',
 'portraits/lyra.webp','effects/glow.png','effects/impact.webp',
 ...spells.map(x=>'icons/'+x+'.webp'),
 ...['heal','vigor','haste'].map(x=>'icons/'+x+'.png'),
 ...['power','magnet','armor','regen','wisdom'].map(x=>'icons/'+x+'.svg'),
 ...['chain','thunder'].map(x=>'icons/'+x+'.svg'),
 ...[...spells,'hit','collect','level','boss'].map(x=>'audio/'+x+'.wav'),
 ...['butterfly','garden','thunder','chain','explosion','bomb','boss-warn','boss-blast'].map(x=>'audio/'+x+'.wav'),
 'audio/afterglow.wav','audio/garden-1.mp3','audio/garden-2.mp3',
 ...Array.from({length:20},(_,i)=>`audio/stage-${String(i+1).padStart(2,'0')}.mp3`),'audio/boss-battle.mp3',
 ...['woodland','frost','embers','tides','clockwork','boss'].map(id=>'audio/bgm-'+id+'.mp3')
];
for(const asset of assets)await access('public/assets/'+asset);
console.log(`${assets.length} game assets present.`);
