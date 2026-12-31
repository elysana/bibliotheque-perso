const woods={'Chêne clair':'none','Bouleau ivoire':'saturate(.45) brightness(1.19)','Chêne miel':'saturate(1.32) brightness(.93)','Noyer':'saturate(.85) brightness(.55)','Bois grisé':'saturate(.15) brightness(.91)'}
for(const name of Object.keys(woods))el('wood').add(new Option(name,name))
function settings(){
 let i=mode.selectedIndex
 return db.saved[i-5]||(!i?db:((db.sortViews??={})[i]??={}))
}
function copyFurniture(x){
 return {labels:{...x.labels},woods:{...x.woods},places:{...x.places}}
}
let targetUnit
function unitDialog(i){
 targetUnit=i
 el('unitHeading').textContent=i===db.widths.length?'Ajouter un meuble':'Meuble '+(i+1)
 el('unitName').value=db.labels?.[i]||''
 el('unitWidth').value=db.widths[i]||360
 el('wood').value=db.woods?.[i]||'Chêne clair'
 el('wood').onchange()
 el('unit').showModal()
}
el('wood').onchange=()=>el('sample').style.filter=woods[el('wood').value]
el('addUnit').onclick=()=>unitDialog(db.widths.length)
el('unitForm').onsubmit=e=>{
 e.preventDefault()
 let i=targetUnit
 db.widths[i]=Number(el('unitWidth').value)
 ;(db.labels??={})[i]=el('unitName').value.trim()
 ;(db.woods??={})[i]=el('wood').value
 el('unit').close();persist();draw()
 s.children[i]?.scrollIntoView({block:'nearest',inline:'center'})
}
function groupsOf(blocks){return blocks.map(x=>x.rows.flat().map(y=>y.b.id))}
function storeGroups(groups){
 db.places={}
 groups.forEach((g,i)=>g.forEach(id=>db.places[id]=i))
 db.order=groups.flat();pick=null;persist();draw()
}
function placeAt(blocks,index,before){
 let groups=groupsOf(blocks).map(g=>g.filter(x=>x!==pick))
 let g=groups[index]
 g.splice(before==null?g.length:g.indexOf(before),0,pick)
 storeGroups(groups)
}
function decorateUnit(art,i,blocks){
 const x=settings(),name=x.labels?.[i]
 art.style.setProperty('--toneWood',woods[x.woods?.[i]]||'none')
 let wood=document.createElement('div');wood.className='frameWood';art.append(wood)
 if(!moving&&!name)return
 let sign=document.createElement(moving?'button':'div')
 sign.className='sign'
 sign.textContent=moving&&pick!==null?'Placer ici':name||(moving?'Meuble '+(i+1)+' ✎':'')
 sign.title=name||'Meuble '+(i+1)
 if(moving)sign.onclick=()=>pick===null?unitDialog(i):placeAt(blocks,i)
 art.append(sign)
}
el('save').onclick=()=>{
 el('layoutName').value='Disposition '+(db.saved.length+1)
 el('layout').showModal()
}
el('layoutForm').onsubmit=e=>{
 e.preventDefault()
 let name=el('layoutName').value.trim()
 if(!name)return
 if(db.saved.some(x=>x.name.trim().toLowerCase()===name.toLowerCase()))return alert('Ce nom existe déjà. Choisis un autre nom.')
 let v=view()
 db.saved.push({name,faces:{...faces()},ids:v.ids,widths:v.widths.slice(),...copyFurniture(settings())})
 el('layout').close();persist();options();mode.selectedIndex=mode.length-1;mode.onchange()
}
let selectedLayout
el('forget').onclick=()=>{
 selectedLayout=db.saved[mode.selectedIndex-5]
 if(!selectedLayout)return
 el('discardName').textContent='« '+selectedLayout.name+' »'
 el('discard').showModal()
}
el('keep').onclick=()=>el('discard').close()
el('erase').onclick=()=>{
 const index=db.saved.indexOf(selectedLayout)
 if(index<0)return
 const saved=db.saved.filter(x=>x!==selectedLayout)
 try{localStorage.setItem('atelier2',JSON.stringify({...db,saved}))}
 catch{return alert('Suppression impossible. La disposition est conservée.')}
 db.saved=saved;window.dispatchEvent(new Event('atelier-saved'));selectedLayout=null
 el('discard').close();options();mode.selectedIndex=0;mode.onchange()
 msg.textContent='Disposition supprimée. Tous tes livres sont conservés.'
}
