export const variants=['ascii','dots','tiles'];
export const palettes={
  auto:{},white:{ink:'#fafafa'},aqua:{ink:'#79eee1'},lilac:{ink:'#f2edff'},
  graphite:{ink:'#606269'},mistSand:{ink:'#b6c1ce',base:'#e3d6c5'}
};
export function createPaletteStore(storage){
  return createPreference(storage,'voiceDust.palette',Object.keys(palettes));
}
export function createPreference(storage,key='voiceDust.variant',choices=variants){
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
