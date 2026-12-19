'use strict';
const MochiPlayShop=(()=>{
  let prices=new Map(),offerTokens=new Map();
  const active=new Set();
  const session=()=>sessionStorage.getItem('mochi-player-session');
  const headers=token=>({Authorization:'Bearer '+token,'Content-Type':'application/json'});
  function report(message){
    const status=document.getElementById('playShopStatus');
    if(status)status.textContent=message;
  }
  async function inventory(token){
    const response=await playerFetch('/store/mochi',{headers:headers(token),cache:'no-store'});
    if(!response.ok||token!==session())throw Error('Account non disponibile.');
    return response.json();
  }
  window.addEventListener('play-catalog',event=>{
    prices=new Map(event.detail);
    offerTokens=new Map(event.detail.map(([id,,token])=>[id,token||'']));
    for(const button of document.querySelectorAll('[data-play-id]'))setPrice(button);
  });
  function pendingFor(id){
    return ownerSession===session() && pendingOrders.some(([product,owner])=>product===id && owner===ownerId);
  }
  function setPrice(button){
    const price=prices.get(button.dataset.playId);
    button.hidden=!price||!offersEnabled||ownerSession!==session();
    const pending=pendingFor(button.dataset.playId);
    button.disabled=pending||button.dataset.checking==='1';
    button.textContent=pending?'Pagamento in attesa':price?'Google Play · '+price:'';
  }
  window.addEventListener('play-result',event=>{
    if(event.detail===7)report('Google Play segnala un acquisto già presente. Verifico a quale account appartiene.');
    else report(event.detail===1?'Acquisto annullato.':'Google Play non ha completato l’acquisto.');
  });
  let pendingOrders=[];
  let ownerSession=null, ownerId=null, offersEnabled=false;
  function canRestore(){
    const token=session();
    return !!token && ((ownerSession===token && offersEnabled) ||
      (playWardrobe.session===token && playWardrobe.skins.size>0) ||
      pendingFor('moon') || pendingFor('honey'));
  }
  function refreshRestore(){
    const restore=document.getElementById('playRestore');
    if(restore)restore.hidden=!canRestore();
  }
  function showPending(parent){
    refreshRestore();
    const labels={moon:'Falena lunare',honey:'Custode del miele'};
    const items=ownerSession===session()?pendingOrders.filter(([id,owner])=>owner===ownerId&&labels[id]):[];
    parent.textContent=items.length?'Pagamento in attesa: '+[...new Set(items.map(([id])=>labels[id]))].join(', ')+'.': '';
    parent.hidden=!items.length;
  }
  window.addEventListener('play-pending-list',event=>{
    pendingOrders=event.detail;
    for(const button of document.querySelectorAll('[data-play-id]'))setPrice(button);
    const element=document.getElementById('playPendingStatus');
    if(element)showPending(element);
  });
  window.addEventListener('play-receipt',async event=>{
    const token=session();
    const [productId,purchaseToken,owner]=event.detail;
    if(!token||previewMode!=='real')return;
    const verification=JSON.stringify([token,purchaseToken]);
    if(active.has(verification))return;
    active.add(verification);
    let ownerVerified=false;
    try{
      const data=await inventory(token);
      if(data.accountId!==owner||token!==session())return;
      ownerVerified=true;
      const previous=playWardrobe;
      const response=await playerFetch('/store/mochi',{method:'POST',headers:headers(token),body:JSON.stringify({productId,purchaseToken})});
      if(!response.ok)throw Error();
      const verified=await response.json();
      if(token!==session())return;
      if(!Array.isArray(verified.skins)||!verified.skins.includes(productId))throw Error();
      if(playWardrobe!==previous && playWardrobe.session===token){
        await recoverPlayWardrobe();
        if(token!==session())return;
        if(!playWardrobe.skins.has(productId)){
          report('Inventario Google Play aggiornato.');
          return;
        }
      }else updatePlayWardrobe(token,verified.skins);
      if($('home').dataset.tab==='shop'&&!$('panel').open)tab('shop');
      report('Costume disponibile in Sartoria.');
    }catch{
      if(token===session()&&(ownerVerified||(ownerSession===token&&ownerId===owner)))
        report('Verifica in attesa. Potrai recuperare il costume dal Bazar.');
    }finally{active.delete(verification)}
  });
  function offer(item,parent){
    if(!window.MochiPlay||!session()||previewMode!=='real'||!['moon','honey'].includes(item.id))return;
    const button=document.createElement('button');button.className='wood';button.dataset.playId=item.id;
    setPrice(button);parent.append(button);
    button.onclick=async()=>{
      const token=session(),price=prices.get(item.id),offerToken=offerTokens.get(item.id);
      if(!price||!token||button.disabled||button.hidden)return;
      button.dataset.checking='1';button.disabled=true;
      try{
        const data=await inventory(token);
        if(!document.getElementById('panel').open||!button.isConnected||button.hidden||token!==session()||pendingFor(item.id)||prices.get(item.id)!==price||offerTokens.get(item.id)!==offerToken)return;
        if(data.skins.includes(item.id)){updatePlayWardrobe(token,data.skins);closePanel();tab('shop');return}
        if(data.playOffersEnabled!==true){offersEnabled=false;button.hidden=true;refreshRestore();return}
        window.MochiPlay.buy(item.id,data.accountId,price,offerToken);
        closePanel();
      }catch{button.textContent='Riprova con Google Play'}
      finally{delete button.dataset.checking;button.disabled=pendingFor(item.id)}
    };
  }
  let refreshedSession=null;
  function refresh(force=false){
    const token=session();
    if(window.MochiPlay && token){
      if(force||token!==ownerSession||!offersEnabled){
        if(token!==ownerSession){ownerSession=null;ownerId=null;offersEnabled=false}
        inventory(token).then(data=>{
          if(session()!==token)return;
          ownerSession=token;ownerId=data.accountId;offersEnabled=data.playOffersEnabled===true;
          for(const button of document.querySelectorAll('[data-play-id]'))setPrice(button);
          const element=document.getElementById('playPendingStatus');
          if(element)showPending(element);
        }).catch(()=>{});
      }
      if(!force && token===refreshedSession)return;
      refreshedSession=token;
      window.MochiPlay.refreshCatalog();
    }
  }
  return {offer,refresh,showPending,canRestore,refreshRestore};
})();

