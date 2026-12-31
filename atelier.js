const ornaments={
 chat:['Chat',80,52,'<span class="cat"></span>'],
 plante:['Pilea',68,94,`<svg viewBox="0 0 68 94"><path d="M34 70Q39 42 32 14M34 49Q30 27 12 27M35 41Q43 18 55 24M35 58Q48 35 58 45M34 60Q18 41 13 48" stroke="#525e37" fill="none" stroke-width="2"/>
 <g stroke="#536044" stroke-width=".6"><circle fill="#7e9056" cx="30" cy="13" r="12"/><circle fill="#506d50" cx="14" cy="28" r="13"/><circle fill="#92a462" cx="54" cy="23" r="12"/><circle fill="#6d8956" cx="54" cy="44" r="13"/><circle fill="#92a464" cx="13" cy="48" r="10"/><circle fill="#3e6952" cx="32" cy="38" r="12"/></g><path fill="#ba6946" d="M12 61H56L50 93H18Z"/><path fill="#de976e" d="M10 58h48v8H10zM16 68h5l4 24h-5z"/><path fill="#75432e" opacity=".4" d="M12 66h44v3H13zM50 69h5l-5 24h-5z"/></svg>`],
 vase:['Vase',48,74,`<svg viewBox="0 0 48 74"><path stroke="#425c65" fill="#69959a" d="M15 2H33Q28 23 39 30Q56 48 38 73H10Q-8 48 9 30Q20 23 15 2Z"/><path d="M19 5Q24 24 13 34Q4 47 13 67" stroke="#bfdbd1" stroke-width="5" opacity=".55" fill="none"/><path fill="#315965" opacity=".55" d="M30 28Q45 44 31 72H38Q56 47 30 28"/><path d="M2 45Q24 52 46 45M2 51Q24 59 46 51M14 3H34" stroke="#f1d8a1" stroke-width="3" fill="none"/></svg>`]
}
Object.assign(ornaments,{
 bougie:['Bougie',39,57,`<svg viewBox="0 0 39 57"><path fill="#d19647" d="M20 0Q7 17 20 18Q29 15 20 0"/><path stroke="#4b3930" d="M20 12v12"/><rect x="3" y="20" width="33" height="36" rx="4" fill="#ad6251"/><path fill="#de9880" d="M6 22h5v32H6z"/><path fill="#843e38" d="M31 22h4v31h-4z"/><rect x="11" y="28" width="17" height="18" fill="#f3e5c7"/><path stroke="#9e7757" d="M15 35h9m-7 4h5"/></svg>`],
 cadre:['Cadre',61,75,`<svg viewBox="0 0 61 75"><rect x="2" y="1" width="57" height="73" fill="#835b3e"/><rect x="5" y="4" width="51" height="66" fill="#f2e7cb"/><path fill="#a2bcc0" d="M11 12h39v49H11z"/><circle fill="#ffe4ab" cx="37" cy="24" r="8"/><path fill="#788665" d="M11 32l39 18v11H11z"/><path fill="#355b50" d="M11 54l39-19v26H11z"/><path stroke="#cda576" d="M3 73V2h55" fill="none"/></svg>`],
 theiere:['Théière',78,50,`<svg viewBox="0 0 78 50"><path stroke="#526a79" stroke-width="5" fill="none" d="M55 19C82 0 81 44 55 38"/><path fill="#617f90" d="M24 27L6 12H0L20 41Z"/><path fill="#7696a2" stroke="#435966" d="M25 14Q6 29 28 49H54Q75 29 56 14Z"/><path stroke="#e4d7b8" stroke-width="3" fill="none" d="M19 26h43M19 34h43"/><path fill="#455e70" d="M21 13Q41-2 60 13Z"/><circle cx="41" cy="5" r="4" fill="#415360"/><path stroke="#ffffff55" fill="none" stroke-width="4" d="M28 17Q18 32 30 43"/></svg>`]
})
function createDecor(kind,index){
 let id=db.all.length
 db.all.push({id,decor:kind,title:ornaments[kind][0]})
 db.order.splice(index,0,id);return id
}
if(!db.decorVersion){createDecor('chat',Math.min(8,db.order.length));db.decorVersion=1;persist()}
el('addDecor').onclick=()=>el('catalog').showModal()
for(let [kind,[name,w,h,art]] of Object.entries(ornaments)){
 let option=document.createElement('button')
 option.innerHTML='<span style="width:'+w+'px;height:'+h+'px">'+art+'</span>'+name
 option.onclick=()=>{
 let i=pick===null?db.order.length:db.order.indexOf(pick)
 pick=createDecor(kind,i);persist();el('catalog').close();draw()
 }
 el('choices').append(option)
}
el('removeDecor').onclick=()=>{
 if(!db.all[pick]?.decor)return
 db.order=db.order.filter(id=>id!==pick);pick=null;persist();draw()
}
el('endPlace').onclick=()=>{
 if(pick===null)return
 db.order=db.order.filter(id=>id!==pick);db.order.push(pick);if(db.places)delete db.places[pick];pick=null;persist();draw()
}
function adjust(k,box,c,crop){
 let values=[0,0,0],controls=document.createElement('div')
 controls.className='corrections'
 let outputs=[]
 function repaint(){outputs.forEach((v,i)=>v.textContent=values[i]+(i?' %':'°'));crop()}
 ;['Rotation','Perspective verticale','Perspective horizontale'].forEach((label,i)=>{
 let line=document.createElement('div')
 line.innerHTML='<span>'+label+'</span><button type="button" aria-label="'+label+' moins">−</button><output></output><button type="button" aria-label="'+label+' plus">+</button>'
 outputs.push(line.querySelector('output'))
 line.querySelectorAll('button').forEach((btn,j)=>btn.onclick=()=>{let max=i?36:20;values[i]=Math.max(-max,Math.min(max,values[i]+(j?1:-1)*(i?2:.5)));repaint()})
 controls.append(line)
 })
 let reset=document.createElement('button');reset.type='button';reset.textContent='Réinitialiser les angles'
 reset.onclick=()=>{values.fill(0);repaint()}
 controls.append(reset);box.querySelector('.corrections')?.remove();c.after(controls)
 return {values,reset:reset.onclick}
}
function rectify(c,[a,v,h]){
 if(!a&&!v&&!h)return
 let w=c.width,n=c.height,ctx=c.getContext('2d'),src=ctx.getImageData(0,0,w,n).data,out=ctx.createImageData(w,n)
 let r=-a*Math.PI/180,cs=Math.cos(r),sn=Math.sin(r)
 for(let y=0;y<n;y++)for(let x=0;x<w;x++){
 let u=x-w/2,t=y-n/2,f=1+v*t/n/100+h*u/w/100
 let X=Math.max(0,Math.min(w-1,(u*cs-t*sn)/f+w/2)),Y=Math.max(0,Math.min(n-1,(u*sn+t*cs)/f+n/2))
 let i=Math.floor(X),j=Math.floor(Y),dx=X-i,dy=Y-j,p=4*(i+j*w),q=i<w-1?p+4:p,b=j<n-1?w*4:0
 for(let z=0;z<3;z++)out.data[4*(x+y*w)+z]=(src[p+z]*(1-dx)+src[q+z]*dx)*(1-dy)+(src[p+b+z]*(1-dx)+src[q+b+z]*dx)*dy
 out.data[4*(x+y*w)+3]=255
 }
 ctx.putImageData(out,0,0)
}
function showBook(b){
 let pane=el('details'),art=el('jacket');art.style.background=""
 el('bookTitle').textContent=b.title;function credits(){
 el('byline').textContent=b.author||el('a').value||'Auteur non renseigné'
 el('publisher').textContent=[b.ed||el('ed').value||'Éditeur non renseigné',b.year||el('year').value].filter(Boolean).join(' · ')
 }
 function refresh(){
 credits()
 let url=media.cover?el('coverView').toDataURL():foundCover||coverOf(b)
 art.replaceChildren()
 let mock=()=>{art.replaceChildren();let title=document.createElement('strong');title.textContent=b.title;art.append(title);art.style.background=color(b);art.style.color='#fff';title.style.textShadow='0 1px 4px #251807,0 0 8px #251807'}
 if(url){let im=new Image;im.alt=b.title;im.referrerPolicy='no-referrer';im.onerror=()=>{if(art.contains(im))mock()};art.append(im);im.src=url
 let large=largeCover(url)
 if(large!==url){
 let hd=new Image;hd.alt=b.title;hd.referrerPolicy='no-referrer'
 hd.onload=()=>{if(art.contains(im)&&hd.naturalWidth>Math.max(50,im.naturalWidth))art.replaceChildren(hd)}
 hd.src=large
 }}else mock()
 el('story').textContent=el('summary').value||'Aucun synopsis disponible pour cette édition.'
 }
 pane.hidden=false;el('f').hidden=true;refresh()
 el('modify').onclick=()=>{pane.hidden=true;el('f').hidden=false;el('d').scrollTop=0}
 if(b.isbn&&!b.checkedV8&&(!b.author||!b.ed||!b.summary||!coverOf(b)||!b.height||!b.width||!b.depth)&&!b.pending){
 el('story').textContent=b.summary||'Recherche du synopsis…'
 let current=media
 lookup().then(()=>{if(current!==media||!el('d').open)return
 refresh()
 if(!pane.hidden){for(let [key,id] of [['author','a'],['ed','ed'],['year','year']])if(!b[key]&&el(id).value)b[key]=el(id).value
 if(b.summary||el('summary').value)b.checkedV8=true;
 for(let key of ['summary','height','width','depth'])if(!b[key]&&el(key).value)b[key]=el(key).value
 if(foundCover&&!b.cover&&!b.hideCover)b.cover=foundCover
 persist()
 }
 })
 }
}
