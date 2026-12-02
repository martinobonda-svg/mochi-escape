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
    const rim=cells.filter(c=>Radura.level.initial[c.index]!==-1&&(c.index<6||Radura.level.initial[c.index-6]===-1));
    const shelves=cells.filter(c=>Radura.level.initial[c.index]!==-1&&(c.index%6===0||c.index%6===5));
    const leaves=region===0||region===3;const snowDepth=new Map();const particles=[];let raf=0,last=0,elapsed=0,spawn=0;
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    const distant=document.createElement('div');
    if(leaves){
      distant.className='canopy-drift';distant.setAttribute('aria-hidden','true');
      for(const [x,delay,duration] of [[3,-2,9],[94,-7,11],[21,-4,12],[73,-9,14]]){
        const leaf=new Image();leaf.src='islands/sign-'+region+'.webp';leaf.alt='';
        leaf.style.left=x+'%';leaf.style.animationDelay=delay+'s';leaf.style.animationDuration=duration+'s';distant.append(leaf);
      }
      el.prepend(distant);
    }
    function particle(x,y,r){
      return {x,y,r,spin:Math.random()*6,vx:0,vy:0,age:0,rest:0,cell:null,free:false};
    }
    const support=c=>board?.[c.index]>0&&![position,guestPosition,Radura.level.exit].includes(c.index);
    const tracks=[];
    foot=index=>{if(!reduced.matches&&[0,1,3].includes(region)){tracks.push({index,time:elapsed});reaction([index],false)}};
    function fall(){
      if(!rim.length||particles.length>=64)return;
      const pool=(leaves?rim:shelves.length&&Math.random()<.54?shelves:rim).filter(support);
      if(!pool.length)return;const c=pool[Math.floor(Math.random()*pool.length)];
      const p=particle(c.x+c.w*(.14+.72*Math.random()),Math.max(0,c.y-height*(.18+.28*Math.random())),2.8+Math.random()*3.8);
      p.cell=c;p.vy=height*(region===1?.18:.24);particles.push(p);
    }
    function reaction(indices,strong){
      if(reduced.matches||el.hidden||!indices.length)return;
      const touched=new Set(indices);for(const index of touched)snowDepth.delete(index);
      for(const p of particles){if(!p.free&&p.cell&&touched.has(p.cell.index)){p.free=true;p.age=0;p.rest=0;p.vx=(Math.random()-.5)*36;p.vy=-28}}
      if(leaves)return;
      const count=strong?10:5;
      for(let j=0;j<count&&particles.length<76;j++){
        const c=cells[indices[Math.floor(indices.length*j/count)]];if(!c)continue;
        const p=particle(c.x+c.w*(.18+.64*Math.random()),c.y+c.h*.2,1.8+Math.random()*2);
        p.free=true;p.vx=(Math.random()-.5)*(strong?72:46);p.vy=-19-Math.random()*24;particles.push(p);
      }
    }
    disturb=reaction;
    const picture=new Image();picture.src='islands/'+([0,3].includes(region)?'sign-':'breeze-')+region+'.webp';
    function paint(p){
      if(!picture.naturalWidth)return;
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.spin);
      const size=p.r*(region===1?2.3:3.1);
      ctx.scale(.68+.32*Math.cos(p.age*3+p.spin)**2,1);
      ctx.globalAlpha=p.free?Math.max(0,1-p.age/.95):.87;
      ctx.drawImage(picture,-size/2,-size/2,size,size);ctx.restore();
    }
    function tick(now){
      raf=0;if(el.hidden||document.hidden||reduced.matches)return;
      const dt=Math.min(.04,(now-(last||now))/1000);last=now;elapsed+=dt;spawn+=dt;
      if(spawn>(region===1?.16:region===2?.22:.32)){fall();spawn=0}
      ctx.clearRect(0,0,width,height);
      if(region===1)for(const c of [...rim,...shelves]){
        if(!support(c)){snowDepth.delete(c.index);continue}const depth=snowDepth.get(c.index)||0;if(!depth)continue;
        ctx.fillStyle='#d2e8fa';ctx.beginPath();ctx.ellipse(c.x+c.w*.5,c.y+1,c.w*.47,depth,0,Math.PI,2*Math.PI);ctx.fill();
        ctx.fillStyle='#fffef9';ctx.beginPath();ctx.ellipse(c.x+c.w*.47,c.y,c.w*.38,depth*.9,0,Math.PI,2*Math.PI);ctx.fill();
      }
      for(let j=particles.length-1;j>=0;j--){
        const p=particles[j];p.age+=dt;
        if(p.free){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(region===4?-8:52)*dt;if(p.age>.95){particles.splice(j,1);continue}}
        else if(p.rest){p.rest-=dt;if(p.rest<=0){particles.splice(j,1);continue}}
        else{p.x+=Math.sin(elapsed*2+p.spin)*dt*6;p.y+=p.vy*dt;p.spin+=dt*(region===1?.15:1.6);
          const contactY=leaves?height*(.12/1.14):p.cell.y;if(p.y>=contactY){if(region===1&&support(p.cell))snowDepth.set(p.cell.index,Math.min(p.cell.h*.11,(snowDepth.get(p.cell.index)||0)+.7));p.y=p.cell.y+.7;
            if(leaves){p.y=contactY-p.r*.55;p.rest=.85+Math.random()*1.8}
            else if(region===1){p.rest=.4}
            else{p.free=true;p.age=0;p.vx=p.x<width/2?-24:24;p.vy=-10}}}
        const occupied=[position,guestPosition,Radura.level.exit].some(index=>{
          const c=cells[index];return c&&p.x>c.x-5&&p.x<c.x+c.w+5&&p.y>c.y-5&&p.y<c.y+c.h+5;
        });
        if(!occupied&&(!p.rest||support(p.cell))){
          if(leaves){
            // Mask the falling layer behind the board. Only a narrow lip is exposed.
            ctx.save();ctx.beginPath();ctx.rect(0,0,width,height*(.12/1.14)+2);ctx.clip();paint(p);ctx.restore();
          }else paint(p)
        }
      }
      for(let j=tracks.length-1;j>=0;j--){const tr=tracks[j],age=elapsed-tr.time,c=cells[tr.index];if(age>1.5){tracks.splice(j,1);continue}
        if(tr.index===position||tr.index===guestPosition||tr.index===Radura.level.exit)continue;
        ctx.save();ctx.globalAlpha=.48*(1-age/1.5);ctx.fillStyle=region===1?'#deeffc':'#ba9b57';
        for(const dx of [.39,.6]){ctx.beginPath();ctx.ellipse(c.x+c.w*dx,c.y+c.h*(dx+.1),c.w*.052,c.h*.075,-.3,0,Math.PI*2);ctx.fill()}ctx.restore();
      }
      raf=requestAnimationFrame(tick);
    }
    function restart(){cancelAnimationFrame(raf);ctx.clearRect(0,0,width,height);last=0;if(!el.hidden&&!reduced.matches&&!document.hidden)raf=requestAnimationFrame(tick)}
    document.addEventListener('visibilitychange',restart);reduced.addEventListener('change',restart);for(let i=0;i<12;i++){fall();const p=particles.at(-1);if(p)p.y+=(p.cell.y-p.y)*Math.random()}restart();
    release=()=>{cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',restart);reduced.removeEventListener('change',restart);distant.remove();canvas.remove()};
  }
  return {stage,foot(index){foot(index)},contact(indices,strong){disturb(indices,strong)}};
})();
