// Canvas effects adapted from Voice Dust (MIT), copyright 2026 Voice Dust contributors.
window.__ModuleLoader__.load({id:'@local/voice-dust',factory(require){
  const React=require('react'), h=React.createElement;
  const name='conversation.input.activity';
  const micStyle={color:'#fff8e9',filter:'drop-shadow(0 0 0.65px rgb(53 45 32 / 85%)) drop-shadow(0 1px 1px rgb(53 45 32 / 32%))'};
  const micCss=`color:${micStyle.color};filter:${micStyle.filter};`;
    const clamp = n => Math.max(0, Math.min(1, n));
  const bell = x => Math.exp(-x*x);
  const glyphs = ' .,:;+il1xvszawkoe3Z8B#MW@';
  // Spatially stable seeds keep the lattice still while individual cells breathe.
  function noise(i) {
    const n = Math.sin(i * 123.4567 + 18.72) * 43758.5453;
    return n - Math.floor(n);
  }

class Dust {
  constructor(canvas,ink,variant,base){
    this.trace=canvas; this.ink=this.waveInk=ink; this.variant=variant;
    this.state={}; this.current=0; this.layoutData={step:10};
    if (base && CSS.supports('color',base) && this.trace.h) {
        // Keep the lower band warm while the crest and airborne particles cool.
        const h = this.trace.h;
        const wash = this.trace.getContext('2d').createLinearGradient(0,h*.59,0,h);
        wash.addColorStop(0,this.ink);
        wash.addColorStop(.48,this.ink);
        wash.addColorStop(.86,base);
        wash.addColorStop(1,base);
        this.waveInk = wash;
      }

    this.halo ??= document.createElement('canvas');
      this.halo.width = this.halo.height = 64;
      const ctx = this.halo.getContext('2d');
      const glow = ctx.createRadialGradient(32,32,0,32,32,32);
      glow.addColorStop(0,'rgba(255,255,255,.82)');
      glow.addColorStop(.21,'rgba(255,255,255,.36)');
      glow.addColorStop(.52,'rgba(255,255,255,.09)');
      glow.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0,0,64,64);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = this.ink;
      ctx.fillRect(0,0,64,64);
    }


      glint(c,x,y,r,alpha) {
      const a = c.globalAlpha;
      c.globalAlpha = clamp(a*alpha);
      c.drawImage(this.halo,x-r,y-r,2*r,2*r);
      c.globalAlpha = a;
    }

    // Rounded corners and a diffuse halo keep the tiles soft at small sizes.
    tile(c,x,y,size) {
      c.beginPath();
      c.roundRect(x-size/2,y-size/2,size,size,size*.29);
      c.fill();
    }

    // A fixed grid carries the voice. Only small sparks leave its crest.
    // All three styles share the voice envelope and landing times.
    wave(t,level,still) {
      const {w,h} = this.trace, c = this.trace.getContext('2d');
      const variant = this.variant;
      const ascii = variant === 'ascii', tiles = variant === 'tiles';
      const pitch = Math.min(5.6, Math.max(3.4, w/116));
      const dy = ascii ? pitch*1.72 : pitch;
      const cols = Math.max(1,Math.floor(w*.415/pitch));

      const beat = this.accent;
      if (level<.01) t=0;
      const drift = .043*Math.sin(4.1*t)+.027*Math.sin(7.4*t+.6);
      const center = w*(.5+drift);
      const distance = h-this.lineY;
      const second = this.current>0;
      const amplitude = Math.min(distance*(second ? .51 : .64),distance-(second ? 1.65 : .66)*this.layoutData.step);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = this.waveInk;
      c.font = '500 '+pitch*1.62+'px "Dust Mono", monospace';
      const tick = Math.floor(t*11);
      const profile = u => {
        const width = .244+.065*Math.sin(5.8*t)+.048*(1-level);
        const main = .74*bell(u/width);
        const side = .18*bell((u-.27)/.29)+.16*bell((u+.31)/.29);
        return (main+side)*(.99+.044*Math.sin(21*u-7*t)+.045*Math.sin(28*u+5*t));
      };
      const tops = tiles ? [] : null;
      for (let i=-cols;i<=cols;i++) {
        const x = i/cols;
        const px = w/2+i*pitch;
        const u = (px-center)/(.415*w);
        const fade = clamp((1-Math.abs(x))*5);
        const height = (.98+profile(u)*level*amplitude/dy)*fade;
        if (tiles) {
          // Stagger columns, then lock each new block to the grid.
          const stack = height + (noise(i*37)-.5)*level*1.55*fade;
          const rows = Math.round(stack);
          const top = h-pitch*(rows-.32);
          if (rows && Math.abs(px-center)<pitch*4.6) tops.push([px,top]);
          for (let j=0;j<rows;j++) {
            const cap = j===rows-1;
            const y = h-pitch*(j+.68);
            const flash = bell((rows-j-1-(t*10)%8)/1.25);
            const seed = noise(i*79+j*11);
            const shimmer = .5+.5*Math.sin(t*10+seed*19+j*.8);
            const light = clamp(.38*seed+.40*shimmer+.22*flash+.11*beat);
            const hot = cap ? .85+.15*shimmer : clamp((light-.49)*3.9);
            const size = pitch*(.47+.16*light+.16*hot);
            c.globalAlpha = clamp((.3+.7*hot+.22*light)*(.12+.88*clamp(level*3))*fade);
            if (!still) this.glint(c,px,y,pitch*(1.09+.59*hot),.26+.46*hot);
            this.tile(c,px,y,size);
          }
          continue;
        }
        for (let j=0;j<height+.3;j++) {
          const id = i*137+j*17;
          const pulse = .5+.5*Math.sin(t*10+noise(id)*20);
          const band = .5+.5*Math.sin(j*1.33+Math.abs(u)*7-t*17);
          const light = .36*pulse+.44*noise(id+119)+.2*band;
          const sparkle = clamp((light+.075*beat+.065*band-.56)*7);
          const strength = clamp(height-j-.12)*clamp(1.27-Math.abs(x))*(.14+.86*Math.sqrt(level));
          if (strength<.01) continue;
          const py = h-dy*(j+.74)-dy*.1*band*beat;
          if (ascii) {
            // Keep the type lit. Only the silhouette and silence fade the ink.
            // Let the halo carry the beat without blinking out individual letters.
            const coverage = clamp((height-j-.12)*7)*clamp((1-Math.abs(x))*12);
            c.globalAlpha = coverage*(.16+.84*clamp(level*6))*(.94+.06*light);
            if (!still) this.glint(c,px,py,pitch*(1.24+.5*sparkle),.24+.43*sparkle+.13*beat);
            const density = clamp(.06+strength*.53+light*.2+.30*noise(id+Math.floor((tick+noise(id)*5)/3)));
            const glyph = glyphs[Math.floor(density*(glyphs.length-1))];
            c.fillText(glyph,px,py);
            if (c.globalAlpha>.8) c.fillText(glyph,px,py);
          } else {
            c.globalAlpha = clamp(strength*(.34+light*light*1.7+.75*sparkle))*clamp(1.72-1.13*Math.abs(x));
            if (!still && sparkle>.08) this.glint(c,px,py,pitch*(1.14+.57*sparkle),sparkle*(.76+.22*beat));
            const radius = pitch*(.085+strength*(.062*light+.26*sparkle+.035*beat));
            c.beginPath(); c.arc(px,py,radius,0,2*Math.PI); c.fill();
          }
        }
      }
      c.fillStyle = this.ink;

      return {center,crest:h-level*amplitude*profile(0),pitch,tops};
    }
    // Reuse upstream lift() shading. The caller supplies a moving bar's landing point.
    particle(c,point,age,id,i,pitch,source,pull){
                const [x,y] = point(age);
          const light = noise(id+127);
          c.globalAlpha = clamp(age*6)*clamp((1-age)*9)*pull*(.55+.45*light);
          if (source) {
            // Shed one tile at a time. Rotate a quarter turn and shrink into the type.
            const turn = age*age*(3-2*age);
            const size = pitch*(.77-.57*turn);
            c.save();
            c.translate(x,y);
            c.rotate((i%2 ? 1 : -1)*turn*Math.PI/2);
            this.glint(c,0,0,size*2.2,.64);
            this.tile(c,0,0,size);
            c.restore();
            return;
          }
          const r = pitch*(.112+.092*light);
          const [tx,ty] = shortTrail(x,y,point(Math.max(0,age-.039)),r);
          const trail = c.createLinearGradient(tx,ty,x,y);
          trail.addColorStop(0,'transparent');
          trail.addColorStop(1,this.ink);
          c.strokeStyle = trail;
          c.lineWidth = r*.84;
          c.beginPath(); c.moveTo(tx,ty); c.lineTo(x,y); c.stroke();
          this.glint(c,x,y,r*4.8,.66);
          c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
    }
}
// One native 50 ms audio sample defines a blueprint, never a visible bar.
const FIRST=240,WINDOW=4000;
class HistoryWave {
  tick=-1;
  level=0;
  peak=0;
  pending=[];
  bars=[];
  push(now,amplitude){
    const tick=Math.floor(now/50);
    if(tick!==this.tick){
      if(this.peak>0&&tick-this.tick<=2)this.pending.push({born:(this.tick+1)*50,value:this.peak});
      if(tick-this.tick>2)this.level=0;
      this.peak=0;this.tick=tick;
    }
    const raw=Number.isFinite(amplitude)?amplitude:0;
    const target=Math.min(1,Math.max(0,(raw-.002)*5.1))**.78;
    const dt=this.last===undefined?50:Math.max(0,now-this.last);
    this.last=now;
    this.level+=(target-this.level)*(1-Math.exp(-dt/(target>this.level?19:80)));
    if(this.level<.012)this.level=0;
    this.peak=Math.max(this.peak,this.level);
  }
}

// Each flight carries one contiguous slice. The first deposits a nucleus;
// successive pairs extend opposite ends, merging into one smooth stroke.
function planBar(born,value){
  const steps=Math.max(1,Math.ceil(value*7));
  const parts=[{side:0,from:0,to:0,arrival:born+FIRST}];
  for(let i=1;i<=steps;i++)for(const side of [-1,1]){
    const arrival=born+FIRST+65*i+(side===1?28:0);
    parts.push({side,from:i===1?0:side*(i-1)/steps,to:side*i/steps,arrival});
  }
  return {born,value,parts,deposits:0,upper:0,lower:0};
}

function settle(bar,now){
  while(bar.deposits<bar.parts.length){
    const part=bar.parts[bar.deposits];
    if(now<part.arrival)break;
    if(part.side<0)bar.upper=part.to;
    if(part.side>0)bar.lower=part.to;
    bar.deposits++;
    bar.hit=part;
  }
}

function destination(bar,now,w){
  return w-(.5+Math.max(0,now-bar.born-FIRST)/50)*w/80;
}

// Predict the landing column once, as Voice Dust predicts the future text cursor.
function flightPath(bar,s,w,h){
  const x0=s.x*w,y0=s.y*h,mid=h*.145;
  const x1=destination(bar,s.arrival,w),y1=mid+s.to*bar.value*(mid-3);
  const lift=s.lift*h,spread=s.spread*h;
  return u=>{
    const v=1-u;
    const x=x0+(x1-x0)*u*(.54+.46*u)+spread*3*u*v;
    const y=y0*v*v*v+3*v*v*u*(y0-lift)+3*v*u*u*(y1-lift*.35)+y1*u*u*u;
    return [x,y+spread*.33*v];
  };
}

// Unlike the original text card, a wide composer can span hundreds of pixels
// in a single flight. Keep the translucent trail shorter than one diameter.
function shortTrail(x,y,[tx,ty],r){
  const dx=tx-x,dy=ty-y;
  const scale=Math.min(1,1.65*r/Math.max(.001,Math.hypot(dx,dy)));
  return [x+dx*scale,y+dy*scale];
}

function drawWave(dust,history,now,still){
  const canvas=dust.trace,c=canvas.getContext('2d'),w=canvas.w,h=canvas.h;
  const mid=h*.145,dx=w/80,strength=clamp(history.level*1.38),t=still?0:now/1000;
  c.clearRect(0,0,w,h);c.save();
  dust.lineY=h*.30;dust.accent=still?0:strength;
  const {center,crest,pitch,tops}=dust.wave(t,strength>0 ? .24+.76*Math.sqrt(strength) : 0,still);
  c.restore();c.save();c.strokeStyle=c.fillStyle=dust.ink;c.lineCap='round';
  for(const sample of history.pending){
    if(now-sample.born<WINDOW+FIRST)history.bars.push(planBar(sample.born,sample.value));
  }
  history.pending.length=0;
  while(history.bars.length&&now-history.bars[0].born>WINDOW+FIRST)history.bars.shift();
  const tile=dust.variant==='tiles',width=Math.min(3,dx*.58);
  for(const bar of history.bars){
    settle(bar,now);
    const x=destination(bar,now,w),span=bar.value*(mid-3);
    // No baseline, no ghost of the target. Only landed material may be drawn.
    if(bar.deposits){
      const glow=still?0:clamp(1-(now-bar.hit.arrival)/100);
      c.globalAlpha=(.52+.48*Math.sqrt(bar.value))*(.58+.42*x/w);
      c.lineWidth=width;
      if(bar.deposits===1){
        c.beginPath();c.arc(x,mid,width/2,0,Math.PI*2);c.fill();
      }else{
        c.beginPath();c.moveTo(x,mid+bar.upper*span);c.lineTo(x,mid+bar.lower*span);c.stroke();
      }
      if(glow>0){
        const y=mid+bar.hit.to*span;
        c.globalAlpha=glow;dust.glint(c,x,y,7,.9);
        c.beginPath();c.arc(x,y,width*(.5+.36*glow),0,Math.PI*2);c.fill();
      }
    }
    if(still)continue;
    for(let j=bar.deposits;j<bar.parts.length;j++){
      const s=bar.parts[j],seed=bar.born*13+j*47;
      // Stagger launches within the packet without moving the assembly deadlines.
      const start=Math.max(bar.born+noise(seed+38)*Math.min(118,(s.arrival-bar.born)*.2),
        s.arrival-400*(.76+.43*noise(seed+21)));
      if(now<start)continue;
      if(s.start===undefined){
        const source=tops?.length?tops[Math.floor((j+.5)*tops.length/bar.parts.length)]:null;
        const step=h*.19;
        s.x=source?source[0]/w:center/w+.09*(noise(bar.born+15)-.5)+.15*(noise(seed+12)-.5);
        s.y=(source?source[1]:Math.min(h-pitch,crest+pitch*(noise(seed+32)*2-.45)))/h;
        s.lift=step*(.68+.72*noise(seed+18))/h;
        s.spread=step*(noise(seed+44)-.5)/h;
        s.start=start;
      }
      const age=(now-s.start)/(s.arrival-s.start);
      c.save();
      dust.particle(c,flightPath(bar,s,w,h),age,seed,j,pitch,tile,1);
      c.restore();
    }
  }
  c.restore();
}

  const variants=['ascii','dots','tiles'];
const palettes={
  auto:{},white:{ink:'#fafafa'},aqua:{ink:'#79eee1'},lilac:{ink:'#f2edff'},
  graphite:{ink:'#606269'},mistSand:{ink:'#b6c1ce',base:'#e3d6c5'}
};
function createPaletteStore(storage){
  return createPreference(storage,'voiceDust.palette',Object.keys(palettes));
}
function createPreference(storage,key='voiceDust.variant',choices=variants){
  const listeners=new Set();
  let state={variant:choices[0],temporary:false};
  const publish=(value,temporary=false)=>{
    const variant=choices.includes(value)?value:choices[0];
    if(state.variant===variant&&state.temporary===temporary)return;
    state={variant,temporary};
    for(const notify of listeners)notify();
  };
  const refresh=()=>{
    try{publish(storage().getItem(key))}catch{publish(state.variant,true)}
  };
  function select(value){
    if(!choices.includes(value))return;
    try{storage().setItem(key,value)}catch{publish(value,true);return}
    publish(value);
  }
  return {
    get:()=>state,select,
    cycle:()=>select(choices[(choices.indexOf(state.variant)+1)%choices.length]),
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
    connect(target){
      const sync=e=>{if(e.key===key||e.key===null)refresh()};
      target.addEventListener('storage',sync);refresh();
      return ()=>target.removeEventListener('storage',sync);
    }
  };
}

  const preference=createPreference(()=>window.localStorage);
  const usePreference=()=>React.useSyncExternalStore(preference.subscribe,preference.get);
  const paletteStore=createPaletteStore(()=>window.localStorage);
  const usePalette=()=>React.useSyncExternalStore(paletteStore.subscribe,paletteStore.get);
  const particleShadow='drop-shadow(0 0 1px color-mix(in srgb, var(--dsw-alias-label-primary, currentColor) 45%, transparent))';
  function voiceSpec(z){
  const codec={mode:'strict',typeSymbol:'string',create:()=>z.string(),jsonSchema:{type:'string'}};
  return {package:'@local/voice-dust',methods:{'voiceDust/run':{service:'voiceDust',description:'Owner-only on-device dictation',invocation:{kind:'direct'},parameters:[{name:'request',source:'json',codec,strictCodec:codec}],cancellation:{parameter:'signal'},result:codec}}};
}

function clientContribution(){
  const z=require('zod'),spec=voiceSpec(z),endpoint='voiceDust/run';
  const method=spec.methods[endpoint],codec=method.result;
  const input={create:()=>z.strictObject({request:z.string()}),jsonSchema:{type:'object',properties:{request:codec.jsonSchema},required:['request'],additionalProperties:false}};
  const descriptor={...method,id:spec.package+'#'+endpoint,namespace:'voiceDust',method:'run',parameters:[{...method.parameters[0],wire:'request'}],input:()=>input,
    invoke:(remote,args,signal)=>remote.voiceDust.run(args.request,signal)};
  return {package:spec.package,descriptors:[descriptor],methods:{[endpoint]:descriptor}};
}
const liveZh={mode:'听写模式',live:'本地实时听写',native:'原生听写',liveHint:'在这台 Mac 上识别普通话，边说边显示。停止后写入草稿。',nativeHint:'停止后按 DSH 语音设置转写，可能使用云端。',start:'开始本地实时听写',stop:'停止并写入草稿',cancel:'取消听写',waiting:'正在准备本地听写…',ending:'正在定稿…',empty:'没有听清，请重新录音。',permission:'无法使用麦克风，请检查设备及权限。',engine:'本地识别不可用，请检查中文语音模型或切换到原生听写。',conflict:'草稿已更改',insert:'插入文字'};
const liveEn={mode:'Dictation',live:'Live on device',native:'Native dictation',liveHint:'Stream Mandarin on this Mac. Stop to insert the transcript.',nativeHint:'Transcribe on stop using DSH settings, which may use cloud services.',start:'Start live Mandarin dictation',stop:'Stop and insert',cancel:'Cancel dictation',waiting:'Preparing local dictation…',ending:'Finishing…',empty:'No speech detected. Please try again.',permission:'Check microphone access and input device.',engine:'Check the local Chinese speech model or switch to native dictation.',conflict:'Draft changed',insert:'Insert text'};
Object.assign(liveZh,{listening:'正在聆听…',retry:'重新录音'});
Object.assign(liveEn,{listening:'Listening…',retry:'Retry recording'});
const modes=['live','native'];
const modeStore=createPreference(()=>window.localStorage,'voiceDust.mode',modes);
const useMode=()=>React.useSyncExternalStore(modeStore.subscribe,modeStore.get);
function Modes({t}){
  const {variant}=useMode(),group=React.useId();
  return h('fieldset',{style:{border:0,padding:0,margin:'12px 0',minWidth:0,fontSize:13}},
    h('legend',{style:{fontWeight:600,marginBottom:8}},t('mode')),
    modes.map(id=>h('label',{key:id,style:{display:'flex',gap:9,alignItems:'baseline',padding:'8px 10px',borderRadius:10,cursor:'pointer',background:id===variant?'var(--dsw-alias-interactive-bg-hover)':'transparent'}},
      h('input',{type:'radio',name:group,checked:id===variant,onChange:()=>modeStore.select(id)}),
      h('span',null,t(id),h('small',{style:{display:'block',lineHeight:1.6,fontSize:12,color:'var(--dsw-alias-label-secondary)'}},t(id+'Hint'))))));
}
function captureButton(title,icon,click,disabled=false){
  const paths={start:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6',cancel:'M6 6l12 12M6 18 18 6',stop:'M6 6h12v12H6Z'};
  return h('button',{type:'button',title,'aria-label':title,disabled,onClick:click,onMouseDown:e=>e.preventDefault(),
    onMouseEnter:e=>{e.currentTarget.style.background='var(--dsw-alias-interactive-bg-hover)'},
    onMouseLeave:e=>{if(icon==='start')e.currentTarget.style.background='transparent'},
    style:{flex:'none',width:30,height:30,display:'grid',placeItems:'center',padding:0,border:0,borderRadius:'50%',background:icon==='start'?'transparent':'var(--dsw-alias-interactive-bg-hover)',color:'inherit',cursor:disabled?'default':'pointer',opacity:disabled?.5:1}},
    h('svg',{width:18,height:18,style:icon==='start'?micStyle:undefined,viewBox:'0 0 24 24',fill:icon==='stop'?'currentColor':'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:paths[icon]})));
}
function LocalInput({translate:t,locked,inputActions,onActiveChange,useMicrophoneDevice,call}){
  const device=useMicrophoneDevice(v=>v.id);
  const active=React.useRef(null);
  const [phase,setPhase]=React.useState('idle'),[text,setText]=React.useState('');
  const expanded=phase!=='idle';
  React.useLayoutEffect(()=>{onActiveChange(expanded);return ()=>onActiveChange(false)},[expanded,onActiveChange]);
  const release=React.useCallback(()=>{
    const s=active.current;active.current=null;
    if(!s)return;
    s.stopAudio();clearTimeout(s.hold);
    if(!s.done)void call({op:'cancel',id:s.id}).catch(()=>{});
  },[call]);
  const cancel=React.useCallback(()=>{release();setText('');setPhase('idle')},[release]);
  React.useEffect(()=>{
    const escape=e=>{if(e.key==='Escape'&&active.current){e.preventDefault();cancel()}};
    const blur=()=>{if(active.current&&!active.current.ending)cancel()};
    const hide=()=>{if(document.hidden)blur()};
    document.addEventListener('keydown',escape);document.addEventListener('visibilitychange',hide);window.addEventListener('blur',blur);
    return ()=>{document.removeEventListener('keydown',escape);document.removeEventListener('visibilitychange',hide);window.removeEventListener('blur',blur);release()};
  },[release,cancel]);
  function fail(s,key){if(active.current===s){release();setPhase(key)}}
  async function finish(){
    const s=active.current;if(!s||s.ending)return;
    s.ending=true;s.stopAudio();setPhase('ending');
    try{
      await s.queue;
      if(active.current!==s)return;
      const result=await call({op:'finish',id:s.id});
      if(active.current!==s)return;
      s.done=true;
      const final=result.text.trim().replace(/ +([，。！？：；、])/gu,'$1');
      if(!final)return fail(s,'empty');
      setText(final);
      s.final=final;
      s.commit=()=>{
        if(active.current!==s)return;
        release();setPhase(inputActions.insertText(final,s.span)?'idle':'conflict');
      };
      s.hold=setTimeout(s.commit,s.settled===final||matchMedia('(prefers-reduced-motion: reduce)').matches?100:LiveDust.HOLD_MS);
    }catch{fail(s,'engine')}
  }
  async function start(){
    if(locked||active.current)return;
    const s={id:crypto.randomUUID(),span:inputActions.captureInsertion(),queue:Promise.resolve(),pending:0,level:0,
      amplitude:()=>s.level,stopAudio(){
        clearTimeout(s.timer);s.level=0;
        if(s.processor){s.processor.onaudioprocess=null;s.processor.disconnect();s.processor=null}
        s.stream?.getTracks().forEach(track=>track.stop());s.stream=null;
        if(s.context){void s.context.close().catch(()=>{});s.context=null}
      }};
    active.current=s;setPhase('waiting');setText('');
    try{
      s.context=new AudioContext({sampleRate:16000});
      const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,...(device?{deviceId:{exact:device}}:{})}});
      if(active.current!==s){stream.getTracks().forEach(track=>track.stop());return}
      s.stream=stream;stream.getAudioTracks()[0].onended=()=>fail(s,'permission');
      await s.context.resume();
      if(active.current!==s)return;
      s.opened=true;
      await call({op:'start',id:s.id});
      if(active.current!==s){void call({op:'cancel',id:s.id}).catch(()=>{});return}
      // Hardware resampling is handled by Web Audio. Never play mic samples to the output.
      const node=s.processor=s.context.createScriptProcessor(1024,1,1);
      node.onaudioprocess=e=>{
        if(active.current!==s||s.ending)return;
        if(++s.pending>48)return fail(s,'engine');
        const samples=e.inputBuffer.getChannelData(0),pcm=new Int16Array(samples.length);
        let sum=0;
        for(let i=0;i<samples.length;i++){const v=Math.max(-1,Math.min(1,samples[i]));pcm[i]=Math.round(v*(v<0?32768:32767));sum+=v*v}
        s.level=Math.sqrt(sum/samples.length);
        const encoded=btoa(String.fromCharCode(...new Uint8Array(pcm.buffer)));
        s.queue=s.queue.then(async()=>{
          if(active.current!==s)return;
          const result=await call({id:s.id,op:'data',pcm:encoded});s.pending--;
          if(active.current===s)setText(result.text.trim().replace(/ +([，。！？：；、])/gu,'$1'));
        }).catch(()=>fail(s,'engine'));
      };
      s.context.createMediaStreamSource(stream).connect(node);node.connect(s.context.destination);
      setPhase('recording');s.timer=setTimeout(finish,300000);
    }catch{fail(s,s.opened?'engine':'permission')}
  }
  if(!expanded)return captureButton(t('start'),'start',start,locked);
  const show=(phase==='recording'||phase==='ending')&&active.current;
  return h('div',{'data-voice-activity':phase,style:{display:'flex',alignItems:'center',flex:'1 1 auto',minWidth:0,width:'100%',gap:6}},
    captureButton(t('cancel'),'cancel',cancel),
    show?h(LiveDust,{text,recording:active.current,label:t('cycle'),placeholder:t('listening'),onSettled:value=>{
      const s=active.current;if(!s)return;s.settled=value;if(s.final===value)s.commit();
    }}):h('span',{role:'status',style:{flex:1,fontSize:13}},t(phase)),
    show&&h('span',{'aria-live':'polite',style:{position:'absolute',width:1,height:1,overflow:'hidden',clipPath:'inset(50%)'}},text),
    phase==='recording'&&captureButton(t('stop'),'stop',finish),
    phase==='ending'&&h('span',{role:'status',style:{fontSize:12,color:'var(--dsw-alias-label-secondary)'}},t('ending')),
    ['permission','engine','empty'].includes(phase)&&captureButton(t('retry'),'start',start,locked),
    phase==='conflict'&&h('button',{type:'button',onClick:()=>{if(inputActions.insertText(text,inputActions.captureInsertion()))cancel()}},t('insert')),
    phase==='engine'&&h('button',{type:'button',onClick:()=>modeStore.select('native')},t('native')));
}

/*! Voice Dust
MIT License

Copyright (c) 2026 Voice Dust contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// Voice Dust live-text adapter. The renderer below is assembled from the vendored
// upstream component by reveal-build.mjs; this file owns timing and React lifecycle.
const LiveDust=(()=>{
  const clamp = n => Math.max(0, Math.min(1, n));
  const bell = x => Math.exp(-x*x);
  const glyphs = ' .,:;+il1xvszawkoe3Z8B#MW@';
  // Spatially stable seeds keep the lattice still while individual cells breathe.
  function noise(i) {
    const n = Math.sin(i * 123.4567 + 18.72) * 43758.5453;
    return n - Math.floor(n);
  }

  class VoiceDust extends HTMLElement {
    static observedAttributes = ['variant','accent-color','theme','base-color'];
    constructor() {
      super();
      this.attachShadow({mode:'open'}).innerHTML = `
        <style>
          :host { display:block; position:relative; container-type:inline-size;
            isolation:isolate; font-family:var(--dust-font,"Roboto Mono",monospace);
            color:var(--dust-ink,#fafafa); }
          :host([theme="light"]) {
            --dust-surface:#e5e6e9; --dust-control:#ccced3; --dust-ink:#35373c;
          }
          :host([theme="light"]) .trace {
            filter:drop-shadow(0 1px 1px #3b405070) drop-shadow(0 0 3px #3b40504d);
          }
          :host([theme="light"]) .lamp { box-shadow:0 0 0 1px #34374633,0 1px 3px #34374655 }
          :host([theme="light"][accent-color="#606269"]) .trace { filter:none }
          .panel { background:var(--dust-surface,#212121); border-radius:5cqw;
            height:max(31cqw,136px); overflow:hidden; position:relative;
            box-shadow:inset 0 1px 1px #ffffff0b,inset 0 0 0 1px #ffffff05; }
          .row { display:flex; align-items:center; position:absolute; inset:0 4.3% auto;
            height:max(12cqw,52px); gap:3cqw; }
          .line { min-width:0; flex:1; position:relative; font-size:max(3.02cqw,15px);
            letter-spacing:-.045em; line-height:1.4; height:1.4em; }
          .viewport { overflow:hidden; height:2.8em; max-width:76cqw }
          .text { white-space:pre; line-height:1.4em }
          .text span { display:block; overflow:hidden; height:1.4em }
          .time { font-size:max(2.18cqw,12px); opacity:.64; font-variant-numeric:tabular-nums; }
          .lamp { display:inline-block; width:.43em; height:.43em; border-radius:50%;
            background:currentColor; margin-right:.5em; vertical-align:.16em; }
          canvas { position:absolute; width:100%; pointer-events:none; }
          .trace { height:100%; bottom:0; left:0; }
          button { position:absolute; right:3.2%; bottom:14%; border-radius:50%;
            width:max(44px,9.8cqw); aspect-ratio:1; border:0; padding:0;
            color:inherit; background:var(--dust-control,#343434);
            cursor:pointer; display:grid; place-items:center; }
          button:hover { filter:brightness(1.22) }
          button:focus-visible { outline:2px solid currentColor; outline-offset:3px }
          button:before { content:""; width:21%; aspect-ratio:1; border-radius:20%; background:currentColor }
          button.play:before { border-radius:0; width:24%; transform:translateX(10%);
            clip-path:polygon(0 0,100% 50%,0 100%) }
          button[hidden] { display:none }
        </style>
        <div class="panel">
          <canvas class="trace" aria-hidden="true"></canvas>
          <div class="row">
            <div class="line"><div class="viewport"><div class="text"></div></div></div>
            <div><i class="lamp"></i><span class="time">0:00</span></div>
          </div>
          <button type="button" hidden></button>
        </div>`;
      const get = selector => this.shadowRoot.querySelector(selector);
      this.trace = get('.trace');
      this.label = get('.text');
      this.time = get('.time');
      this.button = get('button');
      this.button.onclick = () => this.dispatchEvent(new CustomEvent('dust-toggle',{bubbles:true}));
      this.resize = new ResizeObserver(() => this.measure());
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      this.refresh = () => this.render(this.state);
      this.state = {text:'', seconds:0, level:0, progress:1};
    }

    connectedCallback() {
      this.resize.observe(this);
      this.motion.addEventListener('change',this.refresh);
      this.measure();
      document.fonts.ready.then(()=>{ if (this.isConnected) this.measure(); });
    }
    disconnectedCallback() {
      this.resize.disconnect();
      this.motion.removeEventListener('change',this.refresh);
    }
    attributeChangedCallback(name) {
      if (!this.isConnected) return;
      if (name==='accent-color' || name==='base-color') this.updateColor();
      this.refresh();
    }

    measure() {
      const scale = Math.min(devicePixelRatio || 1, 2);
      const panelBox = this.trace.getBoundingClientRect();
      this.trace.width = Math.round(panelBox.width*scale);
      this.trace.height = Math.round(panelBox.height*scale);
      this.trace.getContext('2d').scale(scale,scale);
      this.trace.w = panelBox.width;
      this.trace.h = panelBox.height;
      const lineBox = this.label.parentElement.parentElement.getBoundingClientRect();
      this.lineX = lineBox.left-panelBox.left;
      this.lineY = lineBox.top-panelBox.top+lineBox.height*.5;
      this.updateColor();
      this.layoutData = null;
      this.refresh();
    }

    updateColor() {
      const color = this.getAttribute('accent-color');
      this.ink = color && CSS.supports('color',color) ? color : '#fafafa';
      const base = this.getAttribute('base-color');
      this.waveInk = this.ink;
      if (base && CSS.supports('color',base) && this.trace.h) {
        // Keep the lower band warm while the crest and airborne particles cool.
        const h = this.trace.h;
        const wash = this.trace.getContext('2d').createLinearGradient(0,h*.59,0,h);
        wash.addColorStop(0,this.ink);
        wash.addColorStop(.48,this.ink);
        wash.addColorStop(.86,base);
        wash.addColorStop(1,base);
        this.waveInk = wash;
      }
      this.shadowRoot.querySelector('.lamp').style.color=this.ink;
      // Cache one soft halo instead of running a blur filter for every light.
      this.halo ??= document.createElement('canvas');
      this.halo.width = this.halo.height = 64;
      const ctx = this.halo.getContext('2d');
      const glow = ctx.createRadialGradient(32,32,0,32,32,32);
      glow.addColorStop(0,'rgba(255,255,255,.82)');
      glow.addColorStop(.21,'rgba(255,255,255,.36)');
      glow.addColorStop(.52,'rgba(255,255,255,.09)');
      glow.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0,0,64,64);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = this.ink;
      ctx.fillRect(0,0,64,64);
    }

    // Host owns the clock, media and controls. Sending the same state redraws the same frame.
    render(frame) {
      this.state = {...this.state,...frame};
      if (!this.isConnected || !this.trace.w) return;
      const {text,seconds,level,progress,action,playing} = this.state;
      const sec = Math.max(0,Math.floor(seconds));
      const stamp = Math.floor(sec/60) + ':' + String(sec%60).padStart(2,'0');
      if (this.time.textContent !== stamp) this.time.textContent = stamp;
      if (this.action !== action || this.playing !== playing) {
        this.action = action;
        this.playing = playing;
        this.button.hidden = !action;
        this.button.setAttribute('aria-label',action || '');
        this.button.classList.toggle('play',!playing);
        this.shadowRoot.querySelector('.lamp').style.opacity = playing === false ? .25 : 1;
      }
      const reduced = this.motion.matches;
      const t = reduced ? 0 : seconds;
      this.accent = reduced ? 0 : clamp(this.state.accent ?? (level-.44)*1.8)*clamp(level*3);
      this.caption(t, reduced ? 1 : clamp(progress));
      this.wave(t, reduced ? Math.round(clamp(level)*4)/4 : clamp(level), reduced);
    }

    // Measure only when the phrase, font size or container changes. Sample
    // real ink pixels once so that loose sparks settle on letter strokes.
    layout(text) {
      const style = getComputedStyle(this.label);
      const step = parseFloat(style.lineHeight);
      const width = this.label.getBoundingClientRect().width;
      const sheet = document.createElement('canvas');
      sheet.width = Math.max(1,Math.ceil(width));
      sheet.height = Math.ceil(step);
      const ink = sheet.getContext('2d',{willReadFrequently:true});
      ink.font = style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
      ink.letterSpacing = style.letterSpacing;
      ink.textBaseline = 'middle';
      const measure = str => ink.measureText(str).width;
      const lines = [];
      let line = '', total = 0;
      const commit = () => {
        const node = document.createElement('span');
        node.textContent = line;
        const size = measure(line);
        ink.clearRect(0,0,sheet.width,step);
        ink.fillText(line,0,step*.53);
        const pixels = ink.getImageData(0,0,sheet.width,sheet.height).data;
        const dots = [];
        for (let x=0;x<sheet.width;x+=2) {
          for (let y=0;y<step;y+=2) {
            if (pixels[4*(y*sheet.width+x)+3]>90) dots.push([x,y-step/2]);
          }
        }
        lines.push({node,start:total,size,dots});
        total += size;
        line = '';
      };
      const segmenter = typeof Intl.Segmenter === 'function' ?
        new Intl.Segmenter(undefined,{granularity:'grapheme'}) : null;
      for (const word of text.match(/\S+\s*|\s+/gu) || []) {
        if (line && measure(line+word.trimEnd())>width-1) commit();
        if (measure(word.trimEnd())<=width-1) { line+=word; continue }
        const parts = segmenter ? Array.from(segmenter.segment(word),p=>p.segment) : Array.from(word);
        for (const part of parts) {
          if (line && measure(line+part)>width-1) commit();
          line+=part;
        }
      }
      if (line || !lines.length) commit();
      this.label.replaceChildren(...lines.map(line=>line.node));
      
      const edges=[0];
      for(const row of lines){
        let part='';
        for(const glyph of splitGraphemes(row.node.textContent)){
          part+=glyph;
          edges.push(row.start+measure(part));
        }
      }
      this.layoutData = {lines,total,step,width,edges};
    }

    caption(t,p) {
      const {text,waiting=false,rate=0} = this.state;
      if (!this.layoutData || text!==this.phrase) {
        this.layout(text);
        this.phrase = text;
      }
      const {lines,total,step,width} = this.layoutData;
      const tiles = this.getAttribute('variant')==='tiles';
      
      const position = fraction => {
        const edges=this.layoutData.edges;
        const at=clamp(fraction)*(edges.length-1),i=Math.floor(at);
        return edges[i]+(at-i)*((edges[i+1]??edges[i])-edges[i]);
      };
      this.cursor = position(p);
      this.stableEdge = Math.min(this.cursor,position(this.state.stable??0));
      this.speed = this.motion.matches ? 0 : total*clamp(rate);
      let current = lines.findIndex(l=>l.start+l.size>this.cursor);
      if (current<0) current=lines.length-1;
      this.first = Math.max(0,current-1);
      this.label.style.opacity = waiting ? '.43' : '1';
      this.label.style.transform = 'translateY('+(-this.first*step)+'px)';
      const c = this.trace.getContext('2d');
      c.clearRect(0,0,this.trace.w,this.trace.h);
      c.fillStyle = this.ink;
      for (let i=0;i<lines.length;i++) {
        const {node,start,size,dots} = lines[i];
        const edge = this.cursor-start;
        const tail = Math.min(step*2.25,total*.22);
        const feather = Math.min(tail,(total-this.cursor)*2);
        const end = edge;
        const complete = p>=1 || edge>=size+feather;
        // Live extension: never fade strokes already belonging to the stable prefix.
        // An initial phrase has stable = 0 and therefore keeps the original mask verbatim.
        const floor = this.stableEdge;
        const settle = Math.max(0,Math.min(size,floor-start));
        const fade = settle>0 ? Math.max(end-feather,settle) : end-feather;
        node.style.visibility = edge<=0 && !complete ? 'hidden' : 'visible';
        node.style.maskImage = complete ? '' : 'linear-gradient(90deg,black '+fade+'px,transparent '+end+'px)';
        if (i<this.first || i>this.first+1 || edge<=0 || complete) continue;
        const cy = this.lineY+(i-this.first)*step;
        for (let j=0;j<dots.length;j++) {
          const [x,y] = dots[j];
          if (start+x<this.stableEdge) continue;
          const a = (edge-x)/tail;
          if (a<0 || a>1 || noise(j+19)<.65) continue;
          const wobble = (1-a)*step*.23;
          const px = this.lineX+x+wobble*Math.cos(t*8+j);
          const py = cy+y+wobble*Math.sin(t*9+j*2);
          c.globalAlpha = clamp((1-a)*1.7)*clamp(feather/step)*(.37+.63*noise(j+91));
          this.glint(c,px,py,step*.22,.6);
          const r = step*(.022+.024*noise(j));
          if (tiles) this.tile(c,px,py,2*r);
          else { c.beginPath(); c.arc(px,py,r,0,Math.PI*2); c.fill(); }
        }
      }
      c.globalAlpha=1;
      this.current = current;
    }

    glint(c,x,y,r,alpha) {
      const a = c.globalAlpha;
      c.globalAlpha = clamp(a*alpha);
      c.drawImage(this.halo,x-r,y-r,2*r,2*r);
      c.globalAlpha = a;
    }

    // Rounded corners and a diffuse halo keep the tiles soft at small sizes.
    tile(c,x,y,size) {
      c.beginPath();
      c.roundRect(x-size/2,y-size/2,size,size,size*.29);
      c.fill();
    }

    // A fixed grid carries the voice. Only small sparks leave its crest.
    // All three styles share the voice envelope and landing times.
    wave(t,level,still) {
      const {w,h} = this.trace, c = this.trace.getContext('2d');
      const variant = this.getAttribute('variant');
      const ascii = variant === 'ascii', tiles = variant === 'tiles';
      const pitch = tiles ? Math.max(5.6,w/72) : Math.max(ascii ? 5 : 4.2,w/(ascii ? 94 : 88));
      const dy = ascii ? pitch*1.72 : pitch;
      const cols = Math.max(1,Math.floor(w*.415/pitch));
      const pull = still || this.state.waiting ? 0 : clamp(this.state.pull ?? 1)*clamp(level*3);
      const beat = this.accent;
      if (level<.01) t=0;
      const drift = .043*Math.sin(4.1*t)+.027*Math.sin(7.4*t+.6);
      const center = w*(.5+drift);
      const distance = h-this.lineY;
      const second = this.current>0;
      const amplitude = Math.min(distance*(second ? .51 : .64),distance-(second ? 1.65 : .66)*this.layoutData.step);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = this.waveInk;
      c.font = '500 '+pitch*1.62+'px "Dust Mono", monospace';
      const tick = Math.floor(t*11);
      const profile = u => {
        const width = .244+.065*Math.sin(5.8*t)+.048*(1-level);
        const main = .74*bell(u/width);
        const side = .18*bell((u-.27)/.29)+.16*bell((u+.31)/.29);
        return (main+side)*(.99+.044*Math.sin(21*u-7*t)+.045*Math.sin(28*u+5*t));
      };
      const tops = tiles ? [] : null;
      for (let i=-cols;i<=cols;i++) {
        const x = i/cols;
        const px = w/2+i*pitch;
        const u = (px-center)/(.415*w);
        const fade = clamp((1-Math.abs(x))*5);
        const height = (.98+profile(u)*level*amplitude/dy)*fade;
        if (tiles) {
          // Stagger columns, then lock each new block to the grid.
          const stack = height + (noise(i*37)-.5)*level*1.55*fade;
          const rows = Math.round(stack);
          const top = h-pitch*(rows-.32);
          if (rows && Math.abs(px-center)<pitch*4.6) tops.push([px,top]);
          for (let j=0;j<rows;j++) {
            const cap = j===rows-1;
            const y = h-pitch*(j+.68);
            const flash = bell((rows-j-1-(t*10)%8)/1.25);
            const seed = noise(i*79+j*11);
            const shimmer = .5+.5*Math.sin(t*10+seed*19+j*.8);
            const light = clamp(.38*seed+.40*shimmer+.22*flash+.11*beat);
            const hot = cap ? .85+.15*shimmer : clamp((light-.49)*3.9);
            const size = pitch*(.47+.16*light+.16*hot);
            c.globalAlpha = clamp((.3+.7*hot+.22*light)*(.12+.88*clamp(level*3))*fade);
            if (!still) this.glint(c,px,y,pitch*(1.09+.59*hot),.26+.46*hot);
            this.tile(c,px,y,size);
          }
          continue;
        }
        for (let j=0;j<height+.3;j++) {
          const id = i*137+j*17;
          const pulse = .5+.5*Math.sin(t*10+noise(id)*20);
          const band = .5+.5*Math.sin(j*1.33+Math.abs(u)*7-t*17);
          const light = .36*pulse+.44*noise(id+119)+.2*band;
          const sparkle = clamp((light+.075*beat+.065*band-.56)*7);
          const strength = clamp(height-j-.12)*clamp(1.27-Math.abs(x))*(.14+.86*Math.sqrt(level));
          if (strength<.01) continue;
          const py = h-dy*(j+.74)-dy*.1*band*beat;
          if (ascii) {
            // Keep the type lit. Only the silhouette and silence fade the ink.
            // Let the halo carry the beat without blinking out individual letters.
            const coverage = clamp((height-j-.12)*7)*clamp((1-Math.abs(x))*12);
            c.globalAlpha = coverage*(.16+.84*clamp(level*6))*(.94+.06*light);
            if (!still) this.glint(c,px,py,pitch*(1.24+.5*sparkle),.24+.43*sparkle+.13*beat);
            const density = clamp(.06+strength*.53+light*.2+.30*noise(id+Math.floor((tick+noise(id)*5)/3)));
            const glyph = glyphs[Math.floor(density*(glyphs.length-1))];
            c.fillText(glyph,px,py);
            if (c.globalAlpha>.8) c.fillText(glyph,px,py);
          } else {
            c.globalAlpha = clamp(strength*(.34+light*light*1.7+.75*sparkle))*clamp(1.72-1.13*Math.abs(x));
            if (!still && sparkle>.08) this.glint(c,px,py,pitch*(1.14+.57*sparkle),sparkle*(.76+.22*beat));
            const radius = pitch*(.085+strength*(.062*light+.26*sparkle+.035*beat));
            c.beginPath(); c.arc(px,py,radius,0,2*Math.PI); c.fill();
          }
        }
      }
      c.fillStyle = this.ink;
      if (pull>0 && this.layoutData.total>0) this.lift(c,t,pull,center,h-level*amplitude*profile(0),pitch,tops);
    }

    lift(c,t,pull,center,crest,pitch,tops) {
      const {lines,total,step,width} = this.layoutData;
      const w = this.trace.w;
      const lead = this.speed;
      const since = this.state.flightTime ?? t;
      const period = .235, duration = .40;
      const index = Math.floor(since/period);
      // Predict each packet's landing from its remaining time. A packet
      // can already turn toward the next row as the previous one resolves.
      for (let k=index-2;k<=index;k++) {
        if (k<0) continue;
        const delay = k*period+.046*noise(k*29);
        const count = tops ? Math.min(tops.length, 4+k%3) : Math.round((18+22*noise(k+7))*Math.min(1,w/470));
        for (let i=0;i<count;i++) {
          const id = k*221+i;
          const life = duration*(.76+.43*noise(id+21));
          const age = (since-delay-.118*noise(id+38))/life;
          if (age<0 || age>=1) continue;
          const travel = Math.max(0,life*(1-age)-(this.state.landingDelay??0));
          const aim = this.cursor+lead*travel-step*noise(id+71)*.87;
          // Live extension: sparks may land in newly emerging text, not on its settled prefix.
          const stableFloor = Math.min(total,this.stableEdge+step*(.08+.32*noise(id+91)));
          const pos = Math.min(total,Math.max(stableFloor,aim));
          let row = lines.findIndex(line=>line.start+line.size>pos);
          if (row<0) row=lines.length-1;
          if (row<this.first || row>this.first+1) continue;
          const x1 = this.lineX+Math.min(pos-lines[row].start,width-step*.12);
          const y1 = this.lineY+step*(row-this.first);
          const source = tops && tops[Math.floor((i+.5)*tops.length/count)];
          const x0 = source ? source[0] : center+w*(.09*(noise(k+15)-.5)+.15*(noise(id+12)-.5));
          const y0 = source ? source[1] : Math.max(y1+step*.64,crest+pitch*(noise(id+32)*2-.45));
          const lift = step*(.68+.72*noise(id+18));
          const spread = step*(noise(id+44)-.5);
          const point = u => {
            const v=1-u;
            const x=x0+(x1-x0)*u*(.54+.46*u)+spread*3*u*v;
            const y=y0*v*v*v+3*v*v*u*(y0-lift)+3*v*u*u*(y1-lift*.35)+y1*u*u*u;
            return [x,y+spread*.33];
          };
          const [x,y] = point(age);
          const light = noise(id+127);
          c.globalAlpha = clamp(age*6)*clamp((1-age)*9)*pull*(.55+.45*light);
          if (source) {
            // Shed one tile at a time. Rotate a quarter turn and shrink into the type.
            const turn = age*age*(3-2*age);
            const size = pitch*(.77-.57*turn);
            c.save();
            c.translate(x,y);
            c.rotate((i%2 ? 1 : -1)*turn*Math.PI/2);
            this.glint(c,0,0,size*2.2,.64);
            this.tile(c,0,0,size);
            c.restore();
            continue;
          }
          const r = pitch*(.112+.092*light);
          const [tx,ty] = point(Math.max(0,age-.039));
          const trail = c.createLinearGradient(tx,ty,x,y);
          trail.addColorStop(0,'transparent');
          trail.addColorStop(1,this.ink);
          c.strokeStyle = trail;
          c.lineWidth = r*.84;
          c.beginPath(); c.moveTo(tx,ty); c.lineTo(x,y); c.stroke();
          this.glint(c,x,y,r*4.8,.66);
          c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
        }
      }
    }
  }
  // Register only our own tag so the upstream 'voice-dust' element can coexist.
  // Browsers require a registered custom element before it can be constructed.
  const LIVE_TAG='voice-dust-live-caption-v31';

  // Live captions arrive in bursts. Keep the original flight renderer, but pace the
  // newly arrived graphemes and leave the already visible prefix untouched.
  // The original's first four particles include #3, which lands at 357 ms.
  // Start revealing on its arrival, including small screens and tile mode.
  const LANDING_SEC=.118*noise(3+38)+.40*(.76+.43*noise(3+21));
  const REVEAL_SEC_PER_GRAPHEME=.145;
  const REVEAL_MIN_SEC=.32;
  const REVEAL_MAX_SEC=.76;
  const TAIL_SEC=.52;
  const PARTICLE_BOOST=.5;
  const BOOST_RELEASE=.18;

  let segmenter=null,checkedSegmenter=false;
  function splitGraphemes(value){
    const text=typeof value==='string'?value:value==null?'':String(value);
    if(!text)return [];
    if(!checkedSegmenter){
      checkedSegmenter=true;
      try{
        if(typeof Intl!=='undefined'&&typeof Intl.Segmenter==='function')
          segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'});
      }catch(_unavailable){}
    }
    return segmenter?Array.from(segmenter.segment(text),part=>part.segment):Array.from(text);
  }
  function commonPrefixLength(previous,next){
    const limit=Math.min(previous.length,next.length);
    let same=0;
    while(same<limit&&previous[same]===next[same])same++;
    return same;
  }
  function revealDuration(remaining){
    if(!(remaining>0))return 0;
    return Math.min(REVEAL_MAX_SEC,Math.max(REVEAL_MIN_SEC,remaining*REVEAL_SEC_PER_GRAPHEME));
  }
  function createAnimation(){
    return {target:null,parts:[],cursor:0,from:0,end:0,start:0,duration:0,stable:0,
      holdStart:null,settled:false,flightStart:null};
  }
  function retarget(animation,nextText,now){
    const value=typeof nextText==='string'?nextText:nextText==null?'':String(nextText);
    if(value===animation.target)return false;
    const oldParts=animation.parts;
    const nextParts=splitGraphemes(value);
    // Rebase the visible edge when Apple revises punctuation within an existing phrase.
    let stable=commonPrefixLength(oldParts,nextParts);
    let cursor=Math.min(animation.cursor,stable),i=stable,j=stable;
    const separator=/^[\s\p{P}]+$/u;
    while(i<oldParts.length&&j<nextParts.length){
      if(oldParts[i]===nextParts[j]){
        if(animation.cursor>=i)cursor=j+Math.min(1,animation.cursor-i);
        stable=++j;i++;
      }else if(separator.test(oldParts[i]))i++;
      else if(separator.test(nextParts[j]))j++;
      else break;
    }
    const count=nextParts.length;
    const continuing=animation.flightStart!==null&&animation.cursor<animation.end;
    if(cursor>=count)animation.flightStart=null;
    else if(!continuing)animation.flightStart=now;
    animation.parts=nextParts;
    animation.target=value;
    // A partial update is not proof the corresponding strokes have been painted.
    animation.stable=continuing?Math.min(animation.stable,cursor):cursor;
    animation.cursor=cursor;
    animation.from=cursor;
    animation.end=count;
    animation.start=Math.max(now,(animation.flightStart??now)+LANDING_SEC);
    animation.duration=revealDuration(count-cursor);
    animation.holdStart=null;
    animation.settled=false;
    return true;
  }
  function advance(animation,now,reduced){
    if(reduced){animation.cursor=animation.end;return 0;}
    if(animation.cursor>=animation.end)return 0;
    if(!(animation.duration>0)){animation.cursor=animation.end;return 0;}
    const elapsed=now-animation.start;
    if(elapsed>=animation.duration-1e-9){animation.cursor=animation.end;return 0;}
    const u=clamp(elapsed/animation.duration);
    animation.cursor=animation.from+(animation.end-animation.from)*u;
    return Math.max(0,animation.end-animation.cursor);
  }
  function progressRate(animation,reduced){
    if(reduced||animation.end<=0||animation.cursor>=animation.end||!(animation.duration>0))return 0;
    return (animation.end-animation.from)/(animation.duration*animation.end);
  }
  // Fraction of the target that must remain fully opaque while the tip advances.
  // When a burst is still catching up, the lock can never run ahead of the tip.
  function stableFraction(animation,reduced){
    if(animation.end<=0)return 1;
    return Math.min(animation.stable,animation.cursor)/animation.end;
  }
  function readAmplitude(recording){
    try{
      const value=Number(recording?.amplitude?.());
      return Number.isFinite(value)?clamp(value):0;
    }catch(_unavailable){return 0;}
  }
  function prefersChinese(){
    const language=(document.documentElement?.lang||navigator.language||'en').toLowerCase();
    return language.startsWith('zh');
  }
  function listeningLabel(){
    return prefersChinese()?'正在聆听…':'Listening…';
  }

  const PANEL_CSS=`
    :host {
      width:100%; height:100%;
      color:var(--dust-ink,var(--dsw-alias-label-primary,#fafafa));
      font-family:var(--dust-font,"Dust Mono","Roboto Mono",monospace);
    }
    .panel {
      background:transparent; border:0; border-radius:0; box-shadow:none;
      height:100%; min-height:108px;
    }
    .row { inset:0 8px auto; height:clamp(50px,8.4cqw,64px); gap:clamp(8px,3cqw,20px); }
    .line { font-size:clamp(15px,2.6cqw,19px); }
    .viewport { max-width:none; }
    .time { font-size:clamp(11px,1.55cqw,13px); white-space:nowrap; }
    .lamp { margin-right:.42em; }
    @container (max-width:360px) {
      .row { inset:0 4px auto; gap:8px; }
      .line { font-size:15px; }
      .time { font-size:11px; }
      .lamp { width:.38em; height:.38em; margin-right:.28em; }
    }
    @container (max-width:255px) {
      .time { display:none; }
    }
  `;

  // Public component contract: <LiveDust text={string} recording={{amplitude()}} />.
  // The optional onSettled callback fires once the target is fully revealed and all
  // airborne particles have had TAIL_MS to land. HOLD_MS is the conservative fixed
  // hold after a final transcript arrives (longest reveal plus the landing tail).
  // preference.cycle is in the same
  // factory scope in native.js and keeps particle switching clickable, as before.
  function LiveDust({text='',recording,onSettled,label,placeholder}={}){
    const {variant}=usePreference();
    const slotRef=React.useRef(null);
    const stateRef=React.useRef(null);
    if(stateRef.current===null)stateRef.current={};
    const state=stateRef.current;
    state.text=text;
    state.recording=recording;
    state.callback=onSettled;
    state.label=label;
    state.placeholder=placeholder;
    state.variant=variant;

    React.useLayoutEffect(()=>{
      const slot=slotRef.current;
      if(!slot)return;
      const button=slot.parentElement;
      if(!customElements.get(LIVE_TAG))customElements.define(LIVE_TAG,VoiceDust);
      const renderer=document.createElement(LIVE_TAG);
      const animation=createAnimation();
      const audio={level:0,boost:0,accent:0,last:null,ink:'',inkChecked:-Infinity};
      let raf=0,disposed=false,lastVariant='',lastPhase='';
      renderer.style.cssText='display:block;width:100%;height:100%;min-height:0;';
      const override=document.createElement('style');
      override.textContent=PANEL_CSS;
      renderer.shadowRoot.appendChild(override);
      slot.appendChild(renderer);
      lastVariant=state.variant||'ascii';
      renderer.setAttribute('variant',lastVariant);

      function syncInk(){
        const {ink,base}=palettes[paletteStore.get().variant];
        const color=ink||getComputedStyle(renderer.label).color;
        if(base)renderer.setAttribute('base-color',base);
        else renderer.removeAttribute('base-color');
        renderer.trace.style.filter=ink?particleShadow:'none';
        if(color&&color!==audio.ink){
          audio.ink=color;
          renderer.setAttribute('accent-color',color);
        }
      }
      function remeasure(){
        if(disposed||!renderer.isConnected)return;
        syncInk();
        renderer.measure();
      }
      function cycle(){
        if(typeof preference!=='undefined'&&typeof preference?.cycle==='function')preference.cycle();
      }
      syncInk();
      const unsubscribePalette=paletteStore.subscribe(syncInk);
      button?.addEventListener('click',cycle);
      if(document.fonts?.ready)document.fonts.ready.then(remeasure,()=>{});
      document.fonts?.addEventListener?.('loadingdone',remeasure);

      const base=performance.now();
      audio.inkChecked=base;
      function frame(now){
        raf=requestAnimationFrame(frame);
        if(disposed)return;
        const latest=stateRef.current;
        if(latest.variant&&latest.variant!==lastVariant){
          lastVariant=latest.variant;
          renderer.setAttribute('variant',lastVariant);
        }
        const seconds=Math.max(0,(now-base)/1000);
        retarget(animation,latest.text,seconds);
        const reduced=renderer.motion.matches;
        advance(animation,seconds,reduced);
        const dt=audio.last===null?0:Math.max(0,Math.min(.1,seconds-audio.last));
        audio.last=seconds;
        const revealing=animation.end>0&&animation.cursor<animation.end&&!reduced;
        if(revealing)audio.boost=Math.max(audio.boost,PARTICLE_BOOST);
        else audio.boost*=Math.exp(-dt/BOOST_RELEASE);
        if(audio.boost<.001)audio.boost=0;
        const target=Math.max(readAmplitude(latest.recording),audio.boost);
        const onset=Math.max(0,target-audio.level);
        audio.accent=Math.max(Math.min(1,onset*2.8),audio.accent*Math.exp(-dt/.115));
        const tau=target>audio.level?.032:.14;
        audio.level+=(target-audio.level)*(1-Math.exp(-dt/tau));
        if(audio.level<.004)audio.level=0;
        if(now-audio.inkChecked>300&&!palettes[paletteStore.get().variant].ink){audio.inkChecked=now;syncInk();}

        const waiting=animation.end===0;
        const progress=waiting?1:clamp(animation.cursor/animation.end);
        const stable=stableFraction(animation,reduced);
        const rate=progressRate(animation,reduced);
        renderer.render({
          text:waiting?(latest.placeholder||listeningLabel()):animation.target,
          seconds,level:clamp(audio.level),accent:audio.accent,progress,
          flightTime:animation.flightStart===null?0:Math.max(0,seconds-animation.flightStart),
          landingDelay:Math.max(0,animation.start-seconds),rate,stable,waiting,
          pull:revealing?clamp((animation.end-animation.cursor)*2.5):0,playing:true,
        });

        const phase=waiting?'waiting':progress>=1?'settled':'revealing';
        if(phase!==lastPhase){
          lastPhase=phase;
          renderer.setAttribute('data-voice-reveal',phase);
        }
        if(!waiting&&animation.cursor>=animation.end){
          if(animation.holdStart===null)animation.holdStart=seconds;
          if(!animation.settled&&seconds-animation.holdStart>=TAIL_SEC){
            animation.settled=true;
            latest.callback?.(animation.target);
          }
        }else animation.holdStart=null;
      }
      raf=requestAnimationFrame(frame);
      return()=>{
        disposed=true;
        cancelAnimationFrame(raf);
        unsubscribePalette();
        button?.removeEventListener('click',cycle);
        document.fonts?.removeEventListener?.('loadingdone',remeasure);
        renderer.remove();
      };
    },[]);

    const hint=label||(prefersChinese()?'点击切换粒子：字符 → 圆点 → 方块':'Switch particles: Glyph → Dot → Tile');
    return h('button',{type:'button',title:hint,'aria-label':hint,onMouseDown:event=>event.preventDefault(),
      style:{display:'block',flex:'1 1 0',width:'100%',minWidth:0,height:'100%',minHeight:'108px',padding:0,
        border:0,borderRadius:0,background:'transparent',color:'inherit',font:'inherit',textAlign:'left',cursor:'pointer'}},
      h('span',{ref:slotRef,style:{display:'block',width:'100%',height:'100%'}}));
  }
  LiveDust.TAIL_MS=TAIL_SEC*1000;
  LiveDust.MAX_REVEAL_MS=REVEAL_MAX_SEC*1000;
  LiveDust.HOLD_MS=Math.ceil((LANDING_SEC+REVEAL_MAX_SEC+TAIL_SEC+.12)*1000);
  LiveDust.REVEAL_MS_PER_GRAPHEME=REVEAL_SEC_PER_GRAPHEME*1000;
  Object.defineProperty(LiveDust,'_internals',{value:{splitGraphemes,commonPrefixLength,revealDuration,
    createAnimation,retarget,advance,progressRate,stableFraction,readAmplitude,LANDING_SEC},enumerable:false});
  return LiveDust;
})();


  function Sample({variant,palette}){
    const ref=React.useRef(null);
    React.useLayoutEffect(()=>{
      const canvas=ref.current,c=canvas.getContext('2d');
      canvas.w=160;canvas.h=88;
      c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,160,88);
      const dust=new Dust(canvas,palette.ink||getComputedStyle(canvas).color,variant,palette.base);
      const history=new HistoryWave();
      history.level=.88;
      for(let i=84;i>=0;i--)history.pending.push({born:4200-i*50,
        value:.08+.6*bell((i-10)/6)+.9*bell((i-36)/8)+.5*bell((i-60)/5)});
      drawWave(dust,history,4200,false);
    },[variant,palette]);
    return h('canvas',{ref,width:320,height:176,'aria-hidden':true,style:{color:'var(--dsw-alias-label-primary, currentColor)',display:'block',width:'100%',maxWidth:160,height:'auto',margin:'auto'}});
  }
  function PalettePicker({t,selected}){
    const name=React.useId();
    return h('fieldset',{style:{minWidth:0,margin:'16px 0',padding:0,border:0,fontSize:13}},
      h('legend',{style:{fontWeight:600,padding:0,marginBottom:10}},t('particleColor')),
      h('div',{style:{display:'flex',gap:8,flexWrap:'wrap'}},Object.entries(palettes).map(([id,{ink,base}])=>{
        const active=id===selected;
        const swatch=base?`linear-gradient(155deg,${ink} 48%,${base} 52%)`:ink||'linear-gradient(135deg,#fafafa 50%,#34363c 50%)';
        return h('label',{key:id,style:{display:'inline-flex',alignItems:'center',gap:7,padding:'7px 11px',borderRadius:18,cursor:'pointer',
          background:active?'var(--dsw-alias-interactive-bg-hover)':'transparent',border:'1px solid '+(active?'currentColor':'var(--dsw-alias-border-l1)')}},
          h('input',{name,type:'radio',value:id,checked:active,onChange:()=>paletteStore.select(id),style:{appearance:'none',margin:0,width:16,height:16,borderRadius:'50%',cursor:'pointer',background:swatch,border:'1px solid var(--dsw-alias-border-l1)',outlineOffset:2}}),
          t(id),h('span',{'aria-hidden':true,style:{visibility:active?'visible':'hidden'}},'✓'));
      })));
  }
  function Effects({t,view}){
    const {variant,temporary}=usePreference();
    const group=React.useId();
    const mode=useMode();
    const color=usePalette();
    if(view==='summary')return t(mode.variant)+' · '+t(variant)+' · '+t(color.variant);
    return h(React.Fragment,null,h(Modes,{t}),h(PalettePicker,{t,selected:color.variant}),h('fieldset',{style:{minWidth:0,margin:'16px 0',padding:0,border:0,fontSize:13}},
      h('legend',{style:{fontWeight:600,padding:0,marginBottom:10}},t('effect')),
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(116px,100%),1fr))',gap:8}},
        variants.map(id=>h('label',{key:id,style:{cursor:'pointer',padding:'8px 8px 10px',borderRadius:12,minWidth:0,
          background:variant===id?'var(--dsw-alias-interactive-bg-hover)':'transparent',
          border:'1px solid '+(variant===id?'currentColor':'var(--dsw-alias-border-l1)')}},
          h('div',{style:{background:color.variant==='auto'?'transparent':color.variant==='graphite'?'#e5e6e9':'#151719',borderRadius:7,paddingBottom:6}},h(Sample,{variant:id,palette:palettes[color.variant]})),
          h('span',{style:{display:'flex',alignItems:'center',justifyContent:'center',gap:6,marginTop:10}},
            h('input',{type:'radio',name:group,value:id,checked:variant===id,onChange:()=>preference.select(id),style:{margin:0,cursor:'pointer'}}),t(id))))),
      h('div',{role:'status',style:{marginTop:8,lineHeight:1.5,fontSize:12,color:'var(--dsw-alias-label-secondary)'}},t(temporary||mode.temporary||color.temporary?'temporary':'help'))));
  }

  function VoiceWave({recording,label,hint}){
    const ref=React.useRef(null);
    const history=React.useMemo(()=>new HistoryWave(),[recording]);
    const {variant}=usePreference();
    const palette=palettes[usePalette().variant];
    React.useLayoutEffect(()=>{
      const canvas=ref.current, c=canvas.getContext('2d');
      const motion=matchMedia('(prefers-reduced-motion: reduce)');
      let dust,raf,previous=-Infinity,check=-Infinity;
      function size(){
        const scale=Math.min(devicePixelRatio||1,2);
        canvas.w=canvas.clientWidth; canvas.h=canvas.clientHeight;
        canvas.width=Math.round(canvas.w*scale);canvas.height=Math.round(canvas.h*scale);
        c.setTransform(scale,0,0,scale,0,0);
        dust=undefined;check=-Infinity;
      }
      const observer=new ResizeObserver(size);observer.observe(canvas);size();
      function frame(now){
        raf=requestAnimationFrame(frame);
        const still=motion.matches;
        history.push(now,recording.amplitude());
        if(!canvas.w||now-previous<(still?150:16))return;
        previous=now;
        if(now-check>400){
          check=now;
          const ink=palette.ink||getComputedStyle(canvas).color;
          if(dust?.ink!==ink)dust=new Dust(canvas,ink,variant,palette.base);
        }
        drawWave(dust,history,now,still);
      }
      raf=requestAnimationFrame(frame);
      return ()=>{cancelAnimationFrame(raf);observer.disconnect()};
    },[recording,history,variant,palette]);
    return h('button',{type:'button',onClick:preference.cycle,onMouseDown:e=>e.preventDefault(),
      'aria-label':label+' · '+hint,title:hint,
      style:{display:'block',flex:'1 1 0',width:0,minWidth:24,height:108,padding:0,border:0,background:'transparent',color:'var(--dsw-alias-label-primary, currentColor)',cursor:'pointer'}},
      h('canvas',{ref,'aria-hidden':true,style:{display:'block',width:'100%',height:'100%',color:'inherit',filter:palette.ink?particleShadow:'none'}}));
  }

  // DSH 0.4.0-rc.1 exposes the recorder on the Waveform child, not a separate slot.
  // Keep the same native hook sequence on every render, including idle and error states.
  function decorate(useNativeVoice,t){
    return function VoiceDustInput(props){
      const tree=useNativeVoice(props);
      if(tree?.type===React.Fragment){
        return h('span',{className:'voice-dust-mic',style:{display:'contents'}},
          h('style',null,`.voice-dust-mic > span button svg { ${micCss} }`),tree);
      }
      if(tree?.props?.['data-voice-activity']==='feedback'){
        const retry=tree.props.children?.at?.(-1);
        if(retry?.props?.children?.props?.size===18){
          return h('span',{className:'voice-dust-retry',style:{display:'contents'}},
            h('style',null,`.voice-dust-retry > div > button:last-child svg { ${micCss} }`),tree);
        }
      }
      if(tree?.props?.['data-voice-activity']!=='recording')return tree;
      const children=tree.props.children;
      if(!Array.isArray(children))return tree;
      const index=children.findIndex(child=>typeof child?.props?.recording?.amplitude==='function');
      if(index<0)return tree;
      const next=children.slice();
      next[index]=h(VoiceWave,{...children[index].props,key:'dust',hint:t('cycle')});
      return React.cloneElement(tree,null,...next);
    };
  }
  function attachVoiceDust(ctx){
    const slots=ctx.slots;
    return slots.inject(name,()=>{
      let source,remove,wrapper,closed=false;
      function sync(){
        if(closed)return;
        const entry=slots.entries(name).find(e=>e.locale==='voice-input'&&e.component!==wrapper&&typeof e.component==='function'&&typeof e.inject==='function');
        if(entry===source)return;
        remove?.();remove=undefined;source=entry;
        if(!entry)return;
        const t=ctx.locale.bind('localVoiceDust'),Native=decorate(entry.component,t);
        const call=async payload=>{
          const reply=await ctx.remote.voiceDust.run(JSON.stringify(payload),AbortSignal.timeout(15000));
          if(!reply.ok)throw Error('engine');
          return JSON.parse(reply.value);
        };
        wrapper=function ModeSwitch(props){
          const mode=useMode();
          return mode.variant==='live'?h(LocalInput,{...props,key:props.sessionId,call,translate:t}):h(Native,props);
        };
        remove=slots.register({name,locale:entry.locale,inject:entry.inject,priority:-10},wrapper);
      }
      sync();const stop=slots.subscribe(name,sync);
      return ()=>{closed=true;stop();remove?.()};
    });
  }
  function registerUi(ctx){
    ctx.effect(()=>ctx.locale.register('localVoiceDust',{
      zh:{...liveZh,particleColor:'粒子颜色',auto:'跟随主题',white:'柔白',aqua:'水绿',lilac:'淡紫',graphite:'石墨灰',mistSand:'雾蓝与沙色',
        effect:'录音粒子效果',ascii:'字符',dots:'圆点',tiles:'方块',cycle:'点击切换粒子：字符 → 圆点 → 方块',help:'选择自动保存在本机。录音时点击粒子可切换形状，颜色不变。',temporary:'本机存储不可用，选择仅在当前页面生效。'},
      en:{...liveEn,particleColor:'Particle color',auto:'Follow theme',white:'White',aqua:'Aqua',lilac:'Lilac',graphite:'Graphite',mistSand:'Mist & Sand',
        effect:'Recording particles',ascii:'Glyph',dots:'Dot',tiles:'Tile',cycle:'Switch particles: Glyph → Dot → Tile',help:'Saved locally. Click the particles while recording to switch shapes without changing color.',temporary:'Storage unavailable. Your choice applies to this page only.'}
    }));
    ctx.effect(()=>preference.connect(window));
    ctx.effect(()=>paletteStore.connect(window));
    ctx.effect(()=>modeStore.connect(window));
    const config='plugins.bundle.config';
    ctx.slots.inject(config,()=>ctx.slots.register({name:config,key:'@local/voice-dust',locale:'localVoiceDust'},Effects));
    ctx.effect(()=>{
      const face=new FontFace('Dust Mono','url(data:font/woff2;base64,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)',{weight:'100 700'});
      document.fonts.add(face);face.load().catch(()=>{});
      return ()=>document.fonts.delete(face);
    });
    attachVoiceDust(ctx);
  }
  return {inject:['remote','slots','locale'],async apply(ctx){
    const unmount=await ctx.remote.$mount(clientContribution());
    const ui=ctx.inject(['remote:voiceDust','slots','locale'],registerUi);
    return async()=>{await ui.dispose();await unmount()};
  }};
}});
