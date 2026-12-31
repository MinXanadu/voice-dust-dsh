import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';

// One short-lived engine per recording. No audio or transcript is written to disk.
export class Streams {
  sessions=new Map();
  dispose(){for(const session of this.sessions.values())session.close()}
  async request({id,op,pcm}){
    if(typeof id!=='string'||!/^[-a-f0-9]{36}$/.test(id))throw Error('invalid');
    const current=this.sessions.get(id);
    if(op==='cancel'){current?.close();return {}}
    if(op==='start'){
      if(current||this.sessions.size>=3)throw Error('busy');
      const child=spawn(fileURLToPath(new URL('./bin/live',import.meta.url)),[],{stdio:['pipe','pipe','ignore'],env:{LANG:'en_US.UTF-8',HOME:process.env.HOME}});
      const ready=Promise.withResolvers(),done=Promise.withResolvers();
      let timer;
      const s={text:'',bytes:0,child,done,reset(){clearTimeout(timer);timer=setTimeout(s.close,12000)},close:()=>{
        if(this.sessions.get(id)!==s)return;
        clearTimeout(timer);this.sessions.delete(id);ready.resolve(false);done.resolve(false);
        child.stdin.destroy();child.kill();
      }};
      this.sessions.set(id,s);s.reset();
      child.on('error',s.close);child.stdin.on('error',s.close);child.on('close',s.close);
      createInterface({input:child.stdout}).on('line',line=>{
        try{
          const value=JSON.parse(line);
          if(value.error)return s.close();
          if(value.ready)ready.resolve(true);
          if(typeof value.text==='string')s.text=value.text;
          if(value.final)done.resolve(true);
        }catch{s.close()}
      });
      if(!await ready.promise)throw Error('engine');
      return {ready:true};
    }
    if(!current||current.ending)throw Error('closed');
    current.reset();
    if(op==='data'){
      if(typeof pcm!=='string'||pcm.length>16000)throw Error('invalid');
      const bytes=Buffer.from(pcm,'base64');
      current.bytes+=bytes.length;
      if(!bytes.length||bytes.length%2||current.bytes>32000*305||current.child.stdin.writableLength>128000){current.close();throw Error('limit')}
      current.child.stdin.write(bytes);
    }else if(op==='finish'){
      current.ending=true;current.child.stdin.end();
      const ok=await current.done.promise;current.close();
      if(!ok)throw Error('engine');
    }else throw Error('invalid');
    return {text:current.text};
  }
}
