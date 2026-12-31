// Voice Dust live-text adapter. The renderer below is assembled from the vendored
// upstream component by reveal-build.mjs; this file owns timing and React lifecycle.
const LiveDust=(()=>{
/*__VOICE_DUST_RENDERER__*/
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
