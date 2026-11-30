'use strict';
const Wardrobe=(()=>{
  const coats=[['classic','Lea'],['honey','Custode del miele'],['moon','Falena lunare'],['copper','Aviatrice di Rame'],['silver','Cavaliere di brina'],['umber','Cercaghiande'],['dawn','Rosa selvatica'],['aurora','Cartografa Aurora']];
  const hats=[['none','Orecchie libere'],['beret','Basco di mora'],['wool','Berretto di neve'],['leaf','Foglia del bosco'],['crown','Corona di stelle'],['flower','Fiore di prato']];
  const necks=[['none','Collo libero'],['lagoon','Foulard laguna'],['rose','Sciarpa corallo'],['knit','Sciarpa di lana'],['star','Spilla stellare'],['clover','Spilla trifoglio']];
  const cache=new Map();
  function valid(list,key){return list.some(([id])=>id===key)}
  function restore(data){return {look:valid(coats,data.look)?data.look:'classic',hat:valid(hats,data.hat)?data.hat:'none',neck:valid(necks,data.neck)?data.neck:'none'}}
  const uri=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  const texture=r=>'data:image/webp;base64,'+r.texture;
  function image(r,x,y,w,h){return '<image x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none" xlink:href="'+texture(r)+'"/>'}
  const inter=(a,b,t)=>a+(b-a)*t;
  // The collar's attachment lies at the top of the bodice. Keep its pivot under
  // the jaw as relative widths change between the frontal and rear views.
  function anchor(outfit,angle){
    const row=TAILOR[outfit.look],lo=Math.floor(angle),hi=Math.ceil(angle),t=angle-lo;
    // Midpoints of the plush head in each direction, measured on the opaque silhouette.
    const centers={"classic":[0.573,0.569,0.566,0.569,0.507],"moon":[0.565,0.579,0.565,0.565,0.505],"honey":[0.528,0.583,0.531,0.563,0.506],"copper":[0.579,0.595,0.552,0.572,0.509],"silver":[0.55,0.553,0.567,0.563,0.517],"umber":[0.571,0.574,0.574,0.569,0.502],"dawn":[0.545,0.537,0.559,0.568,0.527],"aurora":[0.572,0.583,0.566,0.571,0.5]}[outfit.look];
    const seams={classic:.55,moon:.55,copper:.56,aurora:.55,honey:.55,silver:.55,umber:.55,dawn:.55};
    const fraction=inter(centers[lo],centers[hi],t);
    const natural=inter(row[lo].w/row[lo].h,row[hi].w/row[hi].h,t);
    const h=Math.min(87,90/(natural*Math.max(fraction,1-fraction)*2));
    const w=h*natural,y=95-h;
    return {x:51-fraction*w,y,w,h,neckX:51,neckY:y+h*seams[outfit.look]};
  }
  function frame(outfit,angle,gait){
    const token=[outfit.look,outfit.hat,outfit.neck,angle,gait].join('-');if(cache.has(token))return cache.get(token);
    angle=Math.round(angle);
    const views=TAILOR[outfit.look],r=views[angle],a=anchor(outfit,angle),tilt=Math.sin(gait*Math.PI/4)*.72;
    // Attachment dimensions are expressed in the local portrait, like the costume seams.
    const pick=values=>inter(values[Math.floor(angle)],values[Math.ceil(angle)],angle%1);
    const view=Math.min(3,Math.round(angle));
    const seam={classic:.559,honey:.561,moon:.555,copper:.574,silver:.565,umber:.56,dawn:.56,aurora:.565}[outfit.look];
    a.neckY=a.y+a.h*seam;
    const pinX=a.neckX+a.w*pick([0,.025,.066,.028,0]);
    const fit=(r,cx,cy,width,height,tilt)=>'<g transform="rotate('+tilt+' '+cx+' '+cy+')">'+image(r,cx-width/2,cy,width,height)+'</g>';
    let adorn='';
    if(outfit.neck!=='none'){
      const brooch=['star','clover'].includes(outfit.neck),piece=TAILOR[outfit.neck][view];
      if(!brooch||angle<2.5){
        const width=a.w*(brooch?pick([.115,.11,.072,.02,0]):pick([.49,.46,.42,.47,.5]));
        const height=brooch?width*piece.h/piece.w:width*piece.h/piece.w*pick([.76,.76,.68,.57,.53]);
        const top=a.neckY+a.h*(brooch?.052:angle>=3?-.054:-.034);
        adorn+=fit(piece,pinX+(brooch?a.w*pick([.05,.09,.148,0,0]):0),top,width,height,pick([0,-3,-5,4,0]));
        if(!brooch){
          if(angle<3)adorn+='<use xlink:href="#body" clip-path="url(#chin)"/>';
          if(['aurora','umber','honey'].includes(outfit.look)&&angle>=3)
            adorn+='<use xlink:href="#body" clip-path="url(#pack)"/>';
        }
      }
    }
    if(outfit.hat!=='none'){
      const clip=['flower','leaf'].includes(outfit.hat),piece=TAILOR[outfit.hat][view];
      const width=a.w*(clip?pick([.18,.17,.12,.11,.16]):pick([.73,.71,.66,.70,.72]));
      const height=width*piece.h/piece.w*(clip?.88:.77);
      const cx=a.neckX+a.w*(clip?pick([-.21,-.22,-.18,-.11,.19]):pick([0,-.025,-.065,-.03,0]));
      const crown=outfit.hat==='crown';
      const brimDepth=outfit.hat==='wool'?.29:crown?.19:.25;
      const top=clip?a.y+a.h*.147:a.y+a.h*brimDepth-height*(crown?.94:.85);
      adorn+=fit(piece,cx,top,width,height,clip?pick([-13,-16,-21,9,14]):pick([0,-4,-7,4,0]));
      // The brim covers the ear roots. Only uncovered pixels of the original ears remain visible.
    }
    const y=a.neckY,x=a.neckX;
    const turn=0;
    const body='<g transform="translate('+a.neckX+' 0) skewY('+turn+') translate('+(-a.neckX)+' 0)">'+image(r,a.x,a.y,a.w,a.h)+'</g>';
    // A four-phase foot cycle uses the actual illustrated boots instead of
    // translating the entire portrait. Face and garments share a body pivot.
    const leg=Math.sin(gait*Math.PI/4)*1.45,lift=-Math.abs(leg)*.45;
    const defs='<defs><g id="body">'+body+'</g><clipPath id="earTips"><rect x="0" y="0" width="100" height="'+(a.y+a.h*.075)+'"/></clipPath><clipPath id="pack"><ellipse cx="'+(x+a.w*pick([0,0,-.2,-.16,0]))+'" cy="'+(y+a.h*.193)+'" rx="'+(a.w*.192)+'" ry="'+(a.h*.14)+'"/></clipPath><clipPath id="chin"><path d="M0 0H100V'+(y-2.7)+'H'+(x+15)+'Q'+x+' '+(y+1.5)+' '+(x-15)+' '+(y-2.7)+'H0Z"/></clipPath><clipPath id="upper"><rect width="100" height="80.8"/></clipPath><clipPath id="left"><rect x="0" y="79" width="'+x+'" height="21"/></clipPath><clipPath id="right"><rect x="'+x+'" y="79" width="'+(100-x)+'" height="21"/></clipPath></defs>';
    const legs='<g transform="translate('+(-leg*.65)+' '+Math.min(0,-leg)+')"><use xlink:href="#body" clip-path="url(#left)"/></g><g transform="translate('+(leg*.65)+' '+Math.min(0,leg)+')"><use xlink:href="#body" clip-path="url(#right)"/></g>';
    const upper='<g transform="translate(0 '+lift+') rotate('+tilt+' 51 80)"><use xlink:href="#body" clip-path="url(#upper)"/>'+adorn+'</g>';
    const dressed=leg===0?'<use xlink:href="#body"/>'+adorn:legs+upper;
    const src=uri('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="640" height="640" viewBox="0 0 100 100">'+defs+dressed+'</svg>');
    if(cache.size>=80)cache.delete(cache.keys().next().value);cache.set(token,src);return src;
  }
  const groups=[['look','Costumi',coats],['hat','Copricapi',hats],['neck','Sciarpe e spille',necks]];
  function show(root,title,outfit,change){
    title.textContent='La sartoria di Lea';root.replaceChildren();
    const home=root.closest('#home');home.querySelector('h1').textContent='La sartoria di Lea';
    if(!home.querySelector('.workshop-props')){
      const decor=document.createElement('div');decor.className='workshop-props';decor.setAttribute('aria-hidden','true');
      for(const id of ['shelf','lamp','fabric','pins']){const im=new Image();im.alt='';im.className='prop-'+id;im.src=texture(TAILOR.scenery[id]);decor.append(im)}home.prepend(decor);
    }
    let active='look',heading=2,timer=0;
    const sheet=document.createElement('div');sheet.className='atelier';
    sheet.innerHTML='<div class="fitting"><span class="atelier-arc" aria-hidden="true"></span><img class="fitting-fox" alt="Lea con il completo scelto"><span class="ensemble" aria-live="polite"></span><button class="turntable" type="button" aria-label="Ruota Lea di un quarto di giro">↻ Gira</button></div><div class="rack-tabs" role="group" aria-label="Tipo di decorazione"></div><div class="swatches" role="group" aria-label="Capi disponibili"></div>';
    root.append(sheet);const [fox,description,tabs,items]=['.fitting-fox','.ensemble','.rack-tabs','.swatches'].map(s=>sheet.querySelector(s));
    function turnFrame(){
      fox.src=frame(outfit,Math.min(heading,16-heading)/2,0);
      fox.style.transform=heading>8?'scaleX(-1)':'';
    }
    const turnControl=sheet.querySelector('.turntable');
    let queued=0,revision=0;
    turnControl.onclick=async()=>{
      queued=Math.min(4,queued+1);if(timer)return;timer=1;
      try{while(queued&&sheet.isConnected){
        queued--;
        for(let i=0;i<2;i++){
          const next=(heading+2)%16,version=revision,img=new Image();
          img.src=frame(outfit,Math.min(next,16-next)/2,0);await img.decode();
          if(!sheet.isConnected)return;if(version!==revision){queued=0;break}
          heading=next;fox.src=img.src;fox.style.transform=heading>8?'scaleX(-1)':'';
          if(!matchMedia('(prefers-reduced-motion:reduce)').matches)await new Promise(resolve=>setTimeout(resolve,85));
        }
      }}finally{timer=0}
    };
    function refresh(){
      revision++;queued=0;const [,label,options]=groups.find(g=>g[0]===active);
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
  return {restore,frame,show,costumes:coats};
})();
