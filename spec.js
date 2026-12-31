export function voiceSpec(z){
  const codec={mode:'strict',typeSymbol:'string',create:()=>z.string(),jsonSchema:{type:'string'}};
  return {package:'@local/voice-dust',methods:{'voiceDust/run':{service:'voiceDust',description:'Owner-only on-device dictation',invocation:{kind:'direct'},parameters:[{name:'request',source:'json',codec,strictCodec:codec}],cancellation:{parameter:'signal'},result:codec}}};
}
