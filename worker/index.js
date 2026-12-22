
const DB='https://glwshrpmbixnrrtomtyi.supabase.co';
const PUB='sb_publishable_6r0P-BtlaKEtGQE7q0IgpA_7Q5UWvd7';
async function db(key,op,data={}) {
 const r=await fetch(DB+'/rest/v1/rpc/ys_access',{method:'POST',headers:{apikey:PUB,'Content-Type':'application/json'},body:JSON.stringify({p_key:key,p_op:op,p_data:data})});
 if(!r.ok)throw Error('Database request failed: '+r.status);
 return await r.json();
}
const kinds=['cube','sphere','cylinder','plane','cone','torus','mesh'];
const vec={type:'array',items:{type:'number'},minItems:3,maxItems:3};
const tools=[
{name:'capture_viewport',description:'Capture the current open YourStudios viewport as an image. Requires the project editor to be open and connected. Use after modeling to visually inspect results.',inputSchema:{type:'object',properties:{}}},
{name:'list_projects',description:'List saved projects for this device',inputSchema:{type:'object',properties:{}}},
{name:'get_project',description:'Get active project ID and name',inputSchema:{type:'object',properties:{}}},
{name:'select_project',description:'Select an existing project by external ID',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']}},
{name:'get_scene',description:'Read the active YourStudios 3D scene',inputSchema:{type:'object',properties:{}}},
{name:'add_shape',description:'Add a cube, sphere, cylinder, plane, cone, or torus',inputSchema:{type:'object',properties:{kind:{type:'string',enum:['cube','sphere','cylinder','plane','cone','torus']},position:vec,color:{type:'string'}},required:['kind']}},
{name:'add_mesh',description:'Alias for add_custom_mesh: create custom editable mesh geometry from vertices and polygon faces.',inputSchema:{type:'object',properties:{name:{type:'string'},vertices:{type:'array',items:{type:'array',items:{type:'number'},minItems:3,maxItems:3},minItems:3,maxItems:5000},faces:{type:'array',items:{type:'array',items:{type:'integer'},minItems:3,maxItems:16},minItems:1,maxItems:10000},position:vec,color:{type:'string'}},required:['vertices','faces']}},
{name:'add_sweep',description:'Alias for add_bezier_curve: create a tube mesh along a curved path using control points and radius.',inputSchema:{type:'object',properties:{name:{type:'string'},points:{type:'array',items:vec,minItems:2,maxItems:32},radius:{type:'number',minimum:0.01,maximum:2},segments:{type:'integer',minimum:8,maximum:128},radialSegments:{type:'integer',minimum:3,maximum:16},color:{type:'string'}},required:['points']}},
{name:'add_extrude',description:'Alias for extrude_polygon: extrude a 2D polygon outline along Y to create a solid mesh.',inputSchema:{type:'object',properties:{name:{type:'string'},polygon:{type:'array',items:{type:'array',items:{type:'number'},minItems:2,maxItems:2},minItems:3,maxItems:128},height:{type:'number',minimum:0.001},position:vec,color:{type:'string'}},required:['polygon','height']}},
{name:'add_custom_mesh',description:'Create editable mesh geometry from vertices and polygon faces. Vertex coordinates are local; faces use zero-based indices.',inputSchema:{type:'object',properties:{name:{type:'string'},vertices:{type:'array',items:{type:'array',items:{type:'number'},minItems:3,maxItems:3},minItems:3,maxItems:5000},faces:{type:'array',items:{type:'array',items:{type:'integer'},minItems:3,maxItems:16},minItems:1,maxItems:10000},position:vec,color:{type:'string'}},required:['vertices','faces']}},
{name:'add_bezier_curve',description:'Create a smooth tube mesh along a Bezier path. Provide 2-32 control points in world coordinates and a tube radius.',inputSchema:{type:'object',properties:{name:{type:'string'},points:{type:'array',items:vec,minItems:2,maxItems:32},radius:{type:'number',minimum:0.01,maximum:2},segments:{type:'integer',minimum:8,maximum:128},radialSegments:{type:'integer',minimum:3,maximum:16},color:{type:'string'}},required:['points']}},
{name:'extrude_polygon',description:'Extrude a 2D polygon outline along Y to create a solid mesh.',inputSchema:{type:'object',properties:{name:{type:'string'},polygon:{type:'array',items:{type:'array',items:{type:'number'},minItems:2,maxItems:2},minItems:3,maxItems:128},height:{type:'number',minimum:0.001},position:vec,color:{type:'string'}},required:['polygon','height']}},
{name:'join_meshes',description:'Join mesh objects into one editable mesh. Existing mesh IDs are removed after successful join.',inputSchema:{type:'object',properties:{ids:{type:'array',items:{type:'string'},minItems:2,maxItems:100},name:{type:'string'}},required:['ids']}},
{name:'bridge_edge_loops',description:'Connect two ordered edge loops with quad faces. Each loop must contain the same number of vertex indices.',inputSchema:{type:'object',properties:{id:{type:'string'},loopA:{type:'array',items:{type:'integer'},minItems:3},loopB:{type:'array',items:{type:'integer'},minItems:3}},required:['id','loopA','loopB']}},
{name:'create_project',description:'Create a new project and switch to it',inputSchema:{type:'object',properties:{name:{type:'string'}},required:['name']}},
{name:'duplicate_shape',description:'Copy a shape count times, each shifted by offset',inputSchema:{type:'object',properties:{id:{type:'string'},count:{type:'integer',minimum:1,maximum:50},offset:vec},required:['id']}},
{name:'clear_scene',description:'Delete every shape in the active project. Requires confirm=true',inputSchema:{type:'object',properties:{confirm:{type:'boolean'}},required:['confirm']}},
{name:'update_shape',description:'Update a shape by ID',inputSchema:{type:'object',properties:{id:{type:'string'},name:{type:'string'},position:vec,rotation:vec,scale:vec,color:{type:'string'}},required:['id']}},
{name:'delete_shape',description:'Delete a shape by ID',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']}}];
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const validVec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const valid=i=>i&&typeof i.id==='string'&&typeof i.name==='string'&&kinds.includes(i.kind)&&validVec(i.position)&&validVec(i.rotation)&&validVec(i.scale)&&/^#[0-9a-f]{6}$/i.test(i.color)&&(i.kind!=='mesh'||(Array.isArray(i.vertices)&&i.vertices.length>=3&&i.vertices.length<=5000&&i.vertices.every(validVec)&&Array.isArray(i.faces)&&i.faces.length<=10000&&i.faces.every(f=>Array.isArray(f)&&f.length>=3&&f.length<=16&&f.every(n=>Number.isInteger(n)&&n>=0&&n<i.vertices.length))));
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
 if(body.action==='rename')return finish(await registry.fetch('https://internal/_registry/rename',{method:'POST',headers:{Authorization:'Bearer '+bearer},body:JSON.stringify({id:body.id,name:body.name})}));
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
await db(digest,'register',{name:'YourStudios'});
const stub=env.SCENES.get(env.SCENES.idFromName(record.id));
const headers=new Headers(req.headers);headers.set('X-YS-Device',digest);
return finish(await stub.fetch(new Request(req,{headers})));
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
 if(path==='/_registry/toggle'||path==='/_registry/rotate'||path==='/_registry/rename'){const r=all[b.id],token=(req.headers.get('Authorization')||'').replace(/^Bearer /,''),owner=await hash(token);if(!r||r.ownerDigest!==owner)return json({error:'Not found'},404);if(path.endsWith('toggle'))r.enabled=!!b.enabled;else if(path.endsWith('rename')){if(typeof b.name!=='string'||!b.name.trim()||b.name.trim().length>60)return json({error:'Invalid name'},400);r.name=b.name.trim()}else {await db(r.digest,'register',{name:r.name});await db(r.digest,'rotate',{key:b.digest});r.digest=b.digest}await this.storage.put('connectors',all);return json({ok:true})}
 return json({error:'Not found'},404);
 }
 const device=req.headers.get('X-YS-Device');if(!device)return json({error:'Unauthorized'},401);
if(path==='/bridge'&&u.searchParams.get('capture')){
 const projectId=u.searchParams.get('projectId')||'default', key='capture:'+projectId;
 if(req.method==='GET'){const pending=await this.storage.get(key);return json({id:pending&&Date.now()-pending.time<15000?pending.id:null})}
 if(req.method==='POST'){
  let b;try{b=await req.json()}catch{return json({error:'Invalid capture'},400)}
  const pending=await this.storage.get(key);
  if(!pending||pending.id!==b.id||Date.now()-pending.time>=15000)return json({error:'Capture expired'},409);
  if(typeof b.image!=='string'||b.image.length>3000000||!b.image.startsWith('data:image/jpeg;base64,')||!/^[A-Za-z0-9+/=]+$/.test(b.image.slice(23)))return json({error:'Invalid image'},400);
  await this.storage.put(key,{...pending,image:b.image});return json({ok:true});
 }
 return json({error:'Method not allowed'},405);
}
if(path==='/bridge'&&u.searchParams.get('restore')==='1'&&req.method==='GET'){
 const rows=await db(device,'list');
 return json({projects:rows.map(p=>({id:p.external_id,name:p.name})).filter(p=>typeof p.id==='string'&&typeof p.name==='string')});
}
const catalog=await this.storage.get('catalog')||[];let pending=await this.storage.get('pending')||[];
if(path==='/bridge'&&u.searchParams.get('catalog')){
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 let b;try{b=await req.json()}catch{return json({error:'Invalid JSON'},400)}
 const list=(Array.isArray(b.projects)?b.projects:[]).filter(p=>p&&typeof p.id==='string'&&typeof p.name==='string').slice(0,200).map(p=>({id:p.id,name:p.name.slice(0,80)}));
 if(JSON.stringify(list)!==JSON.stringify(catalog))await this.storage.put('catalog',list);
 const rest=pending.filter(p=>!list.some(x=>x.id===p.id));
 if(rest.length!==pending.length)await this.storage.put('pending',rest);
 if(typeof b.active==='string')await this.storage.put('activeProject',b.active);
 return json({active:await this.storage.get('activeProject')||null,seq:await this.storage.get('seq')||0,pending:rest});
}
const known=[...catalog,...pending.filter(p=>!catalog.some(x=>x.id===p.id))];
const activate=async id=>{await this.storage.put('activeProject',id);await this.storage.put('seq',(await this.storage.get('seq')||0)+1)};
const legacy=await this.storage.get('scene')||{items:[],selected:null,revision:0};
const projectId=path==='/bridge'?(u.searchParams.get('projectId')||'default'):(await this.storage.get('activeProject')||'default');
let saved=await db(device,'get',{id:projectId});
if(!saved.exists&&projectId==='default'&&legacy.items.length){
 const migrated=await db(device,'put',{id:projectId,name:'YourStudios',revision:0,scene:{items:legacy.items,selected:legacy.selected}});
 saved=await db(device,'get',{id:projectId});
}
let s=saved.exists?{items:saved.items||[],selected:saved.selected??null,revision:saved.revision}:{items:[],selected:null,revision:0};
const projectName=known.find(p=>p.id===projectId)?.name||saved.name||'YourStudios';
const persist=async()=>{const r=await db(device,'put',{id:projectId,name:projectName,revision:s.revision-1,scene:{items:s.items,selected:s.selected}});if(r.conflict)throw Error('Scene conflict');};
 if(path==='/bridge'&&req.method==='GET')return json({...s,exists:!!saved.exists});
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 let m;try{const body=await req.text();if(body.length>1000000)return json({error:'Too large'},413);m=JSON.parse(body)}catch{return json({error:'Invalid JSON'},400)}
 if(path==='/bridge'){
  if(!Array.isArray(m.items)||m.items.length>500||!m.items.every(valid))return json({error:'Invalid scene'},400);
  if(m.revision!==s.revision)return json(s,409);
  s={items:m.items,selected:m.selected??null,revision:s.revision+1};try{await persist()}catch(e){return json({error:e.message},e.message==='Scene conflict'?409:502)}return json(s);
 }
 const reply=result=>json({jsonrpc:'2.0',id:m.id,result});
 if(m.id===undefined)return new Response(null,{status:202});
 if(m.method==='initialize')return reply({protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'YourStudios',version:'1.1.0'}});
 if(m.method==='ping')return reply({});
 if(m.method==='tools/list')return reply({tools});
 if(m.method!=='tools/call')return json({jsonrpc:'2.0',id:m.id,error:{code:-32601,message:'Method not found'}});
 try{
  const requested=m.params?.name,a=m.params?.arguments||{};const name=({add_mesh:'add_custom_mesh',add_sweep:'add_bezier_curve',add_extrude:'extrude_polygon'})[requested]||requested;
  const text=v=>reply({content:[{type:'text',text:JSON.stringify(v)}]});
  if(name==='list_projects'){const list=known.length?known:(await db(device,'list')).map(p=>({id:p.external_id,name:p.name}));return text({active:projectId,projects:list});}
  if(name==='get_project')return text({id:projectId,name:projectName,exists:!!saved.exists||known.some(p=>p.id===projectId)});
  if(name==='select_project'){if(typeof a.id!=='string'||!a.id)throw Error('Project ID required');if(!known.some(p=>p.id===a.id)&&!(await db(device,'get',{id:a.id})).exists)throw Error('Project not found');await activate(a.id);return text({active:a.id});}
  if(name==='create_project'){const n=String(a.name||'').trim().slice(0,80);if(!n)throw Error('Name required');const p={id:crypto.randomUUID(),name:n};await this.storage.put('pending',[...pending,p].slice(-20));await activate(p.id);return text(p);}
  if(name==='capture_viewport'){
   const key='capture:'+projectId,id=crypto.randomUUID();
   await this.storage.put(key,{id,time:Date.now()});
   for(let n=0;n<20;n++){
    await new Promise(resolve=>setTimeout(resolve,500));
    const result=await this.storage.get(key);
    if(result?.id===id&&result.image){
     await this.storage.delete(key);
     return reply({content:[{type:'image',mimeType:'image/jpeg',data:result.image.split(',')[1]}]});
    }
   }
   return reply({isError:true,content:[{type:'text',text:'Viewport unavailable. Open this project in the connected YourStudios app and try again.'}]});
  }
  if(name==='get_scene')return reply({content:[{type:'text',text:JSON.stringify(s)}]});
  const makeMesh=(name,vertices,faces,position=[0,0,0],color='#8fa6b8')=>({id:crypto.randomUUID(),name,kind:'mesh',position,rotation:[0,0,0],scale:[1,1,1],color,vertices,faces});
  if(name==='add_custom_mesh'){
   if(!Array.isArray(a.vertices)||!Array.isArray(a.faces))throw Error('vertices and faces are required');
   const i=makeMesh(a.name||'Custom Mesh',a.vertices,a.faces,a.position||[0,0,0],a.color||'#8fa6b8');if(!valid(i))throw Error('Invalid mesh geometry');s.items.push(i);s.selected=i.id;
  }
  else if(name==='add_bezier_curve'){
   const pts=a.points;if(!Array.isArray(pts)||pts.length<2||pts.length>32||!pts.every(validVec))throw Error('Provide 2-32 valid control points');
   const seg=Math.max(8,Math.min(128,a.segments||48)),radial=Math.max(3,Math.min(16,a.radialSegments||8)),radius=Math.max(.01,Math.min(2,a.radius||.08));
   const bez=(t)=>{let q=pts.map(p=>p.slice());for(let n=q.length-1;n>0;n--)for(let j=0;j<n;j++)q[j]=q[j].map((v,k)=>v*(1-t)+q[j+1][k]*t);return q[0]};
   const vertices=[],faces=[];
   for(let i=0;i<=seg;i++){const t=i/seg,p=bez(t),tan=bez(Math.min(1,t+.001)).map((v,k)=>v-bez(Math.max(0,t-.001))[k]),len=Math.hypot(...tan)||1;const d=tan.map(v=>v/len);let ref=Math.abs(d[1])<.9?[0,1,0]:[1,0,0];let cross=[d[1]*ref[2]-d[2]*ref[1],d[2]*ref[0]-d[0]*ref[2],d[0]*ref[1]-d[1]*ref[0]],cl=Math.hypot(...cross)||1;cross=cross.map(v=>v/cl);const up=[d[1]*cross[2]-d[2]*cross[1],d[2]*cross[0]-d[0]*cross[2],d[0]*cross[1]-d[1]*cross[0]];
    for(let j=0;j<radial;j++){const th=j/radial*Math.PI*2;vertices.push(p.map((v,k)=>v+radius*(cross[k]*Math.cos(th)+up[k]*Math.sin(th))))}}
   for(let i=0;i<seg;i++)for(let j=0;j<radial;j++){const x=i*radial+j,y=i*radial+(j+1)%radial,z=(i+1)*radial+(j+1)%radial,q=(i+1)*radial+j;faces.push([x,y,z,q])}
   const m=makeMesh(a.name||'Bezier Curve',vertices,faces,[0,0,0],a.color||'#8fa6b8');if(!valid(m))throw Error('Generated curve is invalid');s.items.push(m);s.selected=m.id;
  }
  else if(name==='extrude_polygon'){
   const p=a.polygon,h=Number(a.height);if(!Array.isArray(p)||p.length<3||p.length>128||!p.every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))||!Number.isFinite(h)||h<=0)throw Error('Invalid polygon or height');
   const n=p.length,vertices=[...p.map(v=>[v[0],-h/2,v[1]]),...p.map(v=>[v[0],h/2,v[1]])],faces=[];
   faces.push(Array.from({length:n},(_,i)=>n-1-i));faces.push(Array.from({length:n},(_,i)=>n+i));
   for(let i=0;i<n;i++){const j=(i+1)%n;faces.push([i,j,n+j,n+i])}
   const m=makeMesh(a.name||'Extruded Mesh',vertices,faces,a.position||[0,0,0],a.color||'#8fa6b8');if(!valid(m))throw Error('Generated extrusion is invalid');s.items.push(m);s.selected=m.id;
  }
  else if(name==='join_meshes'){
   if(!Array.isArray(a.ids)||a.ids.length<2)throw Error('Select at least two meshes');const selected=a.ids.map(id=>s.items.find(x=>x.id===id));if(selected.some(x=>!x)||selected.some(x=>x.kind!=='mesh'))throw Error('All selected objects must be meshes');
   const turn=(v,i,j,t)=>{const c=Math.cos(t),n=Math.sin(t),p=v[i],q=v[j];v[i]=p*c-q*n;v[j]=p*n+q*c};
   const place=(src,x)=>{const v=src.map((n,k)=>n*x.scale[k]);turn(v,0,1,x.rotation[2]);turn(v,2,0,x.rotation[1]);turn(v,1,2,x.rotation[0]);return v.map((n,k)=>n+x.position[k])};
   const vertices=[],faces=[];for(const x of selected){const off=vertices.length;for(let j=0;j<x.vertices.length;j++)vertices.push(place(x.vertices[j],x));for(const f of x.faces)faces.push(f.map(n=>n+off))}
   const m=makeMesh(a.name||'Joined Mesh',vertices,faces);if(!valid(m))throw Error('Joined mesh exceeds geometry limits');s.items=s.items.filter(x=>!a.ids.includes(x.id));s.items.push(m);s.selected=m.id;
  }
  else if(name==='bridge_edge_loops'){
   const m=s.items.find(x=>x.id===a.id);if(!m||m.kind!=='mesh')throw Error('Mesh not found');const A=a.loopA,B=a.loopB;if(!Array.isArray(A)||!Array.isArray(B)||A.length<3||A.length!==B.length||A.some(i=>!Number.isInteger(i)||i<0||i>=m.vertices.length)||B.some(i=>!Number.isInteger(i)||i<0||i>=m.vertices.length))throw Error('Edge loops must have matching valid vertex indices');
   for(let j=0;j<A.length;j++){const k=(j+1)%A.length;m.faces.push([A[j],A[k],B[k],B[j]])}if(!valid(m))throw Error('Bridge produced invalid geometry');
  }
  else if(name==='add_shape'){if(!kinds.includes(a.kind)||(a.position&&!validVec(a.position))||s.items.length>=500)throw Error('Invalid shape');const i={id:crypto.randomUUID(),name:a.kind+' '+(s.items.length+1),kind:a.kind,position:a.position||[0,0,0],rotation:[0,0,0],scale:[1,1,1],color:a.color||'#8fa6b8'};if(!valid(i))throw Error('Invalid shape');s.items.push(i);s.selected=i.id}
  else if(name==='duplicate_shape'){const i=s.items.find(x=>x.id===a.id);if(!i)throw Error('Shape not found');const count=a.count??1,o=a.offset||[1,0,0];if(!Number.isInteger(count)||count<1||count>50||!validVec(o)||s.items.length+count>500)throw Error('Invalid count or offset');for(let n=1;n<=count;n++){const c={...structuredClone(i),id:crypto.randomUUID(),name:i.name+' '+n,position:i.position.map((v,k)=>v+o[k]*n)};s.items.push(c);s.selected=c.id}}
  else if(name==='clear_scene'){if(a.confirm!==true)throw Error('confirm=true required');s.items=[];s.selected=null}
  else if(name==='update_shape'){const i=s.items.find(i=>i.id===a.id);if(!i)throw Error('Shape not found');const n={...i};for(const k of ['name','position','rotation','scale','color'])if(a[k]!==undefined)n[k]=a[k];if(!valid(n))throw Error('Invalid shape');Object.assign(i,n)}
  else if(name==='delete_shape'){if(!s.items.some(i=>i.id===a.id))throw Error('Shape not found');s.items=s.items.filter(i=>i.id!==a.id);if(s.selected===a.id)s.selected=null}
  else throw Error('Unknown tool');
  s.revision++;await persist();return reply({content:[{type:'text',text:JSON.stringify(s)}]});
 }catch(e){return reply({isError:true,content:[{type:'text',text:e.message}]})}
}
}
