const clean=s=>String(s).replace(/^\s*ISBN(?:-1[03])?\s*:?/i,'').replace(/[\s\u2010-\u2015-]/g,'').toUpperCase()
function digit(s){return (10-[...s].reduce((n,c,i)=>n+c*(1+i%2*2),0)%10)%10}
function valid(value){
 let s=clean(value)
 if(/^\d{9}[\dX]$/.test(s)&&[...s].reduce((n,c,i)=>n+(c==='X'?10:+c)*(10-i),0)%11===0){let a='978'+s.slice(0,9);return a+digit(a)}
 return /^97[89]\d{10}$/.test(s)&&digit(s.slice(0,12))===+s[12]?s:''
}
function shortCode(s){if(!s.startsWith('978'))return '';let a=s.slice(3,12),c=(11-[...a].reduce((n,v,i)=>n+v*(10-i),0)%11)%11;return a+(c===10?'X':c)}
function extract(text){
 for(let line of text.split(/\n/)){
 let s=clean(line.replace(/ISBN(?:-1[03])?/ig,'').replace(/[Oo]/g,'0').replace(/[Il]/g,'1').replace(/[^0-9Xx]/g,''))
 for(let x of s.match(/97[89]\d{10}/g)||[])if(valid(x))return x
 if(valid(s))return valid(s)}
 return ''
}
let epoch=0,lastCode='',foundCover='',timer,editing
const note=s=>{el('notice').textContent=s;if(s&&el('d').open&&el('notice').getBoundingClientRect().bottom<0)el('notice').scrollIntoView({block:'center'})}
function busy(b){for(let x of ['find','shot','album'])el(x).disabled=b;el('f').querySelector('button:not([type])').disabled=b}
function resetSearch(b){clearTimeout(timer);epoch++;editing=b;lastCode=foundCover='';note('');busy(false)}
el('d').addEventListener('close',()=>resetSearch())
const yearOf=s=>String(s).match(/\b(?:1[5-9]|20)\d\d\b/)?.[0]
const cm=s=>String(s).replace(',','.').match(/^(\d+(?:\.\d+)?)\s*cm/i)?.[1]
async function request(url,xml=false){
 let controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000),r;try{r=await fetch(url,{signal:controller.signal,referrerPolicy:'no-referrer'})}finally{clearTimeout(timeout)}
 if(!r.ok)throw Error(r.status)
 return xml?r.text():r.json()
}
async function national(code){
 let query= [code,shortCode(code)].filter(Boolean).map(v=>'bib.isbn all "'+v+'"').join(' or ')
 let xml=await request('https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcxchange&query='+encodeURIComponent(query),true)
 let doc=new DOMParser().parseFromString(xml,'application/xml')
 for(let r of doc.getElementsByTagNameNS('*','record')){
 if(!r.getAttribute('format'))continue
 const field=(tag,key)=>r.querySelector('[tag="'+tag+'"] [code="'+key+'"]')?.textContent.trim()
 if(![...r.querySelectorAll('[tag="010"] [code="a"],[tag="073"] [code="a"]')].some(x=>valid(x.textContent)===code))continue
 let dims=field('215','d')||'',m=dims.replace(/,/g,'.').match(/^(\d+(?:\.\d+)?)(?:\s*[x×]\s*(\d+(?:\.\d+)?))?\s*cm/i)
 return {summary:field('330','a'),t:field('200','a'),a:field('200','f'),ed:field('214','c')||field('210','c'),year:yearOf(field('214','d')||field('210','d')),co:field('225','a'),edition:field('205','a'),height:m?.[1],width:m?.[2]}
 }}
async function openBook(code){
 let data=await request('https://openlibrary.org/api/books?bibkeys=ISBN:'+code+'&format=json&jscmd=data'),v=data['ISBN:'+code]
 if(v)return {t:v.title,a:v.authors?.map(a=>a.name).join(', '),ed:v.publishers?.[0]?.name,year:yearOf(v.publish_date),image:v.cover?.medium?.replace(/^http:/,'https:')}
}
async function google(code){
 let data=await request('https://www.googleapis.com/books/v1/volumes?q=isbn:'+code)
 let v=data.items?.map(i=>i.volumeInfo).find(x=>x.industryIdentifiers?.some(y=>valid(y.identifier)===code))
 if(!v)return
 return {summary:v.description,t:v.title,a:v.authors?.join(', '),ed:v.publisher,year:yearOf(v.publishedDate),height:cm(v.dimensions?.height),width:cm(v.dimensions?.width),depth:cm(v.dimensions?.thickness),image:v.imageLinks?.thumbnail?.replace(/^http:/,'https:')}
}
function largeCover(url){
 if(/^https:\/\/covers\.openlibrary\.org\//.test(url))return url.replace(/-[MS]\.jpg/,'-L.jpg')
 if(/^https:\/\/books\.google(?:usercontent)?\.com\//.test(url))return url.replace(/([?&]zoom=)1\b/,'$'+'1'+'2')
 return url
}
async function coverFor(urls,id){
 for(let u of new Set(urls.filter(Boolean).flatMap(u=>[largeCover(u),u]))){
 if(id!==epoch)return
 if(!/^(https:\/\/(covers.openlibrary.org|books.google.com|books.googleusercontent.com)\/|\d+\.jpg$)/.test(u))continue
 let img=new Image;img.referrerPolicy='no-referrer'
 let ok=await new Promise(resolve=>{let t=setTimeout(()=>resolve(false),4500);img.onload=()=>{clearTimeout(t);resolve(img.naturalWidth>10)};img.onerror=()=>{clearTimeout(t);resolve(false)};img.src=u})
 if(ok&&id===epoch){foundCover=u;if(!el('details').hidden)el('jacket').replaceChildren(img);el('pic').src=u;el('pic').style.display='block';return}
 }}
let filled={}
function sizes(text){
 let m=String(text||'').replace(/,/g,'.').match(/^\s*([\d.]+)\s*[x×]\s*([\d.]+)(?:\s*[x×]\s*([\d.]+))?\s*(mm|cm|inches|in)\b/i)
 if(!m)return {}
 let factor=({cm:1,mm:.1,in:2.54,inches:2.54})[m[4].toLowerCase()]
 let [height,width,depth]=m.slice(1,4).map(n=>n?Math.round(+n*factor*100)/100:undefined)
 if(!(height>0&&width>0)||depth>=Math.min(height,width))return {}
 return {height,width,depth}
}
async function editionByISBN(code){
 const v=await request('https://openlibrary.org/isbn/'+code+'.json')
 if(!v.title)return
 let summary=v.description?.value||v.description
 if(!summary&&/^\/works\/OL\d+W$/.test(v.works?.[0]?.key)){
 try{let work=await request('https://openlibrary.org'+v.works[0].key+'.json');summary=work.description?.value||work.description}catch{}}
 return {...sizes(v.physical_dimensions),summary:typeof summary==='string'?summary:'',t:v.title,ed:v.publishers?.[0],year:yearOf(v.publish_date),edition:v.edition_name,image:v.covers?.[0]>0?'https://covers.openlibrary.org/b/id/'+v.covers[0]+'-M.jpg':undefined}
}
async function lookup(){
 clearTimeout(timer)
 let code=valid(el('isbn').value)
 if(!code){note('Vérifie les 10 ou 13 caractères de l’ISBN.');return}
 let id=++epoch;lastCode=code;el('isbn').value=code;foundCover=''
 let duplicate=db.all.find(b=>b.id!==editing?.id&&valid(b.isbn||'')===code)
 if(duplicate){busy(false);note('Déjà dans ta bibliothèque — '+duplicate.title);return}
 busy(true);note('Recherche de cette édition…')
 let rows=[],names=['BnF','Open Library','Google Books','Open Library']
 function apply(){
 for(let key of ['t','a','ed','co','year','edition','height','width','depth','summary']){
 let value=rows.find(x=>x?.[key])?.[key]
 if(value&&(!el(key).value||el(key).value===filled[key])){el(key).value=value;filled[key]=el(key).value}}
 }
 let results=await Promise.allSettled([national,openBook,google,editionByISBN].map(async(fn,i)=>{
 let data=await fn(code)
 if(id!==epoch||!data)return
 rows[i]=data;apply()
 if(!el('details').hidden&&el('summary').value)el('story').textContent=el('summary').value
 if(data.t)note('Titre trouvé · '+data.t+' · Recherche des autres informations…')
 }))
 if(id!==epoch)return
 busy(false)
 let sources=[...new Set(names.filter((_,i)=>rows[i]?.t))]
 note(sources.length?'Notice trouvée · '+sources.join(' + '):((results.every(x=>x.status==='rejected')?'Catalogues inaccessibles. ':'Notice non trouvée. ')+'Tu peux enregistrer avec l’ISBN seul.'))
 if(!editing?.hideCover&&!(editing&&coverOf(editing))&&!media.cover)await coverFor([rows[1]?.image,rows[3]?.image,rows[2]?.image,'https://covers.openlibrary.org/b/isbn/'+code+'-M.jpg?default=false'],id)
}
el('find').onclick=lookup
el('isbn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();lookup()}}
function changed(){
 resetSearch(editing)
 for(let key in filled)if(el(key).value===filled[key])el(key).value=''
 filled={};if(!editing)el('pic').style.display='none'
 if(valid(el('isbn').value))timer=setTimeout(lookup,400)
}
el('isbn').oninput=changed
el('d').addEventListener('close',()=>{filled={}})
const scripts={}
function loadScript(name){return scripts[name]??=new Promise((resolve,reject)=>{let script=document.createElement('script');script.onload=resolve;script.onerror=()=>{delete scripts[name];reject(Error())};script.src=name;document.head.append(script)})}
async function scan(canvas,id){
 const original=canvas;let ctx=canvas.getContext('2d',{willReadFrequently:true})
 try{if('BarcodeDetector' in window){let hits=await new BarcodeDetector({formats:['ean_13']}).detect(canvas);for(let hit of hits)if(valid(hit.rawValue))return valid(hit.rawValue)}}catch{}
 await loadScript('scan.js')
 for(let i=0;i<2;i++){
 let {width:w,height:h}=canvas
 try{let v=valid(readEAN(ctx.getImageData(0,0,w,h).data,w,h));if(v)return v}catch{}
 if(!i){let rotated=document.createElement('canvas');rotated.width=h;rotated.height=w;let r=rotated.getContext('2d');r.translate(h,0);r.rotate(Math.PI/2);r.drawImage(canvas,0,0);ctx=r;canvas=rotated}}
 if(id!==epoch)return
 note('Lecture des chiffres sur l’appareil…')
 await loadScript('tesseract.min.js')
 let base=new URL('.',location.href).href
 let worker=await Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base+'tesseract-core-lstm.wasm.js',langPath:base.slice(0,-1),workerBlobURL:false})
 try{await worker.setParameters({tessedit_pageseg_mode:'11'});return extract((await worker.recognize(original.toDataURL('image/png'))).data.text)}finally{await worker.terminate()}
}
el('album').onchange=
el('shot').onchange=async e=>{
 let file=e.target.files[0];if(!file)return;e.target.value='';clearTimeout(timer)
 let id=++epoch;busy(true);note('Lecture du code-barres…')
 try{
 let im=await decodePhoto(file),ratio=Math.min(1,1800/Math.max(im.width,im.height)),c=document.createElement('canvas')
 c.width=im.width*ratio;c.height=im.height*ratio;c.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0,c.width,c.height);im.close?.()
 let code=await Promise.race([scan(c,id),new Promise((_,reject)=>setTimeout(reject,35000))])
 if(id!==epoch)return
 if(!code)throw Error()
 el('isbn').value=code;changed();await lookup()
 }catch{if(id===epoch){epoch++;busy(false);note('Lecture impossible. Reprends la photo de près, sans reflet, ou saisis l’ISBN.')}}}
