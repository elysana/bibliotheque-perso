const dosCache=new Map()
function renderSpine(button,photo,book,front=false){
 const source=front?book.cover:book.spine
 const local=source.startsWith('data:image/')
 if(local)button.classList.add('photoPaper')
 button.classList.add('spineA1')
 photo.onload=()=>{
  if(!button.isConnected||(front?book.cover:book.spine)!==source)return
  try{
   let cached=dosCache.get(book.id)
   if(cached?.source!==source||cached.front!==front){
    const canvas=document.createElement('canvas')
    const scale=Math.min(1,720/Math.max(photo.naturalWidth,photo.naturalHeight))
    canvas.width=Math.max(1,Math.round(photo.naturalWidth*scale))
    canvas.height=Math.max(1,Math.round(photo.naturalHeight*scale))
    const ctx=canvas.getContext('2d')
    ctx.drawImage(photo,0,0,canvas.width,canvas.height)
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
    if(local)printPhoto(pixels)
    const result=illustrerDos(pixels,book.id+1)
    ctx.putImageData(new ImageData(result.data,result.width,result.height),0,0)
    canvas.setAttribute('aria-hidden','true')
    cached={source,canvas,front}
   }
   dosCache.delete(book.id)
   dosCache.set(book.id,cached)
   if(dosCache.size>64)dosCache.delete(dosCache.keys().next().value)
   button.append(cached.canvas)
   button.classList.add('a1Ready')
  }catch(error){console.warn('Dos original conservé',error.name)}
 }
}
// Smooth similar paper tones while keeping high-contrast type intact.
function printPhoto({data,width,height}){
 const src=data.slice(),stride=width*4
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const i=y*stride+4*x
  for(let c=0;c<3;c++){
   const j=i+c,v=src[j],avg=(src[j-4]+src[j+4]+src[j-stride]+src[j+stride])/4
   const value=Math.abs(v-avg)<20?v*.35+avg*.65:v
   const flat=.6*value+.4*Math.round(value/16)*16
   data[j]=(flat-125)*1.06+125+(c===0?4:c===1?2:0)
  }
 }
}
