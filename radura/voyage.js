'use strict';
const Voyage=(()=>{
  const climate=[
    {name:'leaf',ink:'#8cab49',shade:'#537534'},
    {name:'snow',ink:'#fffdf8',shade:'#c7e9f4'},
    {name:'star',ink:'#ffdb87',shade:'#bd9ae5'},
    {name:'maple',ink:'#d48036',shade:'#9d482c'},
    {name:'ember',ink:'#ffc361',shade:'#e65c31'},
    {name:'petal',ink:'#f3b5ce',shade:'#c67599'}
  ];
  let release=()=>{},disturb=()=>{},foot=()=>{};
  function stage(){
    release();
    const el=document.getElementById('stage'),field=el.querySelector('.field');
    if(!field.clientWidth)return;
    const region=Number(el.dataset.region),theme=climate[region],level=Radura.levels.indexOf(Radura.level);
    el.style.setProperty('--vista','url("islands/'+'overlook-'+region+'.webp")');
    el.style.setProperty('--door','url("islands/door-'+region+'.webp")');
    el.style.setProperty('--framing',(43+level*7%15)+'%');
    const canvas=document.createElement('canvas');canvas.className='field-climate';canvas.dataset.effect=theme.name;canvas.setAttribute('aria-hidden','true');field.append(canvas);
    const ctx=canvas.getContext('2d'),rect=canvas.getBoundingClientRect(),width=rect.width,height=rect.height;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.scale(dpr,dpr);
    const cells=[...el.querySelectorAll('.cell')].map((cell,index)=>{
      const r=cell.getBoundingClientRect();return {index,x:r.left-rect.left,y:r.top-rect.top,w:r.width,h:r.height};
    });
    const leaves=region===0||region===3, winter=region===1;
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    const picture=new Image();picture.src='islands/'+(leaves?'sign-':'breeze-')+region+'.webp';
    const distant=document.createElement('div');distant.className='canopy-drift';distant.ariaHidden='true';
    for(let i=0;i<8;i++){
      const img=new Image();img.src=picture.src;img.alt='';img.style.left=(i*41%97)+'%';
      img.style.animationDuration=(6+i%4)+'s';img.style.animationDelay=(-i*1.73)+'s';distant.append(img);
    }
    el.prepend(distant);
    const protectedCell=i=>i===position||i===guestPosition||i===Radura.level.exit;
    const solid=i=>board?.[i]>0&&!protectedCell(i);
    const coating=new Float32Array(36),residue=new Map(),contacts=[],arrivals=[];
    const patches=cells.map((c,i)=>({x:.18+(i*17%61)/100,angle:((i*73)%130-65)*Math.PI/180}));
    let raf=0,last=0,elapsed=0,spawn=0;
    for(const c of cells)if(solid(c.index))coating[c.index]=.16+(c.index%4)*.1;
    function dislodge(indices){
      for(const i of indices){
        if(!solid(i)||!coating[i])continue;
        if((leaves||winter)&&!reduced.matches)residue.set(i,false);
        coating[i]=0;
      }
    }
    disturb=dislodge;
    foot=index=>{
      const contact=residue.get(index)===true&&!document.hidden&&!reduced.matches;
      residue.delete(index);
      const surface=contact?(winter?'snow':leaves?'leaves':'ground'):'ground';
      if(contact&&!reduced.matches)contacts.push({index,time:elapsed});
      return surface;
    };
    function sprite(x,y,size,angle,alpha){
      if(!picture.naturalWidth)return;
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=alpha;ctx.drawImage(picture,-size/2,-size/2,size,size);ctx.restore();
    }
    function tick(now){
      raf=0;if(el.hidden||document.hidden||reduced.matches)return;
      const dt=Math.min(.06,(now-(last||now))/1000);last=now;elapsed+=dt;spawn+=dt;ctx.clearRect(0,0,width,height);
      if(spawn>.17){
        const full=cells.filter(c=>solid(c.index));
        if(full.length){const i=full[Math.floor(Math.random()*full.length)].index;arrivals.push({index:i,time:elapsed})}
        spawn=0;
      }
      for(let j=arrivals.length-1;j>=0;j--){
        const hit=arrivals[j],c=cells[hit.index],t=(elapsed-hit.time)/.48;
        if(!solid(hit.index)||t>=1){
          if(t>=1&&solid(hit.index))coating[hit.index]=Math.min(1,coating[hit.index]+.18);
          arrivals.splice(j,1);continue;
        }
        ctx.save();ctx.beginPath();ctx.rect(c.x+2,c.y+2,c.w-4,Math.max(1,c.h*.16-2));ctx.clip();
        sprite(c.x+c.w*(patches[c.index].x+.08*Math.sin(t*Math.PI)),c.y+c.h*(.02+.10*t),c.w*.15,patches[c.index].angle+1-t,.8*t);
        ctx.restore();
      }
      for(const c of cells){
        const i=c.index;
        if(!solid(i)){
          coating[i]=0;
          if(residue.has(i)&&board[i]===0&&i!==guestPosition&&i!==Radura.level.exit){
            const x=c.x+c.w*.49,y=c.y+c.h*.81;
            if(winter){
              ctx.fillStyle='#bad8e9';ctx.beginPath();ctx.ellipse(x,y,c.w*.24,c.h*.065,-.06,0,Math.PI*2);ctx.fill();
              ctx.fillStyle='#f9ffff';ctx.beginPath();ctx.ellipse(x,y-c.h*.024,c.w*.21,c.h*.057,-.08,0,Math.PI*2);ctx.fill();
            }else sprite(x,y,c.w*.29,patches[i].angle,.94);
            residue.set(i,winter||picture.naturalWidth>0);
          }
          continue
        }
        residue.delete(i);
        const load=coating[i];if(load<.01)continue;
        const patch=patches[i],x=c.x+c.w*patch.x,y=c.y+c.h*.12;
        ctx.save();ctx.beginPath();ctx.rect(c.x+2,c.y+2,c.w-4,Math.max(1,c.h*.16-2));ctx.clip();
        if(winter){
          ctx.fillStyle='#bad6ed';ctx.beginPath();ctx.ellipse(x,y,c.w*.24*load,c.h*.065*load,0,0,Math.PI*2);ctx.fill();
          ctx.fillStyle='#fffef6';ctx.beginPath();ctx.ellipse(x,y-c.h*.018*load,c.w*.23*load,c.h*.055*load,0,0,Math.PI*2);ctx.fill();
        }else{
          sprite(x,y,c.w*(.14+.14*load),patch.angle,.5+.42*load);
          if(load>.75)sprite(x+c.w*.09,y+c.h*.06,c.w*.15,patch.angle+.8,.85);
        }
        ctx.restore();
      }
      for(let j=contacts.length-1;j>=0;j--){
        const hit=contacts[j],t=(elapsed-hit.time)/.40,c=cells[hit.index];
        if(t>=1){contacts.splice(j,1);continue}
        ctx.save();ctx.beginPath();ctx.rect(c.x,c.y,c.w,c.h);ctx.clip();
        for(const side of [-1,1]){
          const x=c.x+c.w*(.5+side*(.12+.31*t)),y=c.y+c.h*(.85-.24*Math.sin(Math.PI*t));
          if(winter){ctx.fillStyle='rgba(236,249,255,'+(.87*(1-t))+')';for(let k=0;k<4;k++){ctx.beginPath();ctx.arc(x+side*k*1.6,y-k*1.8,Math.max(.5,c.w*.047*(1-t)),0,Math.PI*2);ctx.fill()}}
          else sprite(x,y,c.w*(.15-.045*t),side*(.4+t*2.7),1-t);
        }
        ctx.restore();
      }
      raf=requestAnimationFrame(tick);
    }
    function restart(){for(const i of residue.keys())residue.set(i,false);cancelAnimationFrame(raf);ctx.clearRect(0,0,width,height);last=0;if(!el.hidden&&!reduced.matches&&!document.hidden)raf=requestAnimationFrame(tick)}
    document.addEventListener('visibilitychange',restart);reduced.addEventListener('change',restart);restart();
    release=()=>{cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',restart);reduced.removeEventListener('change',restart);distant.remove();canvas.remove()};
  }
  return {stage,foot(index){return foot(index)},contact(indices,strong){disturb(indices,strong)}};
})();
