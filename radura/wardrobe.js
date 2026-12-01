'use strict';
const Wardrobe=(()=>{
  const coats=[['classic','Lea'],['honey','Custode del miele'],['moon','Falena lunare'],['copper','Aviatrice di Rame'],['silver','Cavaliere di brina'],['umber','Cercaghiande'],['dawn','Rosa selvatica'],['aurora','Cartografa Aurora']];
  const hats=[['none','Orecchie libere'],['beret','Basco di mora'],['wool','Berretto di neve'],['leaf','Foglia del bosco'],['crown','Corona di stelle'],['flower','Fiore di prato']];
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
  function restore(data){return {look:valid(coats,data.look)?data.look:'classic',hat:valid(hats,data.hat)?data.hat:'none',neck:valid(necks,data.neck)?data.neck:'none'}}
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
      if(!brooch||angle<2.5){
        const collar=TAILOR.collars[outfit.look][reverse?1:0];
        const at=i=>inter(collar[left*2][i],collar[right*2][i],frac);
        const opening=openings[outfit.neck];
        const rim=side=>inter(opening[view][side],opening[other][side],blend);
        const width=brooch?a.w*pick([.115,.11,.072,.02,0]):a.w*at(2)/(rim(1)-rim(0));
        const ratio=inter(piece.h/piece.w,TAILOR[outfit.neck][other].h/TAILOR[outfit.neck][other].w,blend);
        const height=brooch?width*ratio:Math.min(width*ratio*.83,a.h*.26);
        const cx=brooch?pinX+a.w*pick([.05,.09,.148,0,0]):a.x+a.w*at(0)+width*(.5-(rim(0)+rim(1))/2);
        const top=brooch?a.neckY+a.h*.052:a.y+a.h*at(1)-height*.23;
        const cloth=fit(outfit.neck,cx,top,width,height,brooch?pick([0,-3,-5,4,0]):0);
        if(brooch)adorn+=cloth;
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
      const clip=['flower','leaf'].includes(outfit.hat),piece=TAILOR[outfit.hat][view];
      const width=a.w*(clip?pick([.18,.17,.12,.11,.16]):pick([.73,.71,.66,.70,.72]));
      const height=width*inter(piece.h/piece.w,TAILOR[outfit.hat][other].h/TAILOR[outfit.hat][other].w,blend)*(clip?.88:.77);
      const cx=a.neckX+a.w*(clip?pick([-.21,-.22,-.18,-.11,.19]):pick([0,-.025,-.065,-.03,0]));
      const crown=outfit.hat==='crown';
      const brimDepth=outfit.hat==='wool'?.29:crown?.19:.25;
      const top=clip?a.y+a.h*.147:a.y+a.h*brimDepth-height*(crown?.94:.85);
      adorn+=fit(outfit.hat,cx,top,width,height,clip?pick([-13,-16,-21,9,14]):pick([0,-4,-7,4,0]));
      // The brim covers the ear roots. Only uncovered pixels of the original ears remain visible.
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
  // Keep the illustrated key views in GPU memory during a fitting. Sampling the
  // registered fabrics in the fragment shader also keeps pins on the costume.
  function fittingRenderer(canvas){
    const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false});
    if(!gl)return null;
    const program=gl.createProgram();
    function attach(type,source){
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,'attribute vec2 point;varying vec2 uv;void main(){uv=vec2(point.x,-point.y)*.5+.5;gl_Position=vec4(point,0,1);}');
    attach(gl.FRAGMENT_SHADER,`precision highp float;
      varying vec2 uv;
      uniform sampler2D first,second,forwardMap,backwardMap;
      uniform vec4 boxA,boxB;
      uniform float phase,flip;
      vec2 offsetAt(sampler2D field,vec2 p){return (texture2D(field,clamp(p,0.,1.)).rg-vec2(.5))*.75;}
      vec2 inverseFlow(sampler2D field,vec2 p,float t){
        vec2 q=p;
        for(int i=0;i<3;i++){q=p+t*offsetAt(field,q);}
        return q;
      }
      void main(){
        vec2 screen=vec2(mix(uv.x,1.-uv.x,flip),uv.y);
        vec4 box=mix(boxA,boxB,phase);
        vec2 p=(screen-box.xy)/box.zw;
        vec2 a=inverseFlow(forwardMap,p,phase),b=inverseFlow(backwardMap,p,1.-phase);
        vec4 ca=texture2D(first,boxA.xy+a*boxA.zw),cb=texture2D(second,boxB.xy+b*boxB.zw);
        // Similar fibres can interpolate. Where features disagree, advance a
        // narrow reveal across the surface to preserve a single facial outline.
        float mismatch=max(length(ca.rgb-cb.rgb),abs(ca.a-cb.a));
        float halfWidth=mix(.37,.017,smoothstep(.04,.32,mismatch));
        float center=.5+clamp(.5-p.x,-.5,.5)*.24;
        gl_FragColor=mix(ca,cb,smoothstep(center-halfWidth,center+halfWidth,phase));
      }`);
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    const u=Object.fromEntries(['boxA','boxB','phase','flip'].map(k=>[k,gl.getUniformLocation(program,k)]));
    ['first','second','forwardMap','backwardMap'].forEach((k,i)=>gl.uniform1i(gl.getUniformLocation(program,k),i));
    const pool=new Map();let outfitKey='',generation=0,dead=false;
    function clear(){generation++;for(const slot of pool.values())if(slot.texture)gl.deleteTexture(slot.texture);pool.clear()}
    function textureFor(key,source,colour){
      if(pool.has(key))return pool.get(key).ready;
      const slot={},epoch=generation;
      slot.ready=(async()=>{
        const im=new Image();im.src=source();await im.decode();
        if(dead||epoch!==generation)return null;
        const tex=gl.createTexture();slot.texture=tex;gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,colour);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
        for(const [attr,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,attr,value);
        return tex;
      })();pool.set(key,slot);return slot.ready;
    }
    async function render(outfit,degrees,pixels,isCurrent){
      const key=[outfit.look,outfit.hat,outfit.neck,pixels].join('/');
      if(key!==outfitKey){clear();outfitKey=key}
      const reverse=degrees>180,position=Math.min(degrees,360-degrees)/22.5;
      const i=Math.min(7,Math.floor(position)),phase=position-i,side=reverse?'L':'R';
      function segment(start){
        const maps=TAILOR.motion[outfit.look+(reverse?'Left':'')][start];
        return Promise.all([start,start+1].map(n=>textureFor(side+n,()=>frame(outfit,n/2,0,pixels,reverse),true)).concat(
          maps.map((m,n)=>textureFor(side+start+'flow'+n,()=>'data:image/png;base64,'+m,false))));
      }
      const views=await segment(i);
      if(dead||!isCurrent()||views.some(v=>!v))return false;
      if(canvas.width!==pixels)canvas.width=canvas.height=pixels;
      gl.viewport(0,0,pixels,pixels);
      views.forEach((v,n)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,v)});
      for(const [n,location] of [[i,u.boxA],[i+1,u.boxB]]){
        const {x,y,w,h}=anchor(outfit,n/2,reverse);gl.uniform4f(location,x/100,y/100,w/100,h/100);
      }
      gl.uniform1f(u.phase,phase);gl.uniform1f(u.flip,reverse?1:0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      // Decode the next illustration on either side while the current pair is
      // already on screen, including when a finger changes direction.
      if(i>0)segment(i-1).catch(()=>{});
      if(i<7)segment(i+1).catch(()=>{});
      return true;
    }
    return {render,dispose(){dead=true;clear();gl.deleteBuffer(quad);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()}};
  }

  const groups=[['look','Costumi',coats],['hat','Copricapi',hats],['neck','Sciarpe e spille',necks]];
  function show(root,title,outfit,change){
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
    const canvas=document.createElement('canvas');canvas.className='fitting-fox';canvas.hidden=true;
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',fox.alt);fox.after(canvas);
    let renderer;try{renderer=fittingRenderer(canvas)}catch{}
    const observer=new MutationObserver(()=>{if(!sheet.isConnected){observer.disconnect();renderer?.dispose();cancelAnimationFrame(animation)}});
    observer.observe(root,{childList:true});
    let pending=false,loading=false,drag=null,revision=0;
    canvas.addEventListener('webglcontextlost',()=>{if(sheet.isConnected){renderer=null;canvas.hidden=true;fox.hidden=false;turnFrame()}});
    async function turnFrame(){
      pending=true;if(loading)return;loading=true;
      try{while(pending&&sheet.isConnected){
        pending=false;const version=revision,angle=(heading%360+360)%360,mirror=angle>180;
        const pixels=Math.max(384,Math.min(1024,Math.ceil((canvas.hidden?fox:canvas).clientHeight*(devicePixelRatio||1)/32)*32));
        if(renderer){
          try{
            const drawn=await renderer.render(outfit,angle,pixels,()=>version===revision&&sheet.isConnected);
            if(drawn){canvas.hidden=false;fox.hidden=true;canvas.dataset.heading=String(angle);continue}
            if(version!==revision||!sheet.isConnected)continue;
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
        heading=start+delta*t*t*(3-2*t);turnFrame();
        if(t<1)animation=requestAnimationFrame(tick);
      }
      animation=requestAnimationFrame(tick);
    }
    turnControl.onclick=()=>rotateBy(90);
    for(const target of [fox,canvas]){
    target.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      cancelAnimationFrame(animation);drag={id:e.pointerId,x:e.clientX,angle:heading};target.setPointerCapture(e.pointerId);
    };
    target.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      heading=drag.angle+(e.clientX-drag.x)*360/Math.max(160,target.clientWidth*1.5);turnFrame();
    };
    target.onpointerup=target.onpointercancel=target.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
    }
    function refresh(){
      revision++;const [,label,options]=groups.find(g=>g[0]===active);
      turnFrame();description.textContent=groups.map(([key,,values])=>values.find(v=>v[0]===outfit[key])[1]).filter((_,i)=>i===0||outfit[groups[i][0]]!=='none').join(' · ');
      tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===active)));
      items.setAttribute('aria-label',label);items.replaceChildren();
      for(const [id,name] of options){
        const b=document.createElement('button');b.type='button';b.className='swatch';b.setAttribute('aria-pressed',String(outfit[active]===id));
        const art=new Image();art.alt='';art.src=active==='look'?frame({look:id,hat:'none',neck:'none'},1,0):id==='none'?frame({look:outfit.look,hat:'none',neck:'none'},1,0):texture(TAILOR[id][1]);
        const caption=document.createElement('span');caption.textContent=name;b.append(art,caption);
        b.onclick=()=>{outfit={...outfit,[active]:id};change(outfit);refresh();items.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})};items.append(b);
      }
    }
    for(const [key,label] of groups){const b=document.createElement('button');b.type='button';b.dataset.group=key;b.textContent=label;b.onclick=()=>{active=key;refresh()};tabs.append(b)}
    refresh();
  }
  return {restore,frame,show,costumes:coats,companionFrame};
})();
