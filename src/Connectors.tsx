import {useEffect,useState} from 'react';
import {Copy,Plus,RefreshCw,Power,PowerOff,PlugZap,Check,ExternalLink} from 'lucide-react';
const API='https://yourstudios.dhikaalfharizza22.workers.dev';
const SESSION='ys-connector-session-v1',URL_KEY='ys-connector-url-v1';
type Connector={id:string;name:string;createdAt:string;enabled:boolean};
export default function Connectors(){
 const [session,setSession]=useState(()=>localStorage.getItem(SESSION)||'');
 const [items,setItems]=useState<Connector[]>([]);
 const [url,setUrl]=useState(()=>localStorage.getItem(URL_KEY)||'');
 const [message,setMessage]=useState('Menyiapkan koneksi aman...');
 const [busy,setBusy]=useState(false);
 async function request(body?:unknown,token=session){
  const r=await fetch(API+'/connectors',{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  const data=await r.json();if(!r.ok)throw Error(data.error||'Koneksi gagal');return data;
 }
 async function create(){
  setBusy(true);setMessage('Membuat URL MCP...');
  try{const d=await request({action:'create',name:'YourStudios'} ,'');localStorage.setItem(SESSION,d.manageToken);localStorage.setItem(URL_KEY,d.url);setSession(d.manageToken);setUrl(d.url);setItems(v=>[...v,{id:d.id,name:d.name,createdAt:d.createdAt,enabled:true}]);setMessage('Koneksi siap. Copy URL dan tambahkan ke GPT.')}
  catch(e){setMessage(String(e));}finally{setBusy(false)}
 }
 async function load(token:string){
  setBusy(true);try{const d=await request(undefined,token);setItems(d);setMessage(d.length?'Connector siap digunakan.':'Belum ada koneksi.');}
  catch(e){setMessage('Sesi koneksi tidak valid. Buat URL baru.');localStorage.removeItem(SESSION);localStorage.removeItem(URL_KEY);setSession('');setUrl('');}
  finally{setBusy(false)}
 }
 useEffect(()=>{const token=localStorage.getItem(SESSION);if(token)void load(token);else void create()},[]);
 async function action(id:string,action:'revoke'|'enable'|'rotate'){
  setBusy(true);try{const d=await request({action,id});if(action==='rotate'){setUrl(d.url);localStorage.setItem(URL_KEY,d.url);setMessage('URL baru dibuat. URL lama sudah tidak berlaku.')}else{setItems(v=>v.map(x=>x.id===id?{...x,enabled:action==='enable'}:x));setMessage(action==='enable'?'Connector aktif.':'Connector dimatikan.')}}catch(e){setMessage(String(e))}finally{setBusy(false)}
 }
 async function copy(){try{await navigator.clipboard.writeText(url);setMessage('URL MCP berhasil disalin.')}catch{setMessage('Clipboard tidak tersedia. Tekan lama URL untuk menyalin.')}}
 return <div className="connectors-panel">
 <div className="connector-intro"><PlugZap size={22}/><div><b>Connect Your AI</b><p>Hubungkan GPT atau AI client langsung ke scene 3D YourStudios.</p></div></div>
 {url?<div className="connector-url"><b><Check size={16}/> YourStudios MCP URL</b><textarea readOnly value={url} onFocus={e=>e.currentTarget.select()}/><button className="primary" onClick={()=>void copy()}><Copy size={16}/> Copy URL</button></div>:<p className="connector-empty">URL MCP sedang dibuat otomatis...</p>}
 <div className="connector-steps"><b>Cara menghubungkan</b><ol><li>Copy URL di atas.</li><li>Buka GPT → Settings / Create Plugin → MCP Server.</li><li>Paste URL sebagai server endpoint, lalu simpan.</li><li>Buka project YourStudios. AI siap mengerjakan scene.</li></ol></div>
 <div className="connector-list-head"><b>Connection</b><button onClick={()=>session?void load(session):void create()} disabled={busy}><RefreshCw size={16}/> Refresh</button></div>
 {items.map(c=><div className="connector-item" key={c.id}><div><b>{c.name}</b><small>{c.enabled?'Live':'Disabled'} · ID {c.id.slice(0,8)}</small></div><div className="connector-actions">{c.enabled?<button onClick={()=>void action(c.id,'revoke')} disabled={busy} title="Matikan"><PowerOff size={17}/></button>:<button onClick={()=>void action(c.id,'enable')} disabled={busy} title="Aktifkan"><Power size={17}/></button>}<button onClick={()=>void action(c.id,'rotate')} disabled={busy} title="Buat URL baru"><RefreshCw size={17}/></button></div></div>)}
 <p className="connector-message">{message}</p>
 <button className="connector-new" onClick={()=>void create()} disabled={busy}><Plus size={16}/> Generate new URL</button>
 <p className="connector-warning">URL ini adalah kunci akses privat scene. Jangan bagikan ke orang lain. Generate new URL akan mencabut URL sebelumnya.</p>
 </div>
}
