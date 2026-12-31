// Assemble the live caption renderer from the vendored upstream Voice Dust source.
// Keep the upstream flight paths; adapt the landing clock and live caption edge.
import {readFileSync} from 'node:fs';

function replaceOnce(source,from,to,label){
  const at=source.indexOf(from);
  if(at<0||source.indexOf(from,at+1)>=0)throw new Error('Voice Dust patch target missing or ambiguous: '+label);
  return source.slice(0,at)+to+source.slice(at+from.length);
}

const vendor=readFileSync(new URL('./vendor/skills/voice-dust/assets/voice-dust.js',import.meta.url),'utf8');
const notice=vendor.match(/^\/\*![\s\S]*?\*\//)?.[0];
if(!notice)throw new Error('Vendored Voice Dust notice is missing');
const bodyStart=vendor.indexOf('  const clamp');
const bodyEnd=vendor.indexOf("  customElements.define('voice-dust', VoiceDust);",bodyStart);
if(bodyStart<0||bodyEnd<0)throw new Error('Vendored Voice Dust renderer layout changed');
let renderer=vendor.slice(bodyStart,bodyEnd).trimEnd();
renderer=replaceOnce(renderer,'px "Roboto Mono", monospace','px "Dust Mono", monospace','bundled canvas font');
// Map grapheme boundaries to measured ink widths, not fractions of the string.
// Otherwise appending a wide Han character after Latin text can expose it early.
renderer=replaceOnce(renderer,'this.layoutData = {lines,total,step,width};',`
      const edges=[0];
      for(const row of lines){
        let part='';
        for(const glyph of splitGraphemes(row.node.textContent)){
          part+=glyph;
          edges.push(row.start+measure(part));
        }
      }
      this.layoutData = {lines,total,step,width,edges};`,'glyph positions');
renderer=replaceOnce(renderer,'this.cursor = total*p;',`
      const position = fraction => {
        const edges=this.layoutData.edges;
        const at=clamp(fraction)*(edges.length-1),i=Math.floor(at);
        return edges[i]+(at-i)*((edges[i+1]??edges[i])-edges[i]);
      };
      this.cursor = position(p);
      this.stableEdge = Math.min(this.cursor,position(this.state.stable??0));`,'live edge');

renderer=replaceOnce(renderer,
`        const feather = Math.min(tail,(total-this.cursor)*2);
        const end = edge;
        const complete = p>=1 || edge>=size+feather;
        node.style.maskImage = complete ? '' : 'linear-gradient(90deg,black '+(end-feather)+'px,transparent '+end+'px)';`,
`        const feather = Math.min(tail,(total-this.cursor)*2);
        const end = edge;
        const complete = p>=1 || edge>=size+feather;
        // Live extension: never fade strokes already belonging to the stable prefix.
        // An initial phrase has stable = 0 and therefore keeps the original mask verbatim.
        const floor = this.stableEdge;
        const settle = Math.max(0,Math.min(size,floor-start));
        const fade = settle>0 ? Math.max(end-feather,settle) : end-feather;
        node.style.visibility = edge<=0 && !complete ? 'hidden' : 'visible';
        node.style.maskImage = complete ? '' : 'linear-gradient(90deg,black '+fade+'px,transparent '+end+'px)';`,
'caption stable mask');
renderer=replaceOnce(renderer,'const a = (edge-x)/tail;',`if (start+x<this.stableEdge) continue;
          const a = (edge-x)/tail;`,'leave settled strokes alone');

renderer=replaceOnce(renderer,
`          const aim = this.cursor+lead*life*(1-age)-step*noise(id+71)*.87;
          const pos = Math.min(total,Math.max(0,aim));`,
`          const travel = Math.max(0,life*(1-age)-(this.state.landingDelay??0));
          const aim = this.cursor+lead*travel-step*noise(id+71)*.87;
          // Live extension: sparks may land in newly emerging text, not on its settled prefix.
          const stableFloor = Math.min(total,this.stableEdge+step*(.08+.32*noise(id+91)));
          const pos = Math.min(total,Math.max(stableFloor,aim));`,
'lift stable landing');

let wrapper=readFileSync(new URL('./reveal.js',import.meta.url),'utf8');
const marker='/*__VOICE_DUST_RENDERER__*/';
if(wrapper.split(marker).length!==2)throw new Error('Expected one renderer marker in reveal.js');
wrapper=wrapper.replace(marker,()=>renderer);

// revealSource is embedded inside the native.js factory, where React, h,
// usePreference and preference are already in lexical scope. It has no imports.
export const revealSource=notice+'\n'+wrapper;
