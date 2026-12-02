'use strict';
const Wardrobe=(()=>{
  const coats=[['classic','Lea'],['honey','Custode del miele'],['moon','Falena lunare'],['copper','Aviatrice di Rame'],['silver','Cavaliere di brina'],['umber','Cercaghiande'],['dawn','Rosa selvatica'],['aurora','Cartografa Aurora']];
  const hats=[['none','Orecchie libere'],['leaf','Foglia del bosco'],['flower','Fiore di prato']];
  const necks=[['none','Collo libero'],['lagoon','Foulard laguna'],['rose','Sciarpa corallo'],['knit','Sciarpa di lana'],['star','Spilla stellare'],['clover','Spilla trifoglio']];
  const cache=new Map();
  // Horizontal seat of the neck inside each illustrated fabric rim.
  const openings={
    lagoon:[[.10,.88],[.12,.91],[.20,.95],[.10,.89]],
    rose:[[.11,.88],[.16,.91],[.24,.94],[.12,.87]],
    knit:[[.10,.90],[.13,.91],[.21,.95],[.10,.90]]
  };
  // Front lip traced on the four fabric drawings, at eighths of their width.
  // Values are fractions of texture height, including the knot or hanging tip.
  const lips={
    lagoon:[[.23,.17,.24,.27,.28,.27,.24,.17,.21],[.23,.13,.19,.23,.25,.25,.23,.19,.24],[.24,.04,.08,.14,.18,.21,.23,.23,.27],[.28,.19,.26,.29,.30,.29,.26,.18,.26]],
    rose:[[.27,.20,.27,.34,.37,.35,.28,.20,.27],[.24,.12,.19,.26,.31,.34,.34,.28,.31],[.20,.04,.12,.17,.21,.25,.29,.30,.33],[.30,.26,.34,.37,.38,.37,.34,.27,.30]],
    knit:[[.34,.27,.36,.41,.42,.41,.37,.29,.35],[.27,.15,.23,.30,.35,.38,.38,.35,.39],[.25,.04,.14,.21,.28,.33,.37,.39,.42],[.25,.18,.22,.24,.25,.24,.22,.18,.25]]
  };
  function valid(list,key){return list.some(([id])=>id===key)}
  function restore(data){
    const look=valid(coats,data.look)?data.look:'classic';
    return {look,hat:look==='classic'&&valid(hats,data.hat)?data.hat:'none',neck:look==='classic'&&valid(necks,data.neck)?data.neck:'none'};
  }
  // The ornament is fastened to one ear. Project that same ear through
  // both profiles, hiding the ornament when it turns behind the head.
  function earClip(a,angle,reverse){
    const yaw=angle*Math.PI/4*(reverse?-1:1),azimuth=yaw+.80;
    const facing=Math.cos(azimuth);
    const x=a.neckX+(reverse?-1:1)*a.w*(.25*Math.cos(yaw)+.075*Math.sin(yaw));
    return {x,y:a.y+a.h*(.087+.019*(1-facing)),w:a.w*.16*Math.min(1,Math.max(0,facing)*1.35),h:a.h*.105};
  }
  function lapel(a,angle,reverse,cx,cy,collarWidth){
    const yaw=angle*Math.PI/4*(reverse?-1:1),bearing=yaw+.65;
    const facing=Math.max(0,Math.cos(bearing));
    return {x:cx+(reverse?-1:1)*Math.sin(bearing)*collarWidth*.31,y:cy+a.h*.018,w:a.w*.112*Math.sqrt(facing),h:a.h*.063};
  }
  const uri=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  const texture=r=>'data:image/webp;base64,'+r.texture;
  function image(r,x,y,w,h){return '<image x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none" xlink:href="'+texture(r)+'"/>'}
  const inter=(a,b,t)=>a+(b-a)*t;
  // The collar's attachment lies at the top of the bodice. Keep its pivot under
  // the jaw as relative widths change between the frontal and rear views.
  function anchor(outfit,angle,reverse){
    const row=TAILOR[outfit.look],lo=Math.floor(angle),hi=Math.ceil(angle),t=angle-lo;
    // Midpoints of the plush head in each direction, measured on the opaque silhouette.
    const centers={"classic":[0.573,0.569,0.566,0.569,0.507],"moon":[0.565,0.579,0.565,0.565,0.505],"honey":[0.528,0.583,0.531,0.563,0.506],"copper":[0.579,0.595,0.552,0.572,0.509],"silver":[0.55,0.553,0.567,0.563,0.517],"umber":[0.571,0.574,0.574,0.569,0.502],"dawn":[0.545,0.537,0.559,0.568,0.527],"aurora":[0.572,0.583,0.566,0.571,0.5]}[outfit.look];
    const seams={classic:.55,moon:.55,copper:.56,aurora:.55,honey:.55,silver:.55,umber:.55,dawn:.55};
    const center=i=>reverse&&(i===0||i===4)?1-centers[i]:centers[i];
    const fraction=inter(center(lo),center(hi),t);
    const k=Math.floor(angle*2)/2,j=Math.min(4,k+.5);
    const natural=inter(row[k].w/row[k].h,row[j].w/row[j].h,(angle-k)*2);
    const h=Math.min(87,90/(natural*Math.max(fraction,1-fraction)*2));
    const w=h*natural,y=95-h;
    return {x:51-fraction*w,y,w,h,neckX:51,neckY:y+h*seams[outfit.look]};
  }
  // Backward sample each illustrated surface in its own coordinates before mixing.
  function surface(a,b,t,maps,x,y,w,h,key='bodyYaw'){
    if(t<.001||!maps)return image(a,x,y,w,h);
    // Reproject a single illustrated pose for each angle. Two silhouettes
    // mixed in alpha give Lea a second pair of eyes at the turnaround.
    const forward=t<=.5, pose=forward?a:b;
    const field=maps[forward?0:1], distance=forward?t:1-t;
    if(distance<.001)return image(pose,x,y,w,h);
    return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><filter id="'+key+'" filterUnits="userSpaceOnUse" x="0" y="0" width="100" height="100" color-interpolation-filters="sRGB"><feImage x="0" y="0" width="100" height="100" preserveAspectRatio="none" xlink:href="data:image/png;base64,'+field+'" result="motion"/><feDisplacementMap in="SourceGraphic" in2="motion" scale="'+(75*distance)+'" xChannelSelector="R" yChannelSelector="G"/></filter></defs><g filter="url(#'+key+')">'+image(pose,0,0,100,100)+'</g></svg>';
  }
  function companionFrame(id,heading){
    const row=TAILOR.companions[id],angle=(heading%8+8)%8,lo=Math.floor(angle),t=angle-lo;
    const a=row[lo],b=row[(lo+1)%8],ratio=inter(a.w/a.h,b.w/b.h,t);
    const h=Math.min(94,94/ratio),w=h*ratio;
    return uri('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="288" height="288" viewBox="0 0 100 100">'+surface(a,b,t,TAILOR.motion[id][lo],(100-w)/2,97-h,w,h)+'</svg>');
  }
  function frame(outfit,angle,gait,pixels=640,reverse=false){
    const token=[outfit.look,outfit.hat,outfit.neck,angle,gait,pixels,reverse].join('-');if(cache.has(token))return cache.get(token);
    const left=Math.floor(angle*2)/2,right=Math.min(4,left+.5),frac=(angle-left)*2;
    const views=TAILOR[outfit.look],leftRow=reverse?TAILOR.leftKeys[outfit.look]:{},r=leftRow[left*2]||views[left],a=anchor(outfit,angle,reverse),tilt=Math.sin(gait*Math.PI/4)*.72;
    // Attachment dimensions are expressed in the local portrait, like the costume seams.
    const pick=values=>inter(values[Math.floor(angle)],values[Math.ceil(angle)],angle%1);
    const dir=Math.min(3,angle),view=Math.floor(dir),other=Math.ceil(dir),blend=dir-view;
    const seam={classic:.559,honey:.561,moon:.555,copper:.574,silver:.565,umber:.56,dawn:.56,aurora:.565}[outfit.look];
    a.neckY=a.y+a.h*seam;
    const pinX=a.neckX+a.w*pick([0,.025,.066,.028,0]);
    const fit=(key,cx,cy,width,height,tilt)=>'<g transform="rotate('+tilt+' '+cx+' '+cy+')">'+surface(TAILOR[key][view],TAILOR[key][other],blend,TAILOR.motion[key][view],cx-width/2,cy,width,height,key+'Yaw')+'</g>';
    let adorn='',behind='';
    if(outfit.neck!=='none'){
      const brooch=['star','clover'].includes(outfit.neck),piece=TAILOR[outfit.neck][view];
      {
        const collar=TAILOR.collars[outfit.look][reverse?1:0];
        const at=i=>inter(collar[left*2][i],collar[right*2][i],frac);
        const opening=openings[outfit.neck];
        const rim=side=>inter(opening[view][side],opening[other][side],blend);
        const width=brooch?a.w*pick([.115,.11,.072,.02,0]):a.w*at(2)/(rim(1)-rim(0));
        const ratio=inter(piece.h/piece.w,TAILOR[outfit.neck][other].h/TAILOR[outfit.neck][other].w,blend);
        const height=brooch?width*ratio:Math.min(width*ratio*.76,a.h*.215);
        const cx=brooch?pinX+a.w*pick([.05,.09,.148,0,0]):a.x+a.w*at(0)+width*(.5-(rim(0)+rim(1))/2);
        const top=brooch?a.neckY+a.h*.052:a.y+a.h*at(1)-height*.23;
        const cloth=fit(outfit.neck,cx,top,width,height,brooch?pick([0,-3,-5,4,0]):0);
        if(brooch){
          const p=lapel(a,angle,reverse,a.x+a.w*at(0),a.y+a.h*at(1),a.w*at(2));
          if(p.w>.05)adorn+=fit(outfit.neck,p.x,p.y,p.w,p.h,0);
        }
        else{
          const lip=lips[outfit.neck],points=lip[view].map((v,i)=>
            [cx+width*(i/8-.5),top+height*inter(v,lip[other][i],blend)].join(' ')).join(' L');
          behind=cloth;
          adorn+='<defs><clipPath id="collarLip"><path d="M'+points+' V100 H'+(cx-width/2)+' Z"/></clipPath></defs><g clip-path="url(#collarLip)"><use xlink:href="#neckCloth"/></g>';
          behind='<g id="neckCloth">'+behind+'</g>';
        }
        if(!brooch){
          if(['aurora','umber','honey'].includes(outfit.look)&&angle>=3)
            adorn+='<use xlink:href="#body" clip-path="url(#pack)"/>';
        }
      }
    }
    if(outfit.hat!=='none'){
      const clip=earClip(a,angle,reverse);
      if(clip.w>.1)adorn+=fit(outfit.hat,clip.x,clip.y,clip.w,clip.h,0);
    }
    const y=a.neckY,x=a.neckX;
    const turn=0;
    const body='<g transform="translate('+a.neckX+' 0) skewY('+turn+') translate('+(-a.neckX)+' 0)">'+surface(r,leftRow[right*2]||views[right],frac,TAILOR.motion[outfit.look+(reverse?'Left':'')][left*2],a.x,a.y,a.w,a.h)+'</g>';
    // A four-phase foot cycle uses the actual illustrated boots instead of
    // translating the entire portrait. Face and garments share a body pivot.
    const leg=Math.sin(gait*Math.PI/4)*1.45,lift=-Math.abs(leg)*.45;
    const defs='<defs><g id="body">'+body+'</g><clipPath id="earTips"><rect x="0" y="0" width="100" height="'+(a.y+a.h*.075)+'"/></clipPath><clipPath id="pack"><ellipse cx="'+(x+a.w*pick([0,0,-.2,-.16,0]))+'" cy="'+(y+a.h*.193)+'" rx="'+(a.w*.192)+'" ry="'+(a.h*.14)+'"/></clipPath><clipPath id="chin"><path d="M0 0H100V'+(y-2.7)+'H'+(x+15)+'Q'+x+' '+(y+1.5)+' '+(x-15)+' '+(y-2.7)+'H0Z"/></clipPath><clipPath id="upper"><rect width="100" height="80.8"/></clipPath><clipPath id="left"><rect x="0" y="79" width="'+x+'" height="21"/></clipPath><clipPath id="right"><rect x="'+x+'" y="79" width="'+(100-x)+'" height="21"/></clipPath></defs>';
    const legs='<g transform="translate('+(-leg*.65)+' '+Math.min(0,-leg)+')"><use xlink:href="#body" clip-path="url(#left)"/></g><g transform="translate('+(leg*.65)+' '+Math.min(0,leg)+')"><use xlink:href="#body" clip-path="url(#right)"/></g>';
    const upper='<g transform="translate(0 '+lift+') rotate('+tilt+' 51 80)">'+behind+'<use xlink:href="#body" clip-path="url(#upper)"/>'+adorn+'</g>';
    const dressed=leg===0?behind+'<use xlink:href="#body"/>'+adorn:legs+upper;
    const src=uri('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+pixels+'" height="'+pixels+'" viewBox="0 0 100 100">'+defs+dressed+'</svg>');
    if(cache.size>=40)cache.delete(cache.keys().next().value);cache.set(token,src);return src;
  }
  function fittingRenderer(canvas){
    const ctx=canvas.getContext('2d');if(!ctx)return null;
    // Each costume has 16 contact sheets around its circumference. The body
    // and both fitted items share one integer exposure and one foot pivot.
    const sheets=new Map();let closed=false;
    function load(name){
      if(!sheets.has(name)){
        const image=new Image();
        const ready=new Promise((resolve,reject)=>{
          image.onload=()=>image.decode().catch(()=>{}).then(()=>resolve(image));
          image.onerror=()=>{sheets.delete(name);reject(Error('Missing turntable sheet '+name))};
          image.src='islands/turntable/'+name+'.webp';
        });
        sheets.set(name,ready);
      }
      const ready=sheets.get(name);sheets.delete(name);sheets.set(name,ready);
      const body=name.split('-')[0];
      const isCostume=coats.some(([id])=>id===body);
      const related=[...sheets.keys()].filter(k=>coats.some(([id])=>k.startsWith(id+'-'))===isCostume);
      if(related.length>(isCostume?4:7))sheets.delete(related[0]);
      return ready;
    }
    function stamp(image,index,cols,rows,box){
      const w=image.naturalWidth/cols,h=image.naturalHeight/rows;
      ctx.drawImage(image,(index%cols)*w,Math.floor(index/cols)*h,w,h,...box);
    }
    const previews=new Map();
    function warm(outfit){
      const ids=[outfit.look,outfit.neck,outfit.hat];
      for(const key of previews.keys())if(!ids.includes(key))previews.delete(key);
      return Promise.all(ids.map(id=>{
        if(id==='none')return null;
        if(!previews.has(id)){
          const im=new Image();im.src='islands/turntable/motion-'+id+'.webp';
          previews.set(id,im.decode().then(()=>im).catch(err=>{previews.delete(id);throw err}));
        }
        return previews.get(id);
      }));
    }
    async function render(outfit,degrees,pixels,isCurrent,moving=false){
      const previewTick=Math.round(degrees*192/360)%192;
      if(moving)degrees=previewTick*360/192;
      const dense=outfit.look==='classic',frames=dense?768:192;
      const segment=frames/16,quarterView=segment*2;
      const tick=Math.round(degrees*frames/360)%frames,reverse=tick>frames/2;
      const half=reverse?frames-tick:tick,angle=half/quarterView;
      // The exact rear is shared by both sides; frame zero of the return is
      // the original back illustration, with no mirrored accessory jump.
      const rear=half===frames/2,sector=Math.min(7,Math.floor(half/segment)),n=half%segment;
      const side=Number(reverse),key=outfit.look+'-'+side+'-';
      const view=Math.min(3,Math.floor(angle)),other=Math.min(3,view+1),t=view===3?0:angle-view;
      const items=[outfit.neck,outfit.hat];
      const bodyCount=dense?segment/2:segment,itemCount=quarterView/2;
      const suffix=dense&&n>=bodyCount?'b':'';
      const assets=moving?await warm(outfit):await Promise.all([rear?load(outfit.look+'-back'):load(key+sector+suffix),...items.map(id=>id==='none'?null:load(view===3?id+'-back':id+'-0-'+view+(half%quarterView>=itemCount?'b':'')))]);
      if(closed||!isCurrent())return false;
      if(canvas.width!==pixels)canvas.width=canvas.height=pixels;
      ctx.setTransform(pixels/100,0,0,pixels/100,0,0);ctx.clearRect(0,0,100,100);
      ctx.save();if(reverse){ctx.translate(100,0);ctx.scale(-1,1)}
      const a=anchor(outfit,angle,reverse),box=[a.x,a.y,a.w,a.h];
      const body=()=>moving?stamp(assets[0],previewTick,16,12,box):stamp(assets[0],rear?0:n%bodyCount,rear?1:4,rear?1:bodyCount/4,box);
      const pick=v=>inter(v[Math.floor(angle)],v[Math.ceil(angle)],angle%1);
      const accessory=(im,b)=>moving?stamp(im,Math.min(previewTick,192-previewTick),12,9,b):stamp(im,view===3?0:half%itemCount,view===3?1:4,view===3?1:itemCount/4,b);
      const first=Math.min(8,Math.floor(half/segment)),last=Math.min(8,first+1),f=half/segment-first;
      const collar=TAILOR.collars[outfit.look][side];
      const fit=k=>inter(collar[first][k],collar[last][k],f);
      const neck=outfit.neck,pin=neck==='star'||neck==='clover';
      let scarf,edge;
      if(assets[1]&&!pin){
        const rim=openings[neck];const l=inter(rim[view][0],rim[other][0],t),r=inter(rim[view][1],rim[other][1],t);
        const ratio=i=>TAILOR[neck][i].h/TAILOR[neck][i].w;
        const w=a.w*fit(2)/(r-l),h=Math.min(w*inter(ratio(view),ratio(other),t)*.76,a.h*.215);
        scarf=[a.x+a.w*fit(0)-w*(l+r)/2,a.y+a.h*fit(1)-h*.23,w,h];
        edge=lips[neck][view].map((v,i)=>inter(v,lips[neck][other][i],t));
        accessory(assets[1],scarf);
      }
      body();
      if(scarf){
        const [x,y,w,h]=scarf;ctx.save();ctx.beginPath();
        edge.forEach((v,i)=>i?ctx.lineTo(x+w*i/8,y+h*v):ctx.moveTo(x,y+h*v));
        ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.closePath();ctx.clip();accessory(assets[1],scarf);ctx.restore();
      }else if(pin&&assets[1]){
        const p=lapel(a,angle,reverse,a.x+a.w*fit(0),a.y+a.h*fit(1),a.w*fit(2));
        if(p.w>.05)accessory(assets[1],[p.x-p.w/2,p.y,p.w,p.h]);
      }
      if(assets[2]){
        const clip=earClip(a,angle,reverse);
        if(clip.w>.1)accessory(assets[2],[clip.x-clip.w/2,clip.y,clip.w,clip.h]);
      }
      ctx.restore();
      if(moving)return true;
      const local=n%bodyCount;
      const ahead=local>bodyCount*.62?1:local<bodyCount*.38?-1:0;
      if(ahead){
        const next=(tick+(reverse?-1:1)*ahead*bodyCount+frames)%frames;
        const mirrored=next>frames/2,offset=mirrored?frames-next:next;
        const part=Math.min(7,Math.floor(offset/segment));
        load(offset===frames/2?outfit.look+'-back':outfit.look+'-'+Number(mirrored)+'-'+part+(dense&&offset%segment>=bodyCount?'b':'')).catch(()=>{});
        for(const id of items)if(id!=='none'){
          const v=Math.floor(offset/quarterView);
          load(v>=3?id+'-back':id+'-0-'+v+(offset%quarterView>=itemCount?'b':'')).catch(()=>{});
        }
      }
      return true;
    }
    return {render,warm,dispose(){closed=true;sheets.clear();previews.clear()}};
  }

  const groups=[['look','Costumi',coats],['hat','Copricapi',hats],['neck','Sciarpe e spille',necks]];
  function show(root,title,outfit,change,base){
    title.textContent='La sartoria di Lea';root.replaceChildren();
    const home=root.closest('#home');home.querySelector('h1').textContent='La sartoria di Lea';
    if(!home.querySelector('.workshop-props')){
      const decor=document.createElement('div');decor.className='workshop-props';decor.setAttribute('aria-hidden','true');
      for(const id of ['shelf','lamp','fabric','pins']){const im=new Image();im.alt='';im.className='prop-'+id;im.src=texture(TAILOR.scenery[id]);decor.append(im)}home.prepend(decor);
    }
    let active='look',heading=45,animation=0;
    const sheet=document.createElement('div');sheet.className='atelier';
    sheet.innerHTML='<div class="fitting"><span class="atelier-arc" aria-hidden="true"></span><img class="fitting-fox" draggable="false" alt="Lea con il completo scelto"><span class="ensemble" aria-live="polite"></span><button class="turntable" type="button" aria-label="Ruota Lea di un quarto di giro">↻ Gira</button></div><div class="rack-tabs" role="group" aria-label="Tipo di decorazione"></div><div class="swatches" role="group" aria-label="Capi disponibili"></div>';
    root.append(sheet);const [fox,description,tabs,items]=['.fitting-fox','.ensemble','.rack-tabs','.swatches'].map(s=>sheet.querySelector(s));
    fox.src=frame(outfit,1,0,384);
    const canvas=document.createElement('canvas');canvas.className='fitting-fox';canvas.hidden=true;
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',fox.alt);fox.after(canvas);
    let renderer;try{renderer=fittingRenderer(canvas)}catch{}
    const observer=new MutationObserver(()=>{if(!sheet.isConnected){observer.disconnect();renderer?.dispose();cancelAnimationFrame(animation)}});
    observer.observe(root,{childList:true});
    let pending=false,loading=false,drag=null,revision=0;
    async function turnFrame(){
      if(renderer&&(drag||animation)){
        const token=++revision,angle=(heading%360+360)%360;
        const pixels=Math.max(288,Math.min(448,Math.round((canvas.hidden?fox:canvas).clientHeight*(devicePixelRatio||1))));
        try{
          if(await renderer.render(outfit,angle,pixels,()=>token===revision&&sheet.isConnected,true)){
            canvas.hidden=false;fox.hidden=true;canvas.dataset.heading=String(angle);
          }
        }catch{if(token===revision){renderer?.dispose();renderer=null}}
        return;
      }
      revision++;
      pending=true;if(loading)return;loading=true;
      try{while(pending&&sheet.isConnected){
        pending=false;const version=revision,angle=(heading%360+360)%360,mirror=angle>180;
        const moving=Boolean(drag||animation);
        const pixels=Math.max(288,Math.min(moving?448:768,Math.ceil((canvas.hidden?fox:canvas).clientHeight*(devicePixelRatio||1)/32)*32));
        if(renderer){
          try{
            const drawn=await renderer.render(outfit,angle,pixels,()=>version===revision&&sheet.isConnected&&!pending,moving);
            if(drawn){canvas.hidden=false;fox.hidden=true;canvas.dataset.heading=String(angle);continue}
            if(pending||version!==revision||!sheet.isConnected)continue;
          }catch{renderer.dispose();renderer=null;canvas.hidden=true;fox.hidden=false}
        }
        const src=frame(outfit,Math.min(angle,360-angle)/45,0,pixels,mirror),im=new Image();im.src=src;
        try{await im.decode()}catch{continue}
        if(version!==revision||!sheet.isConnected)continue;
        fox.src=src;fox.style.transform=mirror?'scaleX(-1)':'';fox.dataset.heading=String(angle);
      }}finally{loading=false}
    }
    const turnControl=sheet.querySelector('.turntable');
    function rotateBy(delta){
      cancelAnimationFrame(animation);const start=heading,time=performance.now();
      const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
      function tick(now){
        if(!sheet.isConnected)return;
        const t=reduced?1:Math.min(1,(now-time)/450);
        if(t===1)animation=0;heading=start+delta*t*t*(3-2*t);turnFrame();
        if(t<1)animation=requestAnimationFrame(tick);
      }
      animation=requestAnimationFrame(tick);
    }
    turnControl.onclick=()=>rotateBy(90);
    const fitting=sheet.querySelector('.fitting');
    fitting.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||!(e.target===fox||e.target===canvas))return;
      cancelAnimationFrame(animation);animation=0;
      drag={id:e.pointerId,x:e.clientX,angle:heading,span:Math.max(160,e.target.clientWidth*1.5)};
      fitting.setPointerCapture(e.pointerId);
    };
    
    fitting.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      heading=drag.angle+(e.clientX-drag.x)*360/drag.span;
      turnFrame();
    };
    fitting.onpointerup=fitting.onpointercancel=fitting.onlostpointercapture=e=>{if(drag?.id===e.pointerId){drag=null;turnFrame()}};
    function refresh(){
      revision++;renderer?.warm(outfit).catch(()=>{});const [,label,options]=groups.find(g=>g[0]===active);
      turnFrame();description.textContent=groups.map(([key,,values])=>values.find(v=>v[0]===outfit[key])[1]).filter((_,i)=>i===0||outfit[groups[i][0]]!=='none').join(' · ');
      tabs.querySelectorAll('button').forEach(b=>{
        b.hidden=b.dataset.group!=='look'&&outfit.look!=='classic';
        b.setAttribute('aria-pressed',String(b.dataset.group===active));
      });
      tabs.style.gridTemplateColumns=outfit.look==='classic'?'':'1fr';
      items.setAttribute('aria-label',label);items.replaceChildren();
      for(const [id,name] of options){
        const b=document.createElement('button');b.type='button';b.className='swatch';b.setAttribute('aria-pressed',String(outfit[active]===id));
        const art=new Image();art.alt='';art.src=active==='look'?frame({look:id,hat:'none',neck:'none'},1,0):id==='none'?frame({look:outfit.look,hat:'none',neck:'none'},1,0):texture(TAILOR[id][1]);
        const caption=document.createElement('span');caption.textContent=name;b.append(art,caption);
        b.onclick=()=>{outfit=active==='look'?restore({look:id,...base}):restore({...outfit,[active]:id});
          if(outfit.look==='classic'){base.hat=outfit.hat;base.neck=outfit.neck}
          change(outfit);refresh();items.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})};items.append(b);
      }
    }
    for(const [key,label] of groups){const b=document.createElement('button');b.type='button';b.dataset.group=key;b.textContent=label;b.onclick=()=>{active=key;refresh()};tabs.append(b)}
    refresh();
  }
  return {restore,frame,show,costumes:coats,companionFrame};
})();
