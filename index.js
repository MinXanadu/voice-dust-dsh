import {protocol} from './remote.js';
import {Streams} from './bridge.js';
const {Remote,TypertRemoteService,principalOf}=protocol;
export default class VoiceDust extends TypertRemoteService {
  static inject=['typert'];
  constructor(ctx){
    super(ctx,'voiceDust',{namespace:'voiceDust'});
    this.streams=new Streams();ctx.effect(()=>()=>this.streams.dispose());
  }
  async run(request,signal){
    if(principalOf(this.ctx.invocation)!==undefined||request.length>17000)throw Error('Unavailable');
    signal?.throwIfAborted();
    return JSON.stringify(await this.streams.request(JSON.parse(request)));
  }
}
Remote(VoiceDust.prototype.run,{kind:'method',name:'run',static:false,private:false,access:{has:o=>'run' in o,get:o=>o.run},addInitializer:init=>init.call(Object.create(VoiceDust.prototype))});
