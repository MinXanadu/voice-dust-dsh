import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPaletteStore,createPreference,palettes} from './preference.js';

test('the five demo swatches include the separate warm wave base',()=>{
  const html=readFileSync(new URL('./vendor/swatches.txt',import.meta.url),'utf8');
  const colors=Array.from(html.matchAll(/data-color="(#[\da-f]+)"(?: data-base="(#[\da-f]+)")?/g),
    ([,ink,base])=>base?{ink,base}:{ink});
  assert.equal(colors.length,5);
  assert.deepEqual(Object.values(palettes),[{},...colors]);
});

test('particle color survives reload independently of shape and mode',()=>{
  const data=new Map([['voiceDust.variant','dots'],['voiceDust.mode','native']]);
  const storage=()=>({getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)});
  const target=new EventTarget();
  const shape=createPreference(storage),color=createPaletteStore(storage);
  const disconnect=[shape.connect(target),color.connect(target)];
  assert.equal(color.get().variant,'auto');
  for(const id of Object.keys(palettes)){
    color.select(id);
    const restored=createPaletteStore(storage),stop=restored.connect(target);
    assert.equal(restored.get().variant,id);
    stop();
  }
  assert.equal(data.get('voiceDust.variant'),'dots');
  assert.equal(data.get('voiceDust.mode'),'native');
  shape.cycle();
  assert.equal(color.get().variant,'mistSand');
  data.set('voiceDust.palette','unknown');
  target.dispatchEvent(Object.assign(new Event('storage'),{key:'voiceDust.palette'}));
  assert.equal(color.get().variant,'auto');
  disconnect.forEach(stop=>stop());
});

test('unavailable storage keeps the selected palette in memory',()=>{
  const color=createPaletteStore(()=>{throw Error('disabled')});
  color.select('lilac');
  assert.deepEqual(color.get(),{variant:'lilac',temporary:true});
});
