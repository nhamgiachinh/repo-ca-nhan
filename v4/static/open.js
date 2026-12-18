'use strict';
(()=>{
 const chapter='975e533384caef9e32946a39f9a25280', sessionName='aulac-tab-v4'
 const msg=document.getElementById('message'), form=document.getElementById('unlock'),field=document.getElementById('access')
 const readKey=input=>String(input||'').trim().match(/(?:^|#)(?:k=)?([0-9a-f]{64})(?:$|[&\s])/i)?.[1]?.toLowerCase()
 const fail=text=>{form.hidden=false;msg.textContent=text;field.value=''}
 let busy=false
 async function openBook(token){
  if(busy)return
  if(!token){fail('Mở đường dẫn đầy đủ đã nhận, hoặc dán đường dẫn vào ô bên dưới.');return}
  if(!self.crypto?.subtle||!self.DecompressionStream){fail('Trình duyệt này chưa hỗ trợ mở trang. Hãy mở đường dẫn bằng phiên bản Safari hoặc Chrome mới.');return}
  busy=true;form.hidden=true;msg.textContent='Đang mở Âu Lạc…'
  try{
   const raw=Uint8Array.from(token.match(/../g),pair=>parseInt(pair,16))
   const enc=new TextEncoder()
   const material=await crypto.subtle.importKey('raw',raw,'HKDF',false,['deriveKey'])
   const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('au-lac-v4'),info:enc.encode('encrypted-gallery')},material,{name:'AES-GCM',length:256},false,['decrypt'])
   raw.fill(0)
   async function decrypt(id,type){
    const r=await fetch('/v4/r/'+id+'.bin',{credentials:'omit',referrerPolicy:'no-referrer'})
    if(!r.ok)throw new Error('network')
    const b=new Uint8Array(await r.arrayBuffer())
    if(b.length<29)throw new Error('network')
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:new TextEncoder().encode(type),tagLength:128},key,b.subarray(12))
    return new Blob([plain],{type:type==='original'?'image/png':type==='photo'?'image/webp':'application/gzip'})
   }
   const pack=await decrypt(chapter,'book')
   const book=await new Response(pack.stream().pipeThrough(new DecompressionStream('gzip'))).json()
   const urls=new Map()
   function picture(n){
    const id=book.paths[n]
    if(!id)throw new Error('unmapped image')
    if(!urls.has(id))urls.set(id,decrypt(id,'photo').then(blob=>URL.createObjectURL(blob)).catch(e=>{urls.delete(id);throw e}))
    return urls.get(id)
   }
   try{sessionStorage.setItem(sessionName,token)}catch{}
   if(readKey(location.hash)||!location.hash)history.replaceState(null,'',location.pathname+'#album')
   const style=document.createElement('style')
   style.textContent=book.styles
   document.head.append(style)
   const ico=document.createElement('link');ico.rel='icon';ico.href=book.logo;document.head.append(ico)
   document.title=book.title
   const main=document.createElement('template');main.innerHTML=book.body
   document.getElementById('entry-style').remove()
   document.body.replaceChildren(main.content)
   const hydrate=async(el,attempt=0)=>{
    if(!el.isConnected)return
    const n=el.dataset.pic||el.dataset.save
    if(!n)return
    try{
     const src=await picture(n)
     if(!el.isConnected)return
     if(el.tagName==='IMG')el.src=src
     else el.href=src
    }catch{
     if(attempt<2)setTimeout(()=>hydrate(el,attempt+1),900*(attempt+1))
     else el.setAttribute('title','Kiểm tra mạng rồi mở lại ảnh')
    }
   }
   const onScreen=self.IntersectionObserver?new IntersectionObserver(list=>{
    for(const x of list)if(x.isIntersecting){onScreen.unobserve(x.target);hydrate(x.target)}
   },{rootMargin:'160px'}):null
   const select='img[data-pic],a[data-save]'
   function listen(el){
    if(el.tagName==='IMG'&&el.loading==='lazy'&&onScreen)onScreen.observe(el)
    else hydrate(el)
   }
   function scan(node,add){
    if(node.nodeType!==1)return
    const visit=add?listen:e=>onScreen?.unobserve(e)
    if(node.matches(select))visit(node)
    node.querySelectorAll(select).forEach(visit)
   }
   const observer=new MutationObserver(ms=>{for(const m of ms){m.removedNodes.forEach(n=>scan(n,false));m.addedNodes.forEach(n=>scan(n,true))}})
   observer.observe(document.body,{subtree:true,childList:true})
   scan(document.body,true)
   document.addEventListener('click',async event=>{
    const link=event.target.closest('a[data-master]')
    if(!link)return
    event.preventDefault()
    event.stopImmediatePropagation()
    if(link.getAttribute('aria-busy')==='true')return
    const notice=document.getElementById('notify')
    const notify=text=>{
     notice.textContent=text
     clearTimeout(notice.resetTimer)
     notice.resetTimer=setTimeout(()=>notice.textContent='',3000)
    }
    link.setAttribute('aria-busy','true')
    notify('Đang tải ảnh gốc…')
    try{
     const id=book.paths['original/'+link.dataset.master]
     const image=await decrypt(id,'original')
     const src=URL.createObjectURL(image)
     const save=document.createElement('a')
     save.href=src
     save.download=link.download
     save.hidden=true
     document.body.append(save)
     save.click()
     save.remove()
     setTimeout(()=>URL.revokeObjectURL(src),90000)
     notice.textContent=''
    }catch{notify('Chưa tải được ảnh. Anh thử lại khi có mạng nhé.')}
    finally{link.removeAttribute('aria-busy')}
   },true)

   const js=document.createElement('script')
   js.src=URL.createObjectURL(new Blob([book.script],{type:'text/javascript'}))
   js.onload=()=>URL.revokeObjectURL(js.src)
   document.body.append(js)
  }catch(err){
   if(err.name==='OperationError'){try{sessionStorage.removeItem(sessionName)}catch{};fail('Khóa chưa đúng. Hãy dán lại đầy đủ đường dẫn anh đã nhận.')}
   else fail('Chưa tải được trang. Kiểm tra mạng rồi mở lại đường dẫn.')
   busy=false
  }
 }
 form.addEventListener('submit',e=>{e.preventDefault();openBook(readKey(field.value))})
 let token=readKey(location.hash)
 if(!token)try{token=readKey(sessionStorage.getItem(sessionName))}catch{}
 openBook(token)
 window.addEventListener('hashchange',()=>{if(document.getElementById('gate')&&readKey(location.hash))openBook(readKey(location.hash))})
})()
