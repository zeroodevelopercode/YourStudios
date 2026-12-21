const kinds=['cube','sphere','cylinder','plane'];
const vec={type:'array',items:{type:'number'},minItems:3,maxItems:3};
const tools=[
{name:'get_scene',description:'Read scene',inputSchema:{type:'object',properties:{}}},
{name:'add_shape',description:'Add a primitive',inputSchema:{type:'object',properties:{kind:{type:'string',enum:kinds},position:vec},required:['kind']}},
{name:'update_shape',description:'Update shape by ID',inputSchema:{type:'object',properties:{id:{type:'string'},position:vec,rotation:vec,scale:vec,color:{type:'string'}},required:['id']}},
{name:'delete_shape',description:'Delete shape by ID',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']}}];
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const validVec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const valid=i=>i&&typeof i.id==='string'&&typeof i.name==='string'&&kinds.includes(i.kind)&&validVec(i.position)&&validVec(i.rotation)&&validVec(i.scale)&&/^#[0-9a-f]{6}$/i.test(i.color);
async function equal(a,b){const enc=new TextEncoder();const [x,y]=await Promise.all([a,b].map(v=>crypto.subtle.digest('SHA-256',enc.encode(v))));return crypto.subtle.timingSafeEqual(x,y)}
export default {async fetch(req,env){
const origin=req.headers.get('Origin');const allowed=(env.ALLOWED_ORIGINS||'https://zeroodevelopercode.github.io').split(',');
if(origin&&!allowed.includes(origin))return json({error:'Origin denied'},403);
const cors=origin?{'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Headers':'Authorization, Content-Type, MCP-Protocol-Version, Mcp-Session-Id','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}:{};
const finish=r=>{const h=new Headers(r.headers);for(const [k,v] of Object.entries(cors))h.set(k,v);return new Response(r.body,{status:r.status,headers:h})};
if(req.method==='OPTIONS')return finish(new Response(null,{status:204}));
let devices;try{devices=JSON.parse(env.DEVICE_TOKENS||'{}')}catch{return finish(json({error:'Server configuration error'},500))}
const auth=req.headers.get('Authorization')||'';const token=auth.startsWith('Bearer ')?auth.slice(7):'';
let device=null;for(const [id,key] of Object.entries(devices)){if(typeof key==='string'&&key.length>=32&&token&&await equal(token,key)){device=id;break}}
if(!device)return finish(json({error:'Unauthorized'},401));
const path=new URL(req.url).pathname;if(!['/mcp','/bridge'].includes(path))return finish(json({error:'Not found'},404));
const stub=env.SCENES.get(env.SCENES.idFromName(device));return finish(await stub.fetch(req));
}};
export class Scene {
constructor(ctx,env){this.ctx=ctx;this.storage=ctx.storage}
async fetch(req){
let s=await this.storage.get('scene')||{items:[],selected:null,revision:0};
const path=new URL(req.url).pathname;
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
if(m.method==='initialize')return reply({protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'YourStudios',version:'1.0.0'}});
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
