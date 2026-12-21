export type EncounterDifficulty='easy'|'normal'|'hard';
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const settings={
 easy:{spawn:1.25,maxRate:30,speed:1,baseLimit:140,maxLimit:360,extraLimit:40,runner:0,wispSpeed:165,constructSpeed:125,runnerSpeed:235},
 normal:{spawn:1.36,maxRate:40,speed:1.04,baseLimit:160,maxLimit:420,extraLimit:60,runner:.025,wispSpeed:180,constructSpeed:140,runnerSpeed:255},
 hard:{spawn:1.55,maxRate:50,speed:1.12,baseLimit:180,maxLimit:480,extraLimit:80,runner:.05,wispSpeed:195,constructSpeed:155,runnerSpeed:270}
} as const;

// All pressure changes use combat time, so pause, level-up and tab changes cannot
// advance a surge. Opening 35 seconds keep the existing easy spawn rate.
export function encounterPlan(stageCount:number,stageIndex:number,time:number){
 const difficulty:EncounterDifficulty=stageCount<=10?'easy':stageCount<=15?'normal':'hard';
 const config=settings[difficulty],stage=Math.max(0,stageIndex);
 const campaign=clamp(stage/9,0,1),extension=clamp((stage-9)/10,0,1);
 const ramp=clamp((time-35)/85,0,1),cycle=((time%32)+32)%32;
 const surge=time>=60&&cycle<8,breather=time>=60&&cycle>=26;
 const pulse=surge?1.22:breather?.82:1;
 const firstLockedBoss=stage===1&&time>=120?(difficulty==='easy'?.84:.78):1;
 const preBossRelief=stage===1&&time>=90&&time<120?1-.16*clamp((time-90)/30,0,1):1;
 const normalSpawn=difficulty==='normal'?([.94,.94,.9,.92,.94,.96,.98][stage]??1):1;
 const normalSpeed=difficulty==='normal'?([1,1,.86,.9,.94,.97][stage]??1):1;
 const normalRunner=difficulty==='normal'?([1,1,.6,.7,.8,.9][stage]??1):1;
 return {
  difficulty,surge,breather,
  spawnScale:config.spawn*(1+campaign*.45+extension*.25)*(1+ramp*.65)*pulse*firstLockedBoss*preBossRelief*normalSpawn,
  maxSpawnRate:config.maxRate*pulse,
  packBonus:Math.floor(campaign*2+ramp*2)+(difficulty==='hard'?1:0),
  enemyLimit:Math.min(config.maxLimit,Math.floor(config.baseLimit+stage*20+ramp*config.extraLimit)),
  speedScale:config.speed*(1+campaign*.55+extension*.12)*(1+ramp*.2)*normalSpeed,
  speedCaps:{wisp:config.wispSpeed,construct:config.constructSpeed,runner:config.runnerSpeed},
  runnerChance:stage<2?0:Math.min(.22,.025+campaign*.11+extension*.04+config.runner+(surge?.03:0))*normalRunner,
  wispHealth:1-campaign*.12,
  dropDivisor:1+campaign*.5+ramp*.3+extension*.2
 };
}
export type EncounterPlan=ReturnType<typeof encounterPlan>;
