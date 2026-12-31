(()=>{
 const base='/app/fn-desktop-open',label=document.querySelector('p'),button=document.querySelector('button')
 let generation=0,chain=Promise.resolve(),sdk
 function open(paths,playlist){
  if(!Array.isArray(paths)||!paths.length||paths.length>500||paths.some(v=>typeof v!=='string'||!v.startsWith('/')||/[\0\r\n|]/.test(v)))return
  paths=[...new Set(paths)]
  const id=++generation,attempted=new Set(),body=paths.length===1?{path:paths[0],playlist:playlist===true||playlist==='true'}:{paths,playlist:true}
  button.hidden=true
  async function submit(){
   if(id!==generation)return
   label.textContent='正在请求电视打开…'
   const response=await fetch(base+'/api/open',{method:'POST',headers:{'Content-Type':'application/json','X-Fn-Desktop':'1'},body:JSON.stringify(body)})
   if(id!==generation)return
   if(!response.ok){label.textContent=response.status===403?'当前用户无权读取所选文件':'无法打开，请检查文件类型和桌面连接';return}
   const result=await response.json()
   if(id!==generation)return
   const path=paths[result.permission]
   if(!path){label.textContent='已请求电视打开 '+result.accepted+' 项';return}
   if(attempted.has(path)||parent===window){label.textContent='桌面无法读取此文件，请检查共享目录和桌面账号权限';return}
   label.textContent='需要授权所选文件 '+path.split('/').pop()
   button.hidden=false
   button.onclick=async()=>{
    if(id!==generation||button.hidden)return
    button.hidden=true;attempted.add(path)
    try{
     sdk??=import('/app/fn-desktop-open/trim.js').then(({TrimApp})=>new TrimApp())
     const app=await sdk
     if(id!==generation)return
     const r=await app.authorizeUserFile(path)
     if(id!==generation)return
     if(r?.code===0&&(r.data===true||(Array.isArray(r.data)&&r.data.includes(path))))await submit()
     else label.textContent='未授权，已停止打开'
    }catch{if(id===generation)label.textContent='授权失败，请重新选择文件'}
   }
  }
  chain=chain.then(submit).catch(()=>{if(id===generation)label.textContent='桌面连接失败'})
 }
 const params=new URLSearchParams(location.search)
 open(params.getAll('path'),params.get('playlist'))
 if(parent===window)return
 let connected=false,count=0
 const origin=location.origin,seen=new Set(),send=data=>parent.postMessage(data,origin)
 const timer=setInterval(()=>{if(++count>50)clearInterval(timer);else send({penpal:'syn'})},100)
 window.addEventListener('message',event=>{
  if(event.source!==parent||event.origin!==origin)return
  const m=event.data
  if(!m||typeof m!=='object')return
  if(!connected&&m.penpal==='synAck'&&['fn-desktop-open.video','fn-desktop-open.audio','fn-desktop-open.image'].includes(m.appName)&&Array.isArray(m.methodNames)&&m.methodNames.includes('bus.$on')){
   connected=true;clearInterval(timer)
   send({penpal:'ack',methodNames:['$emit'],config:{}})
   send({penpal:'call',id:'desktop-open-meta',methodName:'bus.$on',args:['os/app.appMeta']})
   return
  }
  if(!connected||m.penpal!=='call'||m.methodName!=='$emit'||!Array.isArray(m.args)||m.args[0]!=='os/app.appMeta'||!['number','string'].includes(typeof m.id)||seen.has(m.id))return
  seen.add(m.id);if(seen.size>500)seen.delete(seen.values().next().value)
  send({penpal:'reply',id:m.id,resolution:'fulfilled',returnValue:null})
  const data=m.args[1]?.data
  if(data?.path)open(Array.isArray(data.path)?data.path:[data.path],data.playlist)
 })
})()
