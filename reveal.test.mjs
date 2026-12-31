import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {revealSource} from './reveal-build.mjs';

const sandbox={HTMLElement:class{},navigator:{language:'zh-CN'},console};
sandbox.globalThis=sandbox;
const LiveDust=vm.runInNewContext(revealSource+'\n;LiveDust',sandbox);
const api=LiveDust._internals;
const fresh=()=>api.createAnimation();
const near=(actual,expected,epsilon=1e-9)=>assert.ok(Math.abs(actual-expected)<epsilon,`${actual} != ${expected}`);

test('generated renderer carries upstream flight, glow and wave algorithms; registers only its own tag',()=>{
  const vendor=readFileSync(new URL('./vendor/skills/voice-dust/assets/voice-dust.js',import.meta.url),'utf8');
  assert.equal(typeof LiveDust,'function');
  assert.ok(revealSource.includes('MIT License'));
  assert.ok(revealSource.includes('px "Dust Mono", monospace'));
  assert.ok(!revealSource.includes("customElements.define('voice-dust'"));
  assert.ok(revealSource.includes("const LIVE_TAG='voice-dust-live-caption-v31'"));
  assert.ok(revealSource.includes('background:transparent; border:0; border-radius:0; box-shadow:none;'));
  for(const source of [
    'lift(c,t,pull,center,crest,pitch,tops) {',
    'const period = .235, duration = .40;',
    'const aim = this.cursor+lead*travel-step*noise(id+71)*.87;',
    'this.glint(c,x,y,r*4.8,.66);',
    'glint(c,x,y,r,alpha) {',
    'const pulse = .5+.5*Math.sin(t*10+noise(id)*20);',
  ]) assert.ok(revealSource.includes(source),source);
  // Exactly the two live guards are additions to upstream's renderer body.
  const start=revealSource.indexOf('  const clamp');
  const end=revealSource.indexOf("  // Live captions arrive in bursts.");
  const renderer=revealSource.slice(start,end);
  assert.ok(renderer.includes('// Live extension: never fade strokes already belonging to the stable prefix.'));
  assert.ok(renderer.includes('// Live extension: sparks may land in newly emerging text, not on its settled prefix.'));
  assert.ok(vendor.includes('else { c.beginPath(); c.arc(px,py,r,0,Math.PI*2); c.fill(); }'));
  assert.ok(renderer.includes('else { c.beginPath(); c.arc(px,py,r,0,Math.PI*2); c.fill(); }'));
});

test('new text advances continuously from zero; old prefix stays locked on append',()=>{
  const a=fresh();
  assert.equal(api.retarget(a,'我想让你',1),true);
  assert.deepEqual([a.stable,a.from,a.cursor,a.end],[0,0,0,4]);
  near(a.duration,.58);
  api.advance(a,a.start+.29,false);near(a.cursor,2);near(api.stableFraction(a,false),0);near(api.progressRate(a,false),4/(.58*4));
  api.advance(a,a.start+.58,false);assert.equal(a.cursor,4);assert.equal(api.progressRate(a,false),0);

  assert.equal(api.retarget(a,'我想让你帮我设计',2),true);
  assert.deepEqual([a.stable,a.from,a.cursor,a.end],[4,4,4,8]);
  near(a.duration,.58);
  near(api.stableFraction(a,false),4/8);
  api.advance(a,a.start+.29,false);near(a.cursor,6);
  assert.equal(a.stable,4);near(api.stableFraction(a,false),.5);
});

test('punctuation correction does not replay visible words',()=>{
  const a=fresh();api.retarget(a,'打开语音输入，我还没有说完',1);api.advance(a,2.2,false);
  assert.equal(api.retarget(a,'打开语音输入我还没有说完屏幕上',3),true);
  assert.equal(a.stable,12);assert.equal(a.cursor,12);assert.equal(a.end,15);
  near(api.stableFraction(a,false),12/15);
  near(a.duration,.435);
});

test('a late revision cannot hide or replay characters before the cursor',()=>{
  const a=fresh();api.retarget(a,'我想让你帮我设计一个',1);api.advance(a,a.start+.152,false);near(a.cursor,2);
  assert.equal(api.retarget(a,'我想让你帮我设计一个非常漂亮',2),true);
  assert.equal(a.stable,0);near(a.cursor,2);assert.equal(a.end,14);
  near(api.stableFraction(a,false),0);
  api.advance(a,2.38,false);near(a.cursor,8);
  near(api.stableFraction(a,false),0);
  // A newer burst must not turn still-forming strokes fully opaque.
  assert.equal(api.retarget(a,'我想让你帮我设计一个非常漂亮的网页',2.38),true);
  assert.equal(a.stable,0);near(a.cursor,8);assert.equal(a.end,17);
  near(a.duration,.76);
  near(api.stableFraction(a,false),0);
});

test('shrinking or revising a fully shown suffix drops only the tail',()=>{
  const a=fresh();api.retarget(a,'你好世界',1);api.advance(a,1.95,false);
  assert.equal(api.retarget(a,'你好时间',2),true);
  assert.deepEqual([a.stable,a.cursor,a.from,a.end],[2,2,2,4]);
  near(a.duration,.32);near(api.stableFraction(a,false),.5);
  api.advance(a,a.start+.16,false);near(a.cursor,3);
  assert.equal(api.retarget(a,'你好',3),true);
  assert.deepEqual([a.stable,a.cursor,a.end,a.duration],[2,2,2,0]);
  near(api.stableFraction(a,false),1);
});

test('emptying text resets to waiting and a new phrase starts a fresh lift clock',()=>{
  const a=fresh();api.retarget(a,'第一句',1);assert.equal(a.flightStart,1);
  api.retarget(a,'第一句继续',2);assert.equal(a.flightStart,1);
  assert.equal(api.retarget(a,'',3),true);
  assert.deepEqual([a.target,a.cursor,a.end,a.duration,a.flightStart],[ '',0,0,0,null]);
  api.retarget(a,'下一句',4);assert.equal(a.flightStart,4);
  assert.equal(api.retarget(a,'下一句',5),false);
});

test('identical updates are idempotent; reduced motion shows the full target immediately',()=>{
  const a=fresh();api.retarget(a,'你好',1);assert.equal(api.retarget(a,'你好',1.2),false);
  api.advance(a,99,true);assert.equal(a.cursor,2);assert.equal(api.progressRate(a,true),0);
  assert.equal(api.stableFraction(a,true),0); // renderer forces progress=1 under reduced motion
});

test('each burst waits for the leading packet, not each ASR update',()=>{
  const a=fresh();near(api.LANDING_SEC,.35734228721071853);
  api.retarget(a,'声',0);api.advance(a,.18,false);assert.equal(a.cursor,0);
  api.retarget(a,'声尘',.19);api.advance(a,.35,false);assert.equal(a.cursor,0);
  api.advance(a,.4,false);assert.ok(a.cursor>0&&a.cursor<1);
  api.advance(a,1,false);assert.equal(a.cursor,2);
  api.retarget(a,'声尘起',3);api.advance(a,3.35,false);assert.equal(a.cursor,2);
  api.advance(a,3.52,false);assert.ok(a.cursor>2&&a.cursor<3);
  api.advance(a,3.7,false);assert.equal(a.cursor,3);
});

test('graphemes, duration limits and numeric safety',()=>{
  assert.deepEqual(Array.from(api.splitGraphemes('你a👨‍👩‍👧')),['你','a','👨‍👩‍👧']);
  assert.equal(api.retarget(fresh(),'',1),true);
  assert.equal(api.revealDuration(0),0);near(api.revealDuration(.5),.32);near(api.revealDuration(3),.435);near(api.revealDuration(99),.76);
  assert.equal(LiveDust.TAIL_MS,520);
  assert.equal(LiveDust.MAX_REVEAL_MS,760);
  assert.ok(LiveDust.HOLD_MS>LiveDust.TAIL_MS+LiveDust.MAX_REVEAL_MS+api.LANDING_SEC*1000);
  assert.equal(LiveDust.REVEAL_MS_PER_GRAPHEME,145);
  for(const bad of [undefined,null,NaN,Infinity,-1])assert.equal(api.readAmplitude({amplitude:()=>bad}),0);
  assert.equal(api.readAmplitude({amplitude:()=>.7}),.7);
  assert.equal(api.readAmplitude({amplitude:()=>{throw Error('closed')}}),0);
});
