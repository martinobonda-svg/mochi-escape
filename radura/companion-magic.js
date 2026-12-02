'use strict';
// The visitor travels in viewport coordinates from its support button to the affected tiles.
const CompanionMagic=(()=>{
  const spells={
    mochi:['#ffd36b','+1',-22],luma:['#d5b3ff','✦',-35],neve:['#a9ebff','❄',25],
    bruma:['#ff9d5d','✴',-8],lumi:['#ffdd80','★',-32],talpa:['#d3ae76','◆',20],
    riccio:['#9bd488','❧',-12],lontra:['#71dbdc','≈',18]
  };
  const center=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
  async function cast(id,targets,onImpact){
    const [color,mark,bend]=spells[id],layer=document.createElement('div');
    layer.className='spell-layer';layer.setAttribute('aria-hidden','true');layer.style.setProperty('--magic',color);
    document.body.append(layer);
    try{
      const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
      const points=targets.map(center),[x,y]=points[0],field=document.querySelector('.field').getBoundingClientRect();
      const size=Math.max(38,Math.min(76,document.querySelector('.cell').offsetWidth));
      const left=x<field.left+field.width/2,sx=left?field.left+size*.42:field.right-size*.42;
      const sy=Math.max(field.top+size*.75,Math.min(field.bottom-size*.3,y+size*.65));
      const gate=document.createElement('b');gate.className='arrival-gate';layer.append(gate);
      gate.style.cssText='left:'+sx+'px;top:'+sy+'px;width:'+size+'px';
      const visitor=new Image();visitor.src=Wardrobe.companionFrame(id,left?3:5);visitor.alt='';layer.append(visitor);
      visitor.style.cssText='width:'+size+'px;left:'+sx+'px;top:'+sy+'px;transform-origin:50% 86%';
      const pose='translate(-50%,-85%) ';
      const side=left?-1:1;
      await visitor.animate([{opacity:0,transform:pose+'translate('+side*size*.48+'px,8px) scale(.64)'},{opacity:1,transform:pose+'translate('+side*size*.18+'px,-9px) scale(.93)',offset:.48},{opacity:1,transform:pose+'scale(1.04,.96)',offset:.84},{opacity:1,transform:pose+'scale(1)'}],{duration:reduced?1:420,fill:'forwards'}).finished;
      const turn=await Promise.all((reduced?[1]:[2.75,2.5,2.25,2,1.75,1.5,1.25,1]).map(async heading=>{
        const im=new Image();im.src=Wardrobe.companionFrame(id,left?heading:8-heading);await im.decode().catch(()=>{});return im;
      }));
      for(const im of turn){
        if(im.naturalWidth)visitor.src=im.src;
        if(!reduced)await new Promise(resolve=>setTimeout(resolve,24));
      }
      visitor.animate([{transform:pose+'rotate(0deg)'},{transform:pose+'rotate('+(left?-6:6)+'deg)',offset:.4},{transform:pose+'rotate(0deg)'}],{duration:reduced?1:260});
      await Promise.all(points.map(async ([px,py])=>{
        const mote=document.createElement('i');mote.textContent=mark;layer.append(mote);
        mote.style.left=sx+'px';mote.style.top=(sy-size*.52)+'px';
        const dx=px-sx,dy=py-sy+size*.52;
        await mote.animate([{opacity:0,transform:'scale(.4)'},{opacity:1,transform:'translate('+dx*.48+'px,'+(dy*.45+bend)+'px) scale(1.1)',offset:.52},{opacity:1,transform:'translate('+dx+'px,'+dy+'px) scale(.85)'}],{duration:reduced?1:260,easing:'ease-in-out'}).finished;
        mote.remove();
      }));
      onImpact?.();
      visitor.animate([{opacity:1,transform:pose+'scale(1)'},{opacity:0,transform:pose+'scale(.9,.83)'}],{duration:reduced?1:190,delay:50,fill:'forwards'});
      if(!reduced){
        // Ember spray, icy rewind, moon orbit, burrowing dirt, rising thorns and a water ripple.
        const motifs={bruma:['✴',88,-15],neve:['❄',-110,-12],luma:['✧',180,-24],talpa:['●',28,15],
          riccio:['❧',-64,-25],lontra:['≈',0,-8],mochi:['+',-84,-29],lumi:['✦',140,-23]};
        const [glyph,turn,rise]=motifs[id];
        for(let k=0;k<6;k++){
          const p=document.createElement('i'),a=(k+1)*Math.PI/3;
          p.textContent=glyph;layer.append(p);p.style.left=x+'px';p.style.top=y+'px';
          p.animate([{opacity:0,transform:'scale(.3)'},{opacity:1,offset:.25},
            {opacity:0,transform:'translate('+Math.cos(a)*size*.55+'px,'+(Math.sin(a)*size*.35+rise)+'px) rotate('+turn+'deg) scale(.8)'}],
            {duration:320,easing:'ease-out',fill:'forwards'});
        }
      }
      await Promise.all(points.map(async ([px,py],n)=>{
        const spark=document.createElement('span');spark.textContent=mark;layer.append(spark);
        spark.style.left=px+'px';spark.style.top=py+'px';
        const anim=spark.animate(reduced?[{opacity:1},{opacity:0}]:[
          {transform:'translate(-50%,-50%) scale(.45)',opacity:.3},
          {transform:'translate(-50%,-50%) scale(1.16)',opacity:1,offset:.35},
          {transform:'translate(-50%,-76%) scale(1.35)',opacity:0}
        ],{duration:reduced?100:350,delay:reduced?0:n*40,easing:'ease-out'});
        await anim.finished;
      }));
    }finally{layer.remove()}
  }
  return {cast};
})();
