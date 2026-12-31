// Essai 1. Utiliser illustrerDos(source, graine) sur ImageData recadrée. Graine numérique stable par livre. Conserver la photo originale.
// Sortie : copie RGBA. Appliquer à l'import, sur le dos avant mise en rayon.
function illustrerDos(source,graine=1) {
 const {data:p,width:w,height:h}=source, out=new Uint8ClampedArray(p)
 const clamp=n=>Math.min(1,Math.max(0,n)), mix=(a,b,k)=>a+(b-a)*k
 const k=h/250, phase=graine*13.72
 const epaisseur=.55, radius=Math.min(k*2,w*.085)/k
 const wave=(t,f)=>.25*Math.sin(t*.13+f)+.22*Math.sin(t*.37-f)+.14*Math.sin(t*.83+f)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x),u=(x+.5)/k,v=(y+.5)/k,a=w/k-u,b=h/k-v
  const side=Math.min(u+wave(v,phase)*.55,a+wave(v,phase+1)*.52)
  const cap=Math.min(v+wave(u,phase+3)*.65,b+wave(u,phase+5)*.57)
  const d=side<radius&&cap<radius ? radius-Math.hypot(radius-side,radius-cap):Math.min(side,cap)
  const ink=clamp((Math.max(1.17*epaisseur-side,1.66*epaisseur-cap,1.36*epaisseur-d)+.5/k)*k)
  const light=clamp((.69-Math.abs(u-2.7-wave(v,phase)*.38))*k)*clamp(Math.sin(v*.077+phase)+.28)*clamp((cap-3)*.4)
  const shade=clamp((.61-Math.abs(a-2.55-wave(v,phase+1)*.44))*k)*clamp(Math.sin(v*.102-phase)+.38)
  for(let c=0;c<3;c++){
   let val=p[i+c]
   const paper=[255,248,225][c]
   val=mix(val,paper,.053)
   val=mix(val,paper,light*.51)
   val=mix(val,21,shade*.34)
   out[i+c]=mix(val,[23,19,17][c],ink*.98)
  }
  out[i+3]*=clamp((d+.5/k)*k)
 }
 return {data:out,width:w,height:h}
}
if(typeof module!=='undefined')module.exports=illustrerDos
