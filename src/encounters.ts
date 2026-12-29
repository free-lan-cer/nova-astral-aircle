export type EncounterDifficulty='easy'|'normal'|'hard';
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const settings={
 easy:{spawn:1.2,maxRate:28,speed:.97,baseLimit:132,maxLimit:408,extraLimit:34,runner:0,wispSpeed:163,constructSpeed:124,runnerSpeed:231},
 normal:{spawn:1.3,maxRate:37,speed:1,baseLimit:150,maxLimit:480,extraLimit:52,runner:.022,wispSpeed:177,constructSpeed:138,runnerSpeed:251},
 hard:{spawn:1.47,maxRate:46,speed:1.01,baseLimit:168,maxLimit:546,extraLimit:68,runner:.045,wispSpeed:183,constructSpeed:144,runnerSpeed:254}
} as const;

// All pressure changes use combat time, so pause, level-up and tab changes cannot
// advance a surge. A modest opening boost tapers off before the first surge.
export function encounterPlan(stageCount:number,stageIndex:number,time:number){
 const difficulty:EncounterDifficulty=stageCount<=10?'easy':stageCount<=15?'normal':'hard';
 const config=settings[difficulty],stage=Math.max(0,stageIndex);
 const campaign=clamp(stage/9,0,1),extension=clamp((stage-9)/10,0,1);
 const late=clamp((stage-9)/6,0,1);
 const ramp=clamp((time-15)/45,0,1),cycle=((time%32)+32)%32;
 const surge=time>=60&&cycle<8,breather=time>=60&&cycle>=26;
 const pulse=surge?1.17:breather?.82:1;
 const openingBoost=1+1.1*(1-clamp((time-15)/45,0,1));
 const firstLockedBoss=stage===1&&time>=60?(difficulty==='easy'?.84:.78):1;
 const preBossRelief=stage===1&&time>=45&&time<60?1-.16*clamp((time-45)/15,0,1):1;
 const normalSpawn=difficulty==='normal'?([.94,.94,.92,.92,.94,.96,.98][stage]??1):1;
 const normalSpeed=difficulty==='normal'?([1,1,.86,.9,.94,.97][stage]??1):1;
 const normalRunner=difficulty==='normal'?([1,1,.6,.7,.8,.9][stage]??1):1;
 return {
  difficulty,surge,breather,
  spawnScale:config.spawn*1.794*(1+campaign*.25+extension*.16)*(1+ramp*.55)*pulse*firstLockedBoss*preBossRelief*normalSpawn*openingBoost*(1-.16*late),
  maxSpawnRate:config.maxRate*1.38*pulse*(1-.16*late),
  packBonus:Math.max(0,Math.floor(campaign*1.3+ramp*1.5)+(difficulty==='hard'?1:0)),
  enemyLimit:Math.min(config.maxLimit,Math.floor((config.baseLimit+stage*15+ramp*config.extraLimit)*1.2)),
  speedScale:config.speed*(1+campaign*.42+extension*.08)*(1+ramp*.2)*normalSpeed*1.03*(1-.12*late),
  speedCaps:{wisp:config.wispSpeed*(1-.12*late),construct:config.constructSpeed*(1-.12*late),runner:config.runnerSpeed*(1-.12*late)},
  runnerChance:stage<2?0:Math.min(.22,.025+campaign*.11+extension*.04+config.runner+(surge?.03:0))*normalRunner,
  wispHealth:1-campaign*.12,
  dropDivisor:1+campaign*.5+ramp*.3+extension*.2
 };
}
export type EncounterPlan=ReturnType<typeof encounterPlan>;
