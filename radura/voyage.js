'use strict';
// Map pins and the staircase use the same coordinates in CSS pixels.
const Voyage=(()=>{
 function stage(){
   const host=document.getElementById('scene'),el=host.parentElement,w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
   host.replaceChildren();
   const region=Number(el.dataset.region),level=Radura.levels.indexOf(Radura.level),world=region%3;
   const first=Radura.levels.findIndex(l=>l.region===Radura.level.region);
   const vista='url("islands/'+((level-first)%2?'glade-':'horizon-')+region+'.webp")';
   el.style.setProperty('--vista',vista);el.style.setProperty('--door','url("islands/door-'+region+'.webp")');
   el.style.setProperty('--framing',(43+level*7%15)+'%');
   for(const mount of [el.querySelector('.field'),el.querySelector('#pieces')]){
     mount.querySelector('.edge-weather')?.remove();
     const layer=document.createElement('span');layer.className='edge-weather';layer.setAttribute('aria-hidden','true');
     for(let i=0;i<(world===2?2:6);i++){
       const p=document.createElement('i');p.className=['edge-leaf','edge-flake','edge-comet'][world]+' weather-'+region;
       if(mount.classList.contains('field')&&el.classList.contains('irregular')){
         const col=i%6,first=Radura.level.initial.findIndex((v,k)=>k%6===col&&v!==-1),tile=el.querySelectorAll('.cell')[first];
         if(!tile)continue;
         const box=tile.getBoundingClientRect(),field=mount.getBoundingClientRect();
         p.style.left=(box.left-field.left+box.width*(i%2?.82:.14))+'px';p.style.top=(box.top-field.top-2)+'px';
       }else p.style.setProperty('--left',(i%2?91-i*1.7:3+i*2.2)+'%');
       p.style.setProperty('--period',(6.5+i*.55)+'s');p.style.setProperty('--lag',(-i*2.3)+'s');layer.append(p)
     }
     mount.append(layer)
   }
 }
 return {stage};
})();
