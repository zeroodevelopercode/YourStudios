import http from 'node:http';
import { timingSafeEqual, randomUUID } from 'node:crypto';
const devices=JSON.parse(process.env.YOURSTUDIOS_DEVICES || '{}');
const states=new Map();
const kinds=['cube','sphere','cylinder','plane'];
const vec={type:'array',items:{type:'number'},minItems:3,maxItems:3};
const tools=[
 {name:'get_scene',description:'Read the connected device scene',inputSchema:{type:'object',properties:{}}},
 {name:'add_shape',description:'Add a primitive to the connected device scene',inputSchema:{type:'object',properties:{kind:{type:'string',enum:kinds},position:vec},required:['kind']}},
 {name:'update_shape',description:'Update an existing shape by ID',inputSchema:{type:'object',properties:{id:{type:'string'},position:vec,rotation:vec,scale:vec,color:{type:'string'}},required:['id']}},
 {name:'delete_shape',description:'Delete an existing shape by ID',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']}}
];
function auth(req){const token=(req.headers.authorization||'').replace(/^Bearer /,'');if(!token)return null;for(const [device,key] of Object.entries(devices)){if(typeof key!=='string'||key.length<32)continue;const a=Buffer.from(token),b=Buffer.from(key);if(a.length===b.length&&timingSafeEqual(a,b))return device}return null}
function state(id){if(!states.has(id))states.set(id,{items:[],selected:null,revision:0});return states.get(id)}
function validVec(v){return Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)}
function validateItem(i){return i&&typeof i.id==='string'&&typeof i.name==='string'&&kinds.includes(i.kind)&&validVec(i.position)&&validVec(i.rotation)&&validVec(i.scale)&&/^#[0-9a-f]{6}$/i.test(i.color)}
function call(name,a,s){
 if(name==='get_scene')return s;
 if(name==='add_shape'){if(!kinds.includes(a.kind)||a.position&&!validVec(a.position))throw Error('Invalid shape');const i={id:randomUUID(),name:a.kind+' '+(s.items.length+1),kind:a.kind,position:a.position||[0,0,0],rotation:[0,0,0],scale:[1,1,1],color:'#8fa6b8'};s.items.push(i);s.selected=i.id}
 else if(name==='update_shape'){const i=s.items.find(i=>i.id===a.id);if(!i)throw Error('Shape not found');const n={...i};for(const k of ['position','rotation','scale','color'])if(a[k]!==undefined)n[k]=a[k];if(!validateItem(n))throw Error('Invalid shape');Object.assign(i,n)}
 else if(name==='delete_shape'){if(!s.items.some(i=>i.id===a.id))throw Error('Shape not found');s.items=s.items.filter(i=>i.id!==a.id);if(s.selected===a.id)s.selected=null}
 else throw Error('Unknown tool');
 s.revision++;return s;
}
const server=http.createServer(async(req,res)=>{
 const origin=req.headers.origin;const allowed=(process.env.YOURSTUDIOS_ORIGINS||'').split(',').filter(Boolean);
 if(origin){if(!allowed.includes(origin)){res.writeHead(403);return res.end()}res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, MCP-Protocol-Version, Mcp-Session-Id');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS')}
 if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
 const id=auth(req);if(!id){res.writeHead(401);return res.end('Unauthorized')}
 const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
 const path=new URL(req.url,'http://localhost').pathname;const s=state(id);
 if(path==='/bridge'&&req.method==='GET')return send(200,s);
 if(req.method!=='POST'||!['/mcp','/bridge'].includes(path))return send(405,{error:'Method not allowed'});
 try{let body='';for await(const chunk of req){body+=chunk;if(body.length>1000000)throw Error('Request too large')}const m=JSON.parse(body);
 if(path==='/bridge'){if(!Array.isArray(m.items)||m.items.length>500||!m.items.every(validateItem))throw Error('Invalid scene');if(m.revision!==s.revision)return send(409,s);s.items=m.items;s.selected=m.selected??null;s.revision++;return send(200,s)}
 const reply=result=>send(200,{jsonrpc:'2.0',id:m.id,result});
 if(m.id===undefined){res.writeHead(202);return res.end()}
 if(m.method==='initialize')return reply({protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'YourStudios',version:'1.0.0'}});
 if(m.method==='ping')return reply({});
 if(m.method==='tools/list')return reply({tools});
 if(m.method==='tools/call'){try{const result=call(m.params?.name,m.params?.arguments||{},s);return reply({content:[{type:'text',text:JSON.stringify(result)}]})}catch(e){return reply({isError:true,content:[{type:'text',text:e.message}]})}}
 return send(200,{jsonrpc:'2.0',id:m.id,error:{code:-32601,message:'Method not found'}});
 }catch(e){return send(400,{error:e.message})}
});
server.listen(Number(process.env.PORT||3030),'0.0.0.0',()=>console.log('YourStudios MCP listening'));
