const kinds=['cube','sphere','cylinder','plane'];
const vec={type:'array',items:{type:'number'},minItems:3,maxItems:3};
const tools=[
{name:'get_scene',description:'Read the active YourStudios 3D scene',inputSchema:{type:'object',properties:{}}},
{name:'add_shape',description:'Add a cube, sphere, cylinder, or plane',inputSchema:{type:'object',properties:{kind:{type:'string',enum:kinds},position:vec},required:['kind']}},
{name:'update_shape',description:'Update a shape by ID',inputSchema:{type:'object',properties:{id:{type:'string'},position:vec,rotation:vec,scale:vec,color:{type:'string'}},required:['id']}},
{name:'delete_shape',description:'Delete a shape by ID',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']}}];
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const validVec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const valid=i=>i&&typeof i.id==='string'&&typeof i.name==='string'&&kinds.includes(i.kind)&&validVec(i.position)&&validVec(i.rotation)&&validVec(i.scale)&&/^#[0-9a-f]{6}$/i.test(i.color);
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
async function hash(s){return hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))}
function randomKey(){const b=crypto.getRandomValues(new Uint8Array(32));return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
export default {async fetch(req,env){
const origin=req.headers.get('Origin');const allowed=[...new Set(['https://zeroodevelopercode.github.io','https://zelldacoder.my.id','https://www.zelldacoder.my.id',...(env.ALLOWED_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean)])];
const cors=origin?{'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Headers':'Authorization, Content-Type, MCP-Protocol-Version, Mcp-Session-Id','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}:{};
const finish=r=>{const h=new Headers(r.headers);for(const [k,v] of Object.entries(cors))h.set(k,v);return new Response(r.body,{status:r.status,headers:h})};
if(origin&&!allowed.includes(origin))return finish(json({error:'Origin denied'},403));
if(req.method==='OPTIONS')return finish(new Response(null,{status:204}));
const url=new URL(req.url),path=url.pathname;
let devices;try{devices=JSON.parse(env.DEVICE_TOKENS||'{}')}catch{return finish(json({error:'Server configuration error'},500))}
const auth=req.headers.get('Authorization')||'',bearer=auth.startsWith('Bearer ')?auth.slice(7):'';
const registry=env.SCENES.get(env.SCENES.idFromName('_connector_registry'));
if(path==='/connectors'){
 if(req.method==='GET'){
  if(!bearer)return finish(json({error:'Missing connector management session'},401));
  return finish(await registry.fetch('https://internal/_registry/list',{headers:{Authorization:'Bearer '+bearer}}));
 }
 if(req.method!=='POST')return finish(json({error:'Method not allowed'},405));
 let body;try{body=await req.json()}catch{return finish(json({error:'Invalid JSON'},400))}
 if(body.action==='create'){
  const ip=req.headers.get('CF-Connecting-IP')||'unknown';
  const limit=await registry.fetch('https://internal/_registry/rate-limit',{method:'POST',body:JSON.stringify({ip})});
  if(!limit.ok)return finish(json({error:'Too many connector creations. Try again later.'},429));
  const id=crypto.randomUUID(),key=randomKey(),manageToken=randomKey(),digest=await hash(key),ownerDigest=await hash(manageToken),name=String(body.name||'YourStudios').trim().slice(0,60)||'YourStudios',createdAt=new Date().toISOString();
  const r=await registry.fetch('https://internal/_registry/create',{method:'POST',body:JSON.stringify({id,digest,ownerDigest,name,createdAt})});
  if(!r.ok)return finish(r);
  return finish(json({id,name,key,manageToken,url:`${url.origin}/mcp?key=${encodeURIComponent(key)}`,createdAt,enabled:true}));
 }
 if(!bearer)return finish(json({error:'Missing connector management session'},401));
 const ownerDigest=await hash(bearer);
 if(body.action==='revoke'||body.action==='enable')return finish(await registry.fetch('https://internal/_registry/toggle',{method:'POST',headers:{Authorization:'Bearer '+bearer},body:JSON.stringify({id:body.id,enabled:body.action==='enable'})}));
 if(body.action==='rotate'){
  const key=randomKey(),digest=await hash(key),r=await registry.fetch('https://internal/_registry/rotate',{method:'POST',headers:{Authorization:'Bearer '+bearer},body:JSON.stringify({id:body.id,digest})});
  if(!r.ok)return finish(r);return finish(json({id:body.id,key,url:`${url.origin}/mcp?key=${encodeURIComponent(key)}`}));
 }
 return finish(json({error:'Unknown action'},400));
}
if(!['/mcp','/bridge'].includes(path))return finish(json({error:'Not found'},404));
const queryKey=url.searchParams.get('key');const bearerKey=bearer;const key=queryKey||bearerKey;if(!key||key.length>200)return finish(json({error:'Unauthorized'},401));
const digest=await hash(key),check=await registry.fetch('https://internal/_registry/verify?digest='+digest);
if(!check.ok)return finish(json({error:'Unauthorized'},401));
const record=await check.json();if(!record?.enabled||!record?.id)return finish(json({error:'Unauthorized'},401));
const stub=env.SCENES.get(env.SCENES.idFromName(record.id));return finish(await stub.fetch(req));
}};
export class Scene {
constructor(ctx,env){this.ctx=ctx;this.storage=ctx.storage}
async fetch(req){
const u=new URL(req.url),path=u.pathname;
if(path.startsWith('/_registry/')){
 if(path==='/_registry/list'&&req.method==='GET'){const all=await this.storage.get('connectors')||{},token=(req.headers.get('Authorization')||'').replace(/^Bearer /,''),owner=await hash(token);return json(Object.values(all).filter(x=>x.ownerDigest===owner).map(({digest,ownerDigest,...v})=>v))}
 if(path==='/_registry/rate-limit'&&req.method==='POST'){let b={};try{b=await req.json()}catch{}const ip=b.ip||'unknown',now=Date.now(),entry=await this.storage.get('rate:'+ip)||{start:now,count:0};if(now-entry.start>3600000){entry.start=now;entry.count=0}entry.count++;await this.storage.put('rate:'+ip,entry,{expirationTtl:3600});return entry.count>10?json({error:'Rate limited'},429):json({ok:true})}
 let b={};try{b=await req.json()}catch{}
 const all=await this.storage.get('connectors')||{};
 if(path==='/_registry/create'){all[b.id]={id:b.id,digest:b.digest,ownerDigest:b.ownerDigest,name:b.name,createdAt:b.createdAt,enabled:true};await this.storage.put('connectors',all);return json({ok:true})}
 if(path==='/_registry/verify'){const digest=u.searchParams.get('digest'),r=Object.values(all).find(x=>x.digest===digest&&x.enabled);return r?json({id:r.id,enabled:true}):json({error:'Not found'},404)}
 if(path==='/_registry/toggle'||path==='/_registry/rotate'){const r=all[b.id],token=(req.headers.get('Authorization')||'').replace(/^Bearer /,''),owner=await hash(token);if(!r||r.ownerDigest!==owner)return json({error:'Not found'},404);if(path.endsWith('toggle'))r.enabled=!!b.enabled;else r.digest=b.digest;await this.storage.put('connectors',all);return json({ok:true})}
 return json({error:'Not found'},404);
 }
 let s=await this.storage.get('scene')||{items:[],selected:null,revision:0};
 if(path==='/bridge'&&req.method==='GET')return json(s);
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 let m;try{const body=await req.text();if(body.length>1000000)return json({error:'Too large'},413);m=JSON.parse(body)}catch{return json({error:'Invalid JSON'},400)}
 if(path==='/bridge'){
  if(!Array.isArray(m.items)||m.items.length>500||!m.items.every(valid))return json({error:'Invalid scene'},400);
  if(m.revision!==s.revision)return json(s,409);
  s={items:m.items,selected:m.selected??null,revision:s.revision+1};await this.storage.put('scene',s);return json(s);
 }
 const reply=result=>json({jsonrpc:'2.0',id:m.id,result});
 if(m.id===undefined)return new Response(null,{status:202});
 if(m.method==='initialize')return reply({protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'YourStudios',version:'1.1.0'}});
 if(m.method==='ping')return reply({});
 if(m.method==='tools/list')return reply({tools});
 if(m.method!=='tools/call')return json({jsonrpc:'2.0',id:m.id,error:{code:-32601,message:'Method not found'}});
 try{
  const name=m.params?.name,a=m.params?.arguments||{};
  if(name==='get_scene')return reply({content:[{type:'text',text:JSON.stringify(s)}]});
  if(name==='add_shape'){if(!kinds.includes(a.kind)||(a.position&&!validVec(a.position))||s.items.length>=500)throw Error('Invalid shape');const i={id:crypto.randomUUID(),name:a.kind+' '+(s.items.length+1),kind:a.kind,position:a.position||[0,0,0],rotation:[0,0,0],scale:[1,1,1],color:'#8fa6b8'};s.items.push(i);s.selected=i.id}
  else if(name==='update_shape'){const i=s.items.find(i=>i.id===a.id);if(!i)throw Error('Shape not found');const n={...i};for(const k of ['position','rotation','scale','color'])if(a[k]!==undefined)n[k]=a[k];if(!valid(n))throw Error('Invalid shape');Object.assign(i,n)}
  else if(name==='delete_shape'){if(!s.items.some(i=>i.id===a.id))throw Error('Shape not found');s.items=s.items.filter(i=>i.id!==a.id);if(s.selected===a.id)s.selected=null}
  else throw Error('Unknown tool');
  s.revision++;await this.storage.put('scene',s);return reply({content:[{type:'text',text:JSON.stringify(s)}]});
 }catch(e){return reply({isError:true,content:[{type:'text',text:e.message}]})}
}
}
