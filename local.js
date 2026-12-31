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
