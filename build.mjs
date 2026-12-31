// Voice Dust dd5b70a (MIT): bundle only the canvas renderer, never the demo or recorder.
import {readFileSync,writeFileSync} from 'node:fs';
import {revealSource} from './reveal-build.mjs';
const read = (file,enc='utf8')=>readFileSync(new URL(file,import.meta.url),enc);
const path='./vendor/skills/voice-dust/assets/';
const src=read(path+'voice-dust.js');
function part(a,b){const i=src.indexOf(a),j=src.indexOf(b,i+1);if(i<0||j<0)throw Error(a);return src.slice(i,j)}
const engine=part('  const clamp','  class VoiceDust')+`class Dust {
  constructor(canvas,ink,variant,base){
    this.trace=canvas; this.ink=this.waveInk=ink; this.variant=variant;
    this.state={}; this.current=0; this.layoutData={step:10};
    ${part('if (base && CSS.supports',"      this.shadowRoot.querySelector('.lamp').style.color")}
    ${part('this.halo ??=', '    // Host owns')}
  ${part('    glint(c,x,y,r,alpha) {','      if (pull>0 && this.layoutData.total')
    .replace("this.getAttribute('variant')",'this.variant').replace('Roboto Mono','Dust Mono')
    .replace('tiles ? Math.max(5.6,w/72) : Math.max(ascii ? 5 : 4.2,w/(ascii ? 94 : 88))','Math.min(5.6, Math.max(3.4, w/116))')
    .replace(/      const pull = .*?;/,'')}
      return {center,crest:h-level*amplitude*profile(0),pitch,tops};
    }
    // Reuse upstream lift() shading. The caller supplies a moving bar's landing point.
    particle(c,point,age,id,i,pitch,source,pull){
      ${part('          const [x,y] = point(age);','\n        }\n      }\n    }\n  }\n  customElements.define')
        .replace('continue;', 'return;')
        .replace('point(Math.max(0,age-.039))','shortTrail(x,y,point(Math.max(0,age-.039)),r)')}
    }
}
${read('./wave.js').replace(/^export /gm,'')}`;
const js=read('./native.js').replace('/* ENGINE */',()=>engine).replace('/* PREFERENCE */',()=>read('./preference.js').replace(/^export /gm,'')).replace('FONT_DATA',read(path+'roboto-mono-latin.woff2','base64'))
  .replace('/* LIVE */',()=>[read('./spec.js').replace(/^export /gm,''),read('./local.js'),revealSource].join('\n'));
writeFileSync(new URL('./client.js',import.meta.url),js);
