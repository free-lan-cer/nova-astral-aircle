import test from 'node:test';
import assert from 'node:assert/strict';
import {GameModel,type FX} from '../src/sim.ts';
import {RenderView} from '../src/render-view.ts';

test('drawing culls objects outside the camera while retaining overlapping edges',()=>{
  const m=new GameModel(1),view=new RenderView();
  m.viewWidth=400;m.viewHeight=700;view.sync(m);
  const {x,y}=m.camera;
  assert.equal(view.contains(x+200,y+350,0),true);
  assert.equal(view.contains(x-51,y+100,50),false);
  assert.equal(view.contains(x-50,y+100,50),true);
  assert.equal(view.contains(x+451,y+100,50),false);
  assert.equal(view.contains(x+200,y+751,50),false);
});

test('effects originating off screen retain beams and warnings that reach the camera',()=>{
  const m=new GameModel(1),view=new RenderView();view.sync(m);
  const {x,y}=m.camera;
  const effect:FX={x:x-300,y:y+100,r:400,width:12,angle:0,color:0xffffff,life:1,maxLife:1,kind:'beam'};
  assert.equal(view.contains(effect.x,effect.y,0),false);
  assert.equal(view.effect(effect),true);
  effect.kind='warn';effect.r=320;
  assert.equal(view.effect(effect),true);
  effect.x=x-2000;
  assert.equal(view.effect(effect),false);
});
