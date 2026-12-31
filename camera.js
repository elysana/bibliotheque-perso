const camera=el('camera'),video=el('live'),snap=el('snap'),statusCam=el('camStatus')
let stream,attempt=0,target
function release(){
 attempt++
 stream?.getTracks().forEach(t=>t.stop())
 stream=null;video.srcObject=null;video.hidden=true;snap.disabled=true
}
camera.addEventListener('close',release)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&camera.open){release();statusCam.textContent='Caméra arrêtée. Appuie sur Réessayer.'}})
async function startCamera(){
 release()
 let id=attempt
 statusCam.textContent='Autorise l’accès à la caméra si ton navigateur te le demande.'
 try{
 if(!navigator.mediaDevices?.getUserMedia)throw Error()
 let feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false})
 if(id!==attempt||!camera.open){feed.getTracks().forEach(t=>t.stop());return}
 stream=feed;video.hidden=false;video.srcObject=feed
 await video.play()
 if(id!==attempt)return
 snap.disabled=false;statusCam.textContent=target==='shot'?'Cadre le code-barres ou le numéro ISBN de près.':'Cadre le livre. Tu pourras recadrer la photo ensuite.'
 }catch(err){
 if(id!==attempt)return
 release()
 statusCam.textContent=(err.name==='NotAllowedError'?'Accès à la caméra refusé ou bloqué. ':'Caméra indisponible. ')+
 'Essaie le bouton « Appareil photo du téléphone ». Si nécessaire, ouvre cette page dans Chrome sur Android ou Safari sur iPhone et autorise la caméra dans les réglages du site.'
 }
}
for(let key of ['shot','spineCam','coverCam']){
 let input=el(key),btn=document.createElement('button')
 btn.type='button';btn.textContent=input.parentNode.textContent.trim()
 input.parentNode.replaceWith(btn);el('native').append(input);input.hidden=true
 btn.onclick=()=>{
 if(input.disabled)return
 target=key;el('camTitle').textContent={shot:'ISBN ou code-barres',spineCam:'Dos du livre',coverCam:'Couverture'}[key]
 for(let x of el('native').children)x.hidden=x!==input;el('native').htmlFor=key
 camera.showModal();startCamera()
 }
 input.addEventListener('change',()=>camera.close())
}
el('native').addEventListener('click',release)
el('retry').onclick=startCamera
el('cancelCam').onclick=()=>camera.close()
snap.onclick=()=>{
 if(!video.videoWidth)return
 let c=document.createElement('canvas'),input=el(target)
 c.width=video.videoWidth;c.height=video.videoHeight
 c.getContext('2d').drawImage(video,0,0)
 let session=media
 camera.close()
 c.toBlob(file=>{
 if(session!==media||!el('d').open)return
 if(!file)return alert('Capture impossible. Essaie à nouveau.')
 input.onchange({target:{files:[file]}})
 },'image/jpeg',.95)
}
