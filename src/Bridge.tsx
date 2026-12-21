import {useEffect,useRef,useState} from 'react';
import type {Item} from './scene';
type Project={items:Item[];selected:string|null};
export default function Bridge({project,onRemote,visible}:{project:Project;onRemote:(p:Project)=>void;visible:boolean}){
 const [url,setUrl]=useState('');const [token,setToken]=useState('');const [connection,setConnection]=useState<{url:string;token:string}|null>(null);const [status,setStatus]=useState('');
 const latest=useRef(project);latest.current=project;const remote=useRef(onRemote);remote.current=onRemote;
 useEffect(()=>{if(!connection)return;let stopped=false,busy=false,revision=0,last='',ready=false;
 const headers={'Content-Type':'application/json',Authorization:'Bearer '+connection.token};
 const endpoint=connection.url.replace(/\/+$/,'')+'/bridge';
 async function tick(){if(busy||stopped)return;busy=true;try{
 const response=await fetch(endpoint,{headers});if(!response.ok)throw Error('HTTP '+response.status);const s=await response.json();
 if(stopped)return;
 if(!ready){revision=s.revision;last=JSON.stringify(latest.current);const w=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({...latest.current,revision})});if(!w.ok)throw Error('Konflik scene, sambungkan ulang');const n=await w.json();revision=n.revision;ready=true;setStatus('Connected');return}
 const local=JSON.stringify(latest.current);
 if(local!==last){if(s.revision!==revision){setStatus('Konflik perubahan. Putuskan lalu sambungkan ulang.');setConnection(null);return}const w=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({...latest.current,revision})});if(!w.ok)throw Error('Konflik scene');const n=await w.json();revision=n.revision;last=local}
 else if(s.revision!==revision){const p={items:s.items,selected:s.selected};last=JSON.stringify(p);revision=s.revision;remote.current(p)}
 setStatus('Connected');
 }catch(e){if(!stopped)setStatus(String(e))}finally{busy=false}}
 void tick();const timer=setInterval(tick,1000);return()=>{stopped=true;clearInterval(timer)};
 },[connection]);
 if(!visible)return null;
 return <div className="props"><b>MCP Bridge</b><label>Server URL<input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://device.example.com"/></label><label>Device token<input type="password" value={token} onChange={e=>setToken(e.target.value)} autoComplete="off"/></label><button onClick={()=>{if(connection){setConnection(null);setStatus('Disconnected');return}try{const u=new URL(url);if(u.protocol!=='https:'&&u.hostname!=='localhost')throw Error('Gunakan HTTPS');if(token.length<32)throw Error('Token minimal 32 karakter');setStatus('Connecting');setConnection({url,token})}catch(e){setStatus(String(e))}}}>{connection?'Disconnect':'Connect'}</button><p>{status}</p></div>
}
