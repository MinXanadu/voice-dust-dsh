// One native 50 ms audio sample defines a blueprint, never a visible bar.
const FIRST=240,WINDOW=4000;
export class HistoryWave {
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
export function planBar(born,value){
  const steps=Math.max(1,Math.ceil(value*7));
  const parts=[{side:0,from:0,to:0,arrival:born+FIRST}];
  for(let i=1;i<=steps;i++)for(const side of [-1,1]){
    const arrival=born+FIRST+65*i+(side===1?28:0);
    parts.push({side,from:i===1?0:side*(i-1)/steps,to:side*i/steps,arrival});
  }
  return {born,value,parts,deposits:0,upper:0,lower:0};
}

export function settle(bar,now){
  while(bar.deposits<bar.parts.length){
    const part=bar.parts[bar.deposits];
    if(now<part.arrival)break;
    if(part.side<0)bar.upper=part.to;
    if(part.side>0)bar.lower=part.to;
    bar.deposits++;
    bar.hit=part;
  }
}

export function destination(bar,now,w){
  return w-(.5+Math.max(0,now-bar.born-FIRST)/50)*w/80;
}

// Predict the landing column once, as Voice Dust predicts the future text cursor.
export function flightPath(bar,s,w,h){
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
export function shortTrail(x,y,[tx,ty],r){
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
