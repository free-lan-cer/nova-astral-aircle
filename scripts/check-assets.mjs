import {access} from 'node:fs/promises';
const spells=['star','frost','orbit','flare','gravity','prism','sunwheel'];
const maps=['sanctuary','grove','glacier','embers','eclipse','lagoon','clock','roses','storm','observatory'];
const ultimates=['void','meteor','sun','storm','ice','blade'];
const assets=[
 'effects/barrage-star.webp','effects/barrage-crystal.webp',
 'characters/lyra-polished-directions.webp','characters/lyra-polished-run.webp',
 'enemies/stage-mobs-polished.webp','enemies/stage-bosses-polished.webp',
 ...['orbit', 'frost', 'chain', 'prism', 'sunwheel', 'level', 'ult-blade', 'ult-ice', 'ult-slice', 'ult-storm'].map(name=>'audio/soft-'+name+'.wav'),
 ...['star', 'frost', 'orbit', 'butterfly', 'garden', 'chain', 'thunder', 'flare', 'gravity', 'prism', 'sunwheel', 'explosion', 'ult-void', 'ult-meteor', 'ult-sun', 'ult-storm', 'ult-ice', 'ult-blade', 'ult-slice', 'boss-warn', 'hit', 'collect', 'level'].map(name=>'audio/forge-'+name+'.wav'),
 'audio/afterglow.mp3','effects/ult-plume.webp',
 'characters/lyra-forge-directions.webp','characters/lyra-forge-run.webp',
 ...[...spells,'butterfly','garden','chain','thunder','void','sun','storm','ice','blade','evade','vigor','haste','power','armor','regen','wisdom'].map(id=>'effects/forge-'+id+'.webp'),
 ...Array.from({length:20},(_,i)=>`audio/boss/s${i+1}.wav`),
 ...Array.from({length:20},(_,i)=>`enemies/boss/s${i+1}.png`),
 ...['ember','moon','hourglass','soul'].map(id=>'talismans/'+id+'.webp'),
 ...[...ultimates,'seal','shatter','slash','magma','burst','harvest','endstar'].map(x=>'effects/ult-'+x+'.webp'),
 ...[...ultimates,'slice'].map(x=>'audio/ult-'+x+'.wav'),
 ...maps.map(x=>'maps/'+x+'.webp'),
 'characters/lyra-directions.webp','characters/lyra-run.webp',
 'enemies/stage-mobs.webp','enemies/stage-bosses.webp','scenery/stage-props.webp','scenery/stage-fauna.webp',
 'audio/boss-forest.wav','audio/boss-crystal.wav',
 ...['potion','ward','boots','fury','bomb','butterfly'].map(id=>'icons/'+id+'.webp'),
 'portraits/lyra.webp','effects/glow.png','effects/impact.webp',
 ...spells.map(x=>'icons/'+x+'.webp'),
 ...['vigor','haste'].map(x=>'icons/'+x+'.png'),
 ...['power','armor','regen','wisdom'].map(x=>'icons/'+x+'.svg'),
 ...['chain','thunder'].map(x=>'icons/'+x+'.svg'),
 ...[...spells,'hit','collect','level','boss'].map(x=>'audio/'+x+'.wav'),
 ...['butterfly','garden','thunder','chain','explosion','bomb','boss-warn'].map(x=>'audio/'+x+'.wav'),
 ...Array.from({length:20},(_,i)=>`audio/stage-${String(i+1).padStart(2,'0')}.mp3`),'audio/boss-battle.mp3',
 'audio/bgm-woodland.mp3'
];
for(const asset of assets)await access('public/assets/'+asset);
console.log(`${assets.length} game assets present.`);
