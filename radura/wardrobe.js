'use strict';
/* One mesh and one fixed material atlas. A turn only changes the camera. */
function createLeaSurface(canvas){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
  if(!gl)return null;
  const uvPrecision=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision?'highp':'mediump';
  const vs=`attribute vec3 p,n;attribute float ao;attribute vec2 uv;uniform vec2 camera;
    varying ${uvPrecision} vec2 tex;varying mediump float shade;
    void main(){
      vec2 local=vec2(p.x-183.,p.z);
      float depth=dot(local,vec2(-camera.y,camera.x));
      gl_Position=vec4(dot(local,camera)/266.,(231.-p.y-.038*depth)/266.,-depth/350.,1.);
      vec3 normal=normalize(vec3(dot(n.xz,camera),n.y,dot(n.xz,vec2(-camera.y,camera.x))));

      float light=dot(normal,normalize(vec3(-.48,-.64,.60)));
      float bounce=max(0.,dot(normal,normalize(vec3(.65,.3,.45))));
      shade=.64+.46*max(0.,light)+.13*bounce+.06*(1.-abs(normal.z));
      if(p.y>260. && p.y<295.)shade*=.87+.13*smoothstep(260.,295.,p.y);
      shade*=ao;tex=uv;
    }`;
  const fs=`precision mediump float;uniform sampler2D material;varying ${uvPrecision} vec2 tex;varying float shade;
    void main(){gl_FragColor=vec4(texture2D(material,tex).rgb*shade,1.);}`;
  function compile(type,src){
    const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;
  }
  const prog=gl.createProgram();
  gl.attachShader(prog,compile(gl.VERTEX_SHADER,vs));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return null;
  gl.useProgram(prog);
  const camera=gl.getUniformLocation(prog,'camera'),vb=gl.createBuffer(),ib=gl.createBuffer(),texture=gl.createTexture();
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
  for(const [name,size,offset] of [['p',3,0],['n',3,12],['uv',2,24],['ao',1,32]]){
    const loc=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,36,offset);
  }
  gl.enable(gl.DEPTH_TEST);
  let pending=null,active=[],disposed=false,token=0;
  async function prepare(){
    const data=await new Promise((ok,fail)=>{
      const s=document.createElement('script');
      s.onload=()=>{const v=s.leaSurface;s.remove();ok(v)};s.onerror=()=>{s.remove();fail(Error('Modello di Lea'))};
      s.src='islands/atelier64/lea.js';document.head.append(s);
    });
    const im=new Image();im.src='data:image/webp;base64,'+data[2];await im.decode();
    if(disposed||gl.isContextLost())throw Error('WebGL');
    const bytes=str=>Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
    gl.bufferData(gl.ARRAY_BUFFER,bytes(data[0]),gl.STATIC_DRAW);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,bytes(data[1]),gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    let material=im;
    const maxSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    if(Math.max(im.width,im.height)>maxSize){
      material=document.createElement('canvas');const ratio=maxSize/Math.max(im.width,im.height);
      material.width=im.width*ratio;material.height=im.height*ratio;
      material.getContext('2d').drawImage(im,0,0,material.width,material.height);
    }
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,material);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    return data[3];
  }
  async function load(key){
    const id=++token;
    pending??=prepare().catch(e=>{pending=null;throw e});
    const ranges=await pending;if(id!==token||disposed)return false;
    const [look,hat,neck]=key.split('-');active=(look==='classic'?['base',['rose','knit','lagoon'].includes(neck)?'arms-scarf':'arms-free',hat,neck]:['bare','arms-free',look]).filter(k=>ranges[k]).map(k=>ranges[k]);return true;
  }
  function draw(deg){
    if(!active.length||disposed||gl.isContextLost())return false;
    const t=deg*Math.PI/180;gl.uniform2f(camera,Math.cos(t),Math.sin(t));
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(const [start,count] of active)gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,start*2);return true;
  }
  return {load,draw,cancel(){token++;active=[]},dispose(){disposed=true;token++;gl.getExtension('WEBGL_lose_context')?.loseContext()}};
}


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
  const groups=[['look','Costumi',coats],['hat','Copricapi',hats],['neck','Sciarpe e spille',necks]];
  function show(root,title,outfit,change,base){
    title.textContent='La sartoria di Lea';root.replaceChildren();
    const home=root.closest('#home');home.querySelector('h1').textContent='La sartoria di Lea';
    if(!home.querySelector('.workshop-props')){
      const decor=document.createElement('div');decor.className='workshop-props';decor.setAttribute('aria-hidden','true');
      for(const id of ['shelf','lamp','fabric','pins']){const im=new Image();im.alt='';im.className='prop-'+id;im.src=texture(TAILOR.scenery[id]);decor.append(im)}home.prepend(decor);
    }
    let active='look',heading=45,targetHeading=45,animation=0;
    const sheet=document.createElement('div');sheet.className='atelier';
    sheet.innerHTML='<div class="fitting"><span class="atelier-arc" aria-hidden="true"></span><img class="fitting-fox" draggable="false" alt="Lea con il completo scelto"><span class="ensemble" aria-live="polite"></span><button class="turntable" type="button" aria-label="Ruota Lea di un giro completo">↻ Gira</button></div><div class="rack-tabs" role="group" aria-label="Tipo di decorazione"></div><div class="swatches" role="group" aria-label="Capi disponibili"></div>';
    root.append(sheet);const [fox,description,tabs,items]=['.fitting-fox','.ensemble','.rack-tabs','.swatches'].map(s=>sheet.querySelector(s));
    fox.hidden=true;
    const clip=document.createElement('canvas');clip.width=clip.height=256;
    clip.className='fitting-fox';clip.hidden=true;clip.setAttribute('role','img');
    clip.setAttribute('aria-label',fox.alt);fox.after(clip);
    const brush=clip.getContext('2d');
    // Every look uses decoded artwork; dragging selects exactly one angle and
    // reversing the gesture returns to the same pixels. A single split at the
    // cheek lets all eighteen base outfits reuse the same lit wool and clothes.
    const classic=()=>outfit.look==='classic';
    const indexAt=(degrees,count)=>((Math.round(degrees*count/360)%count)+count)%count;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let pages=[],layers=[],count=240,last=-1,key='',drag=null,automatic=null;
    const modelCanvas=document.createElement('canvas');
    const size=Math.max(384,Math.min(960,Math.ceil(clip.clientWidth*devicePixelRatio)||640));
    modelCanvas.width=modelCanvas.height=size;
    let surface=null,readyModel='',failed=false;
    try{surface=createLeaSurface(modelCanvas)}catch{failed=true}
    modelCanvas.addEventListener('webglcontextlost',()=>{
      readyModel='';failed=true;key='';if(sheet.isConnected)prepareTurn();
    });
    function present(angle){
      if(readyModel && readyModel===key && surface.draw(angle)){
        if(clip.width!==size)clip.width=clip.height=size;
        brush.clearRect(0,0,size,size);
        brush.drawImage(modelCanvas,0,0);
        clip.dataset.frame=String(indexAt(angle,3600));clip.dataset.outfit=key;
        clip.dataset.mode='model-3d';fox.hidden=true;clip.hidden=false;return true;
      }
      const f=indexAt(angle,count), page=pages[f>>4];
      if(!page)return false;
      if(f!==last){
        const size=count===240?384:256;
        if(clip.width!==size)clip.width=clip.height=size;
        brush.clearRect(0,0,clip.width,clip.height);
        for(let i=0;i<layers.length;i++){
          const [x,y,w,h]=layers[i].bounds[f>>4],tile=f%16;
          brush.drawImage(page[i],tile%4*w,Math.floor(tile/4)*h,w,h,x,y,w,h);
        }
        clip.dataset.frame=String(f);clip.dataset.outfit=key;last=f;
      }
      fox.hidden=true;clip.hidden=false;return true;
    }
    function wake(){if(!animation)animation=requestAnimationFrame(tick)}
    function tick(now){
      animation=0;if(!sheet.isConnected)return;
      let next=targetHeading;
      if(automatic){
        const t=Math.min(1,(now-automatic.start)/automatic.duration);
        next=automatic.from+360*t*t*(3-2*t);
        if(t===1)automatic=null;
      }
      if(present(next))heading=next;
      if(automatic)wake();
    }
    async function prepareTurn(){
      const next=[outfit.look,outfit.hat,outfit.neck].join('-');
      if(next===key)return;
      const buffer=pages=[];key=next;last=-1;drag=null;automatic=null;
      cancelAnimationFrame(animation);animation=0;targetHeading=heading;
      readyModel='';
      if(surface&&!failed){
        try{
          const ok=await surface.load(next);
          if(buffer!==pages||!sheet.isConnected)return;
          if(ok){readyModel=next;present(heading);wake();return}
        }catch{if(buffer!==pages)return;failed=true}
      }
      const baseLook=classic();
      count=baseLook?240:288;
      layers=baseLook?['top-'+outfit.hat,'body-'+outfit.neck].map(name=>({name,bounds:FITTING_BOUNDS[name]})):[{name:outfit.look,bounds:COSTUME_BOUNDS[outfit.look]}];
      clip.dataset.mode='illustrated-turn';
      const total=count/16,first=indexAt(heading,count)>>4;
      const order=[first];
      for(let d=1;order.length<total;d++){
        order.push((first+d)%total);
        if(order.length<total)order.push((first-d+total)%total);
      }
      async function loadPage(page){
        try{
          const decoded=await Promise.all(layers.map(async layer=>{
            const im=new Image();im.src='islands/fitting62/'+layer.name+'-'+page+'.webp';
            await im.decode();return im;
          }));
          if(buffer!==pages||!sheet.isConnected)return;
          buffer[page]=decoded;if(last<0)present(heading);wake();
        }catch{if(buffer===pages)key='';return}
      }
      await Promise.all(order.slice(0,3).map(loadPage));
      for(const page of order.slice(3)){
        if(buffer!==pages||!sheet.isConnected)return;
        await loadPage(page);
      }
    }
    const observer=new MutationObserver(()=>{if(!sheet.isConnected){
      observer.disconnect();pages=[];surface?.dispose();cancelAnimationFrame(animation);
    }});observer.observe(root,{childList:true});
    sheet.querySelector('.turntable').onclick=()=>{
      if(!key)prepareTurn();
      targetHeading=heading+360;
      automatic={from:heading,start:performance.now(),duration:reduced.matches?1:3000};wake();
    };
    const fitting=sheet.querySelector('.fitting');
    fitting.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||e.target.closest('button'))return;
      if(!key)prepareTurn();
      automatic=null;targetHeading=heading;
      drag={id:e.pointerId,from:heading,origin:e.clientX,span:Math.max(160,(clip.hidden?fox:clip).clientWidth*1.6)};
      fitting.setPointerCapture(e.pointerId);
    };
    fitting.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      targetHeading=drag.from+(e.clientX-drag.origin)*360/drag.span;wake();
    };
    fitting.onpointerup=fitting.onpointercancel=fitting.onlostpointercapture=e=>{
      if(drag?.id!==e.pointerId)return;
      if(e.type==='pointerup')targetHeading=drag.from+(e.clientX-drag.origin)*360/drag.span;
      drag=null;wake();
    };
    function refresh(){
      prepareTurn();const [,label,options]=groups.find(g=>g[0]===active);
      description.textContent=groups.map(([key,,values])=>values.find(v=>v[0]===outfit[key])[1]).filter((_,i)=>i===0||outfit[groups[i][0]]!=='none').join(' · ');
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
