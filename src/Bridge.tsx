import {useEffect,useRef,useState} from 'react';
import type {Item} from './scene';
type Project={items:Item[];selected:string|null};
type Connection={endpoint:string;headers:Record<string,string>};
export default function Bridge({project,onRemote,visible,projectId}:{project:Project;onRemote:(p:Project)=>void;visible:boolean;projectId:string}){
 const [url,setUrl]=useState(()=>localStorage.getItem('ys-connector-url-v1')||'');const [token,setToken]=useState('');const [connection,setConnection]=useState<Connection|null>(null);const [status,setStatus]=useState('');
 const latest=useRef(project);latest.current=project;const remote=useRef(onRemote);remote.current=onRemote;
 useEffect(()=>{if(connection||!url)return;try{const u=new URL(url);const key=u.searchParams.get('key');if(!key)return;const endpoint=new URL('/bridge',u.origin);endpoint.searchParams.set('key',key);endpoint.searchParams.set('projectId',projectId);setConnection({endpoint:endpoint.toString(),headers:{'Content-Type':'application/json'}});setStatus('Connecting to YourStudios MCP...')}catch{setStatus('Connector URL tidak valid')}},[]);
 useEffect(()=>{if(!connection)return;let stopped=false,busy=false,revision=0,last='',ready=false;
 const headers=connection.headers,endpoint=connection.endpoint;
 async function tick(){if(busy||stopped)return;busy=true;try{
 const response=await fetch(endpoint,{headers});if(!response.ok)throw Error('HTTP '+response.status);const s=await response.json();
 if(stopped)return;
 if(!ready){revision=s.revision;if(s.exists){const p={items:s.items,selected:s.selected};last=JSON.stringify(p);remote.current(p)}else{last=JSON.stringify(latest.current);const w=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({...latest.current,revision})});if(!w.ok)throw Error('Konflik scene, sambungkan ulang');const n=await w.json();revision=n.revision}ready=true;setStatus('Connected');return}
 const local=JSON.stringify(latest.current);
 if(local!==last){if(s.revision!==revision){setStatus('Konflik perubahan. Putuskan lalu sambungkan ulang.');setConnection(null);return}const w=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({...latest.current,revision})});if(!w.ok)throw Error('Konflik scene');const n=await w.json();revision=n.revision;last=local}
 else if(s.revision!==revision){const p={items:s.items,selected:s.selected};last=JSON.stringify(p);revision=s.revision;remote.current(p)}
 setStatus('Connected');
 }catch(e){if(!stopped)setStatus(String(e))}finally{busy=false}}
 void tick();const timer=setInterval(tick,1000);return()=>{stopped=true;clearInterval(timer)};
 },[connection]);
 if(!visible)return null;
 async function connect(){if(connection){setConnection(null);setStatus('Disconnected');return}try{
 const u=new URL(url);if(u.protocol!=='https:'&&u.hostname!=='localhost')throw Error('Gunakan HTTPS');
 if(u.pathname==='/mcp'&&u.searchParams.get('key')){const catalog=new URL('/bridge',u.origin);catalog.searchParams.set('key',u.searchParams.get('key')!);catalog.searchParams.set('catalog','1');const cr=await fetch(catalog);if(!cr.ok)throw Error('Catalog tidak tersedia');const data=await cr.json();if(!data.projects?.some((p:{id:string})=>p.id===projectId))throw Error('Project belum tersinkron');const sr=await fetch(catalog,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({projects:data.projects,active:projectId})});if(!sr.ok)throw Error('Gagal memilih project');localStorage.setItem('ys-connector-url-v1',url);const endpoint=new URL('/bridge',u.origin);endpoint.searchParams.set('key',u.searchParams.get('key')!);endpoint.searchParams.set('projectId',projectId);setConnection({endpoint:endpoint.toString(),headers:{'Content-Type':'application/json'}})}
 else if(token.length>=32){setConnection({endpoint:u.origin+'/bridge?projectId='+encodeURIComponent(projectId),headers:{'Content-Type':'application/json',Authorization:'Bearer '+token}})}
 else throw Error('Masukkan URL MCP yang berisi ?key= atau URL Worker dan device token lama');
 setStatus('Connecting');
 }catch(e){setStatus(e instanceof Error?e.message:String(e))}}
 return <div className="props"><b>MCP Bridge</b><label>Connector URL<input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://.../mcp?key=..."/></label><label>Legacy device token (opsional)<input type="password" value={token} onChange={e=>setToken(e.target.value)} autoComplete="off"/></label><button onClick={connect}>{connection?'Disconnect':'Connect'}</button><p>{status}</p></div>
}
