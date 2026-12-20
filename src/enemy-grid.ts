import type {Enemy} from './sim.ts';

// Borrowed query results are reused. Callers must finish a query before the next.
// The grid only accelerates broad-phase lookup; actual hit tests stay in sim.ts.
export class EnemyGrid {
 private cells=new Map<number,Enemy[]>();
 private found:Enemy[]=[];
 private size=96;
 rebuild(enemies:readonly Enemy[]){
  for(const bucket of this.cells.values())bucket.length=0;
  for(const e of enemies){
   if(e.hp<=0)continue;
   const x=Math.floor(e.x/this.size),y=Math.floor(e.y/this.size),key=(x&0xffff)|(y<<16);
   let bucket=this.cells.get(key);
   if(!bucket){bucket=[];this.cells.set(key,bucket)}
   bucket.push(e);
  }
 }
 query(left:number,top:number,right:number,bottom:number,maxResults=Infinity){
  this.found.length=0;
  const cx=Math.floor((left+right)/2/this.size),cy=Math.floor((top+bottom)/2/this.size);
  const center=this.cells.get((cx&0xffff)|(cy<<16));
  if(center)for(const e of center)if(e.hp>0&&e.x>=left&&e.x<=right&&e.y>=top&&e.y<=bottom){
   this.found.push(e);if(this.found.length>=maxResults)return this.found;
  }
  for(let y=Math.floor(top/this.size);y<=Math.floor(bottom/this.size);y++)for(let x=Math.floor(left/this.size);x<=Math.floor(right/this.size);x++){
   if(x===cx&&y===cy)continue;
   const bucket=this.cells.get((x&0xffff)|(y<<16));if(!bucket)continue;
   for(const e of bucket)if(e.hp>0&&e.x>=left&&e.x<=right&&e.y>=top&&e.y<=bottom){
    this.found.push(e);if(this.found.length>=maxResults)return this.found;
   }
  }
  return this.found;
 }
}
