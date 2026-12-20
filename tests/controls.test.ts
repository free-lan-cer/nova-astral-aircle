import test from 'node:test';
import assert from 'node:assert/strict';
import {KeyboardMovement,dragHeading} from '../src/controls.ts';
import {GameModel} from '../src/sim.ts';

test('releasing diagonal keys at different moments keeps the final diagonal aim',()=>{
  for(const [x,y] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
    for(const axis of [{x,y:0},{x:0,y}]){
      const keys=new KeyboardMovement(),m=new GameModel();m.spawnTimer=100;
      m.step(.025,keys.read(x,y,0));const facing=m.player.facing;
      m.step(.025,keys.read(axis.x,axis.y,25));
      m.step(.025,keys.read(0,0,50));
      assert.equal(m.player.facing,facing);
      for(let i=0;i<30;i++)m.step(.025,keys.read(0,0,60+i*25));
      const arrow=m.bullets.at(-1)!;
      assert.ok(arrow.vx*x>0&&arrow.vy*y>0);
    }
  }
});
test('holding the remaining axis deliberately updates aim after the release grace',()=>{
  const keys=new KeyboardMovement();
  assert.equal(keys.read(1,-1,0).facing,7);
  assert.equal(keys.read(1,0,25).facing,7);
  assert.equal(keys.read(1,0,101).facing,0);
  assert.equal(keys.read(-1,0,130).facing,4);
});
test('drag aim tolerates boundary jitter but changes for a deliberate turn',()=>{
  for(const degrees of [21,23,26]){
    const angle=degrees*Math.PI/180;
    assert.equal(dragHeading(Math.cos(angle),Math.sin(angle),1),1);
  }
  assert.equal(dragHeading(1,0,1),0);
  assert.equal(dragHeading(-1,0,1),4);
});
