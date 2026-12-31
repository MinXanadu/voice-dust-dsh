// Canvas effects adapted from Voice Dust (MIT), copyright 2026 Voice Dust contributors.
window.__ModuleLoader__.load({id:'@local/voice-dust',factory(require){
  const React=require('react'), h=React.createElement;
  const name='conversation.input.activity';
  const micStyle={color:'#fff8e9',filter:'drop-shadow(0 0 0.65px rgb(53 45 32 / 85%)) drop-shadow(0 1px 1px rgb(53 45 32 / 32%))'};
  const micCss=`color:${micStyle.color};filter:${micStyle.filter};`;
  /* ENGINE */
  /* PREFERENCE */
  const preference=createPreference(()=>window.localStorage);
  const usePreference=()=>React.useSyncExternalStore(preference.subscribe,preference.get);
  const paletteStore=createPaletteStore(()=>window.localStorage);
  const usePalette=()=>React.useSyncExternalStore(paletteStore.subscribe,paletteStore.get);
  const particleShadow='drop-shadow(0 0 1px color-mix(in srgb, var(--dsw-alias-label-primary, currentColor) 45%, transparent))';
  /* LIVE */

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
      const face=new FontFace('Dust Mono','url(data:font/woff2;base64,FONT_DATA)',{weight:'100 700'});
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
