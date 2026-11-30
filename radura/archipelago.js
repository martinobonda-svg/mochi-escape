'use strict';
const Archipelago=(()=>{
  const ns='http://www.w3.org/2000/svg',levels=Radura.levels;
  const regions=[];
  levels.forEach((level,i)=>{if(!i||levels[i-1].region!==level.region)regions.push({name:level.region,first:i,last:i,biome:level.biome});regions[regions.length-1].last=i});
  const at=i=>regions.findIndex(r=>i>=r.first&&i<=r.last);
  const masonry=[
    ['#ecd8ac','#9b8a65','#6b6953'],['#ecf4fa','#a3b6c6','#627687'],
    ['#eee0fe','#ab99c2','#685e83'],['#f2d5ac','#ae8966','#76634f'],
    ['#cbbab2','#918382','#625963'],['#dfebc8','#8fa898','#586f6b']
  ];
  function el(parent,tag,attrs){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))if(v!=null)n.setAttribute(k,v);parent.append(n);return n}
  function path(g,d,fill,attrs={}){return el(g,'path',{d,fill,...attrs})}
  const margin=205;
  let redraw=null,scheduled=0;
  function schedule(){if(!scheduled)scheduled=requestAnimationFrame(()=>{scheduled=0;redraw?.()})}
  let lastLayout=null;
  function map(){
    const host=document.getElementById('trail'),scroll=host.parentElement,w=host.clientWidth,h=scroll.clientHeight;
    const stops=[...host.querySelectorAll('.stop')];if(!w||!h||!stops.length)return;
    if(lastLayout?.first===stops[0]&&lastLayout.w===w&&lastLayout.h===h){schedule();return}
    lastLayout={first:stops[0],w,h};
    const regionIndex=Number(host.dataset.region),{first,last}=regions[regionIndex];
    const spacing=Math.min(166,Math.max(118,h*.20));
    const length=spacing*(last-first)+margin*2;
    host.style.height=length+'px';
    const point=i=>({x:w*.5+Math.sin(i*1.18-.65)*Math.min(w*.225,126),y:margin+(last-i)*spacing});
    stops.forEach((btn,i)=>{const p=point(first+i);btn.style.left=p.x+'px';btn.style.top=p.y+'px'});
    host.querySelectorAll('.map-band,.map-gate').forEach(n=>n.remove());
    const landings=[];
    // Everything that can be tapped or walked upon lives in the same native scroll surface.
    for(let high=last;high>=first;high-=5){
      const low=Math.max(first,high-4),top=point(high).y-spacing-18,height=point(low).y-top+90;
      const svg=el(host,'svg',{class:'map-band',width:w,height,viewBox:'0 0 '+w+' '+height,style:'top:'+top+'px','aria-hidden':true});
      const [sun,shade,edge]=masonry[regionIndex];
      const defs=el(svg,'defs',{}),stone='stone-'+high;
      const surface=el(defs,'linearGradient',{id:stone,x2:'25%',y2:'100%'});
      for(const [offset,color] of [[0,sun],[.7,sun],[1,shade]])el(surface,'stop',{offset,'stop-color':color});
      const grain=el(defs,'pattern',{id:'grain-'+high,width:63,height:39,patternUnits:'userSpaceOnUse'});
      for(let k=0;k<32;k++){
        const x=(k*37)%63,y=(k*23)%39;
        el(grain,'ellipse',{cx:x,cy:y,rx:1+k%4,ry:.5+(k%3)*.4,fill:k%3===0?sun:edge,opacity:k%4===0?.23:.12});
      }
      for(let i=high;i>=low;i--){
        const p=point(i),g=el(svg,'g',{transform:'translate('+p.x+' '+(p.y-top)+')'});
        if(i<last){
          const next=point(i+1),curve=t=>(next.x-p.x)*t*t*(3-2*t),steps=12;
          const half=Math.min(29,w*.067);
          for(let j=steps-1;j>=0;j--){
            const t=j/steps,u=(j+1)/steps,x=curve(t),xx=curve(u),y=-spacing*t,yy=-spacing*u;
            const lip=half*(1-.18*t)*(.91+.11*Math.sin(i*13+j*7)),back=half*(1-.18*u)*(.91+.11*Math.sin(i*13+(j+1)*7));
            path(g,'M'+(xx-back)+' '+yy+'L'+(xx+back)+' '+yy+'L'+(x+lip)+' '+y+'L'+(x-lip)+' '+y+'Z','url(#'+stone+')');
            path(g,'M'+(x-lip)+' '+y+'Q'+x+' '+(y+2)+' '+(x+lip)+' '+y+'l-1 3Q'+x+' '+(y+5)+' '+(x-lip+1)+' '+(y+3)+'Z',shade);
            path(g,'M'+(xx-back)+' '+yy+'L'+(xx+back)+' '+yy+'L'+(x+lip)+' '+y+'L'+(x-lip)+' '+y+'Z','url(#grain-'+high+')');
            if(j%3!==0){
              const seam=x+Math.sin(j*17+i)*half*.55;
              path(g,'M'+(seam+2)+' '+(y+2)+'l-1 -4 2 -2 -3 -3','none',{stroke:edge,opacity:.45,'stroke-width':.8});
            }
            if(j%4===1)path(g,'M'+(x-lip*.82)+' '+(y-1)+'l5 -2 4 0','none',{stroke:edge,opacity:.42,'stroke-width':1});
          }
        }
        const landing=el(g,'g',{'data-island':i});
        const major=i===first||i===last||(i-first)%3===0;
        if(major){
          const iw=Math.min(w*.84,355),ih=iw*.66;
          el(landing,'image',{href:'islands/isle-'+regionIndex+'.webp',x:-iw/2,y:-ih*.61,width:iw,height:ih,transform:i%2?'scale(-1 1)':null});
        }else{
          path(landing,'M-34 2Q-33-7-13-10Q5-14 28-7L35 0L33 7Q8 17-25 12L-34 8Z',edge);
          path(landing,'M-34 2Q-31-10-13-13Q9-15 29-9L35-3L32 3Q9 12-23 8Z',sun);
        }
        if(i===last)el(landing,'image',{href:'islands/door-'+regionIndex+'.webp',x:-41,y:-83,width:82,height:84});
        landings.push({node:landing,pin:stops[i-first],y:p.y});
      }
    }
    const home=document.getElementById('home'),sky=[...document.querySelectorAll('.atlas-sky')];
    sky.forEach((layer,i)=>layer.style.opacity=i===regionIndex?'1':'0');
    home.dataset.region=regionIndex;
    document.getElementById('chapter').textContent=regions[regionIndex].name+' · '+(first+1)+'–'+(last+1);
    for(const [id,delta] of [['previousGate',-1],['nextGate',1]]){
      const gate=document.getElementById(id),target=regionIndex+delta,dest=regions[target];
      gate.hidden=!dest||dest.first>complete;
      if(gate.hidden){gate.onclick=null;continue}
      const label=(delta<0?'Torna a ':'Vai a ')+dest.name;
      gate.setAttribute('aria-label',label);gate.title=label;gate.querySelector('img').src='islands/door-'+target+'.webp';
      gate.onclick=()=>travelRegion(target);
    }
    let air=home.querySelector('.map-air');if(!air){air=document.createElement('div');air.className='map-air';air.ariaHidden='true';home.querySelector('#mapVista').append(air)}
    air.replaceChildren();
    for(let i=0;i<14;i++){const m=document.createElement('i');m.style.cssText='left:'+((i*37)%100)+'%;animation-delay:-'+(i*.91)+'s;animation-duration:'+(5+i%5)+'s';air.append(m)}
    redraw=()=>{
      const scrollTop=scroll.scrollTop;
      for(const item of landings){
        const fraction=(item.y-scrollTop)/h;
        if(fraction<-.5||fraction>1.5)continue;
        const depth=Math.min(1.12,Math.max(.66,.64+.48*fraction));
        const value=depth.toFixed(3);
        if(item.pin.style.getPropertyValue('--depth')===value)continue;
        item.node.setAttribute('transform','scale('+value+')');item.pin.style.setProperty('--depth',value);
      }
    };
    scroll.onscroll=schedule;redraw();
  }

  function guide(){
    dialog('Atlante del viaggio');
    regions.forEach((r,i)=>{const b=document.createElement('button');b.className='atlas-row';b.innerHTML='<img src="islands/isle-'+i+'.webp" alt=""><span><strong>'+r.name+'</strong><small>Livelli '+(r.first+1)+'–'+(r.last+1)+'</small></span>';b.disabled=r.first>complete;b.onclick=()=>{closePanel();if(i!==mapRegion)travelRegion(i)};document.getElementById('panelBody').append(b)});
    action('Chiudi',closePanel);
  }

  function advance(from,to,frameFor){
    const fox=to.querySelector('img');if(!fox||from===to||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const scale=Number(to.style.getPropertyValue('--depth'))||1;
    const dx=(from.offsetLeft-to.offsetLeft)/scale,dy=(from.offsetTop-to.offsetTop)/scale;
    const frames=Array.from({length:13},(_,i)=>{const t=i/12,curve=t*t*(3-2*t);return {transform:'translate('+dx*(1-curve)+'px,'+(dy*(1-t)-(i%2?4:0))+'px) rotate('+(i%2?-2:0)+'deg)'}});
    const portrait=fox.src,heading=Math.abs(dx)>Math.abs(dy)*.36?3:4;
    const track=fox.animate(frames,{duration:820,easing:'ease-in-out'});
    function stride(){
      if(!fox.isConnected||track.playState==='finished'||track.playState==='idle'){fox.src=portrait;fox.style.scale='';return}
      const gait=Math.floor((track.currentTime||0)/39)%8;
      const src=frameFor(heading,gait);if(fox.src!==src)fox.src=src;
      fox.style.scale=dx>0?'-1 1':'1';requestAnimationFrame(stride);
    }
    stride();
  }
  return {map,advance,guide,regions,at};
})();


