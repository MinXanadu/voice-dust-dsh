import test from 'node:test';
import assert from 'node:assert/strict';
import {HistoryWave,planBar,settle,flightPath,shortTrail,destination} from './wave.js';

test('an audio level alone cannot draw any part of the bar',()=>{
  const h=new HistoryWave();h.push(0,.2);h.push(50,0);
  assert.equal(h.bars.length,0);
  const b=planBar(h.pending[0].born,h.pending[0].value);
  settle(b,289);assert.equal(b.deposits,0);
  settle(b,290);assert.equal(b.deposits,1);
  assert.equal(b.upper,0);assert.equal(b.lower,0);
});
test('only arriving particles extend the stroke, including on dropped frames',()=>{
  for(const value of [.02,.25,.6,1]){
    const b=planBar(1200,value);
    for(const [i,s] of b.parts.entries()){
      settle(b,s.arrival-.001);assert.equal(b.deposits,i);
      assert.equal(s.from,s.side<0?b.upper:b.lower);
      settle(b,s.arrival);assert.equal(b.deposits,i+1);
      assert.equal(s.to,s.side<0?b.upper:b.lower);
    }
    assert.equal(b.upper,-1);assert.equal(b.lower,1);
    const late=planBar(1200,value);settle(late,2500);assert.deepEqual(late,b);
  }
});
test('each flight ends at the new edge of its moving segment',()=>{
  const b=planBar(0,1);
  for(const w of [160,320,640,1100])for(const h of [88,108])for(const s of b.parts){
    const point=flightPath(b,{...s,x:.5,y:.7,lift:.2,spread:.07},w,h);
    const [x,y]=point(1);
    assert.ok(Math.abs(x-destination(b,s.arrival,w))<1e-6);
    assert.ok(Math.abs(y-(h*.145+s.to*(h*.145-3)))<1e-6);
    for(let i=1;i<=50;i++){
      const [px,py]=point(i/50),r=.55;
      const [tx,ty]=shortTrail(px,py,point(Math.max(0,i/50-.039)),r);
      assert.ok(Math.hypot(tx-px,ty-py)<2*r);
    }
  }
});
test('silence produces no new particle orders',()=>{
  const h=new HistoryWave();for(let t=0;t<5000;t+=16)h.push(t,0);
  assert.equal(h.pending.length,0);
});
