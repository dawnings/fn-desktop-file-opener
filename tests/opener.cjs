const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const src=fs.readFileSync('fnos/web/open.js','utf8').replace("import('/app/fn-desktop-open/trim.js')","Promise.resolve({TrimApp})")
const tick=()=>new Promise(r=>setImmediate(r))
;(async()=>{
 const parent={postMessage(){}},location={origin:'https://nas.test',search:'?path=/one.mp4&path=/two.mp4&path=/one.mp4'}
 const calls=[],label={},button={},grants=[]
 let handler,permission,allow=false
 vm.runInNewContext(src,{parent,location,URLSearchParams,window:{addEventListener:(type,fn)=>handler=fn},document:{querySelector:s=>s==='p'?label:button},
 setInterval(){},clearInterval(){},TrimApp:class{async authorizeUserFile(p){grants.push(p);return {code:0,data:allow}}},
 async fetch(url,q){calls.push(JSON.parse(q.body));return {ok:true,json:async()=>({permission,accepted:1})}}})
 await tick()
 assert.deepEqual(calls,[{paths:['/one.mp4','/two.mp4'],playlist:true}])
 const msg=(data,source=parent,origin=location.origin)=>handler({data,source,origin})
 const ack={penpal:'synAck',appName:'fn-desktop-open.video',methodNames:['bus.$on']}
 const open=(id,path='/one.mp4')=>({penpal:'call',methodName:'$emit',id,args:['os/app.appMeta',{data:{path,playlist:'true'}}]})
 msg(ack,{});msg(ack,parent,'https://other.test');msg({...ack,appName:'old.video'});msg(open(1));await tick();assert.equal(calls.length,1)
 msg(ack);msg(open(2));await tick();msg(open(2));msg(open(3));await tick()
 assert.equal(calls.length,3);assert.deepEqual(calls[2],{path:'/one.mp4',playlist:true})
 msg(open(4,Array(501).fill('/a')));msg(open(5,undefined),{});msg({...open(6),args:['os/app.activate']});await tick();assert.equal(calls.length,3)
 permission=1;msg(open(7,['/a','/b']));await tick();await button.onclick()
 assert.deepEqual(grants,['/b']);assert.equal(calls.length,4)
 allow=true;msg(open(8,['/a','/b']));await tick();await button.onclick()
 assert.equal(calls.length,6);assert.equal(button.hidden,true)
 console.log('URL, appMeta, duplicate IDs, origin, authorization retry/cancel OK')
})()
