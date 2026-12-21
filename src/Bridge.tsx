import {useEffect,useRef,useState} from 'react';
import type {Item} from './scene';
type Project={items:Item[];selected:string|null};
type Connection={endpoint:string;headers:Record<string,string>};
export default function Bridge({project,onRemote,visible,projectId}:{project:Project;onRemote:(p:Project)=>void;visible:boolean;projectId:string}){
 const [url,setUrl]=useState(()=>localStorage.getItem('ys-connector-url-v1')||'');const [token,setToken]=useState('');const [connection,setConnection]=useState<Connection|null>(null);const [status,setStatus]=useState('');
 const latest=useRef(project);latest.current=project;const remote=useRef(onRemote);remote.current=onRemote;
 useEffect(()=>{if(connection||!url)return;try{const u=new URL(url);if(u.hostname==='yourstudios.dhikaalfharizza22.workers.dev'){u.hostname='yourstudios.zelldacoder.my.id';localStorage.setItem('ys-connector-url-v1',u.toString());setUrl(u.toString())}const key=u.searchParams.get('key');if(!key)return;const endpoint=new URL('/bridge',u.origin);endpoint.searchParams.set('key',key);endpoint.searchParams.set('projectId',projectId);setConnection({endpoint:endpoint.toString(),headers:{'Content-Type':'application/json'}});setStatus('Connecting to YourStudios MCP...')}catch{setStatus('Connector URL tidak valid')}},[]);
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
 return <div role="status" style={{position:'fixed',bottom:8,right:8,zIndex:20,background:'#20242b',color:'#eee',padding:'6px 10px',borderRadius:5,fontSize:12}}>{status||'MCP belum terhubung'}</div>;
}
