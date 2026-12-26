// User-authored s1..s20 art/audio share one stable stage index.
export const BOSS_SKILLS=[
 {name:'성광의 고리',layout:'ring',radius:195,hole:.43,color:0xffd88a},
 {name:'가시 소용돌이',layout:'ring',radius:190,hole:.4,color:0x68efa7},
 {name:'빙하 문양',layout:'single',radius:165,hole:0,color:0x94eaff},
 {name:'불사조 강림',layout:'fan',radius:90,hole:0,color:0xffb25d},
 {name:'검은 태양의 맥동',layout:'single',radius:200,hole:0,color:0xc680ff},
 {name:'산호 해류',layout:'ring',radius:215,hole:.48,color:0xff9dc8},
 {name:'시간의 일식',layout:'ring',radius:195,hole:.42,color:0xdba2ff},
 {name:'장미 왕관',layout:'ring',radius:215,hole:.52,color:0xff8fc2},
 {name:'낙뢰의 창',layout:'line',radius:80,hole:0,color:0x91ceff},
 {name:'별을 삼키는 문',layout:'ring',radius:230,hole:.4,color:0xc58aff},
 {name:'심해의 봉인',layout:'single',radius:195,hole:0,color:0x7ce7f3},
 {name:'유리 파편',layout:'fan',radius:82,hole:0,color:0xffdb9b},
 {name:'황혼의 섬광',layout:'single',radius:180,hole:0,color:0xe7a0ff},
 {name:'역행의 천구',layout:'ring',radius:220,hole:.4,color:0xbda8ff},
 {name:'여명의 날개',layout:'single',radius:210,hole:0,color:0xffdc9a},
 {name:'잿불 분출',layout:'scatter',radius:88,hole:0,color:0xff955d},
 {name:'빙벽의 송곳니',layout:'fan',radius:88,hole:0,color:0x84f1ff},
 {name:'그림자 화환',layout:'ring',radius:235,hole:.52,color:0xe78cdb},
 {name:'태엽의 심판',layout:'ring',radius:225,hole:.45,color:0xffd993},
 {name:'마지막 별문',layout:'ring',radius:250,hole:.42,color:0xd6a4ff}
] as const;
export const bossSkill=(index:number)=>BOSS_SKILLS[Math.max(0,Math.min(19,index))];
export interface BossZone {x:number;y:number;r:number;innerR?:number}
export function bossZones(index:number,boss:{x:number;y:number},player:{x:number;y:number},width:number,height:number):BossZone[]{
 const spec=bossSkill(index),r=spec.radius;
 const aim=Math.atan2(player.y-boss.y,player.x-boss.x);
 const zones:BossZone[]=[];
 const add=(x:number,y:number)=>zones.push({x:Math.max(r,Math.min(width-r,x)),y:Math.max(r,Math.min(height-r,y)),r,innerR:r*spec.hole});
 if(spec.layout==='single'||spec.layout==='ring')add(player.x,player.y);
 else if(spec.layout==='fan'){
  const d=Math.max(270,Math.hypot(player.x-boss.x,player.y-boss.y));
  const spread=2*Math.asin(Math.min(.9,(r+26)/d));
  for(const offset of [-spread,0,spread])add(boss.x+d*Math.cos(aim+offset),boss.y+d*Math.sin(aim+offset));
 }else if(spec.layout==='line'){
  for(const offset of [-1,0,1])add(player.x+offset*(r*2+56)*Math.cos(aim+Math.PI/2),player.y+offset*(r*2+56)*Math.sin(aim+Math.PI/2));
 }else{
  add(player.x,player.y);
  for(let i=0;i<3;i++){const a=aim+i*Math.PI*2/3;add(player.x+(r*2+64)*Math.cos(a),player.y+(r*2+64)*Math.sin(a))}
 }
 // At an arena edge keep escape gaps rather than clamping several blasts together.
 return zones.filter((z,i)=>zones.slice(0,i).every(p=>Math.hypot(p.x-z.x,p.y-z.y)>=p.r+z.r+20));
}
export function bossZoneHits(zone:BossZone,point:{x:number;y:number}){
 const d=Math.hypot(point.x-zone.x,point.y-zone.y);
 return d<zone.r&&d>=(zone.innerR??0);
}
