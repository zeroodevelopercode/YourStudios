import {useEffect,useState} from 'react';
import {Copy,Plus,RefreshCw,Power,PowerOff,Check,ExternalLink} from 'lucide-react';
const API='https://yourstudios.dhikaalfharizza22.workers.dev';
const SESSION='ys-connector-session-v1',URL_KEY='ys-connector-url-v1';
type Connector={id:string;name:string;createdAt:string;enabled:boolean};
const KEYS='ys-connector-keys-v1';
function keys():Record<string,string>{try{return JSON.parse(localStorage.getItem(KEYS)||'{}')}catch{return {}}}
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
  try{const d=await request({action:'create',name:'YourStudios'} ,'');localStorage.setItem(KEYS,JSON.stringify({...keys(),[d.id]:d.key}));localStorage.setItem(SESSION,d.manageToken);localStorage.setItem(URL_KEY,d.url);setSession(d.manageToken);setUrl(d.url);setItems(v=>[...v,{id:d.id,name:d.name,createdAt:d.createdAt,enabled:true}]);setMessage('Koneksi siap. Copy URL dan tambahkan ke GPT.')}
  catch(e){setMessage(String(e));}finally{setBusy(false)}
 }
 async function load(token:string){
  setBusy(true);try{const d=await request(undefined,token);setItems(d);setMessage(d.length?'Connector siap digunakan.':'Belum ada koneksi.');}
  catch(e){setMessage('Sesi koneksi tidak valid. Buat URL baru.');localStorage.removeItem(SESSION);localStorage.removeItem(URL_KEY);setSession('');setUrl('');}
  finally{setBusy(false)}
 }
 useEffect(()=>{const token=localStorage.getItem(SESSION);if(token)void load(token);else void create()},[]);
 async function action(id:string,action:'revoke'|'enable'|'rotate'){
  setBusy(true);try{const d=await request({action,id});if(action==='rotate'){localStorage.setItem(KEYS,JSON.stringify({...keys(),[id]:d.key}));setUrl(d.url);localStorage.setItem(URL_KEY,d.url);setMessage('URL baru dibuat. URL lama sudah tidak berlaku.')}else{setItems(v=>v.map(x=>x.id===id?{...x,enabled:action==='enable'}:x));setMessage(action==='enable'?'Connector aktif.':'Connector dimatikan.')}}catch(e){setMessage(String(e))}finally{setBusy(false)}
 }
 async function copy(){try{await navigator.clipboard.writeText(current&&keys()[current.id]?'https://yourstudios.dhikaalfharizza22.workers.dev/mcp?key='+encodeURIComponent(keys()[current.id]):url);setMessage('URL MCP berhasil disalin.')}catch{setMessage('Clipboard tidak tersedia. Tekan lama URL untuk menyalin.')}}

 const [selected,setSelected]=useState<string|null>(null);
 const current=items.find(c=>c.id===selected) || items[0];
 const [editing,setEditing]=useState(false);const [newName,setNewName]=useState('');
 async function rename(){if(!current||!newName.trim())return;setBusy(true);try{await request({action:'rename',id:current.id,name:newName.trim()});setItems(v=>v.map(c=>c.id===current.id?{...c,name:newName.trim()}:c));setEditing(false);setMessage('Nama connector diubah.')}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 return <div className="connector-layout">
 <section className="connector-details"><h2>Connection</h2>
 {current?<><p>{current.name} <button onClick={()=>{setNewName(current.name);setEditing(true)}}>Rename</button></p>{editing&&<form onSubmit={e=>{e.preventDefault();void rename()}}><input value={newName} maxLength={60} onChange={e=>setNewName(e.target.value)}/><button disabled={busy}>Save</button><button type='button' onClick={()=>setEditing(false)}>Cancel</button></form>}<label>Key</label><code>{keys()[current.id]||'Key tidak tersimpan di perangkat ini'}</code><label>MCP URL</label><textarea readOnly value={keys()[current.id]?'https://yourstudios.dhikaalfharizza22.workers.dev/mcp?key='+encodeURIComponent(keys()[current.id]):url} onFocus={e=>e.currentTarget.select()}/><button onClick={()=>void copy()}><Copy size={16}/> Copy URL</button></>:<p>{busy?'Loading…':'No connector selected'}</p>}
 <small>{message}</small></section>
 <section className="connector-list"><div className="section-head"><h2>Connectors</h2><button title="Refresh" onClick={()=>session?void load(session):void create()} disabled={busy}><RefreshCw size={16}/></button></div>
 {items.map(c=><div className="connector-item" key={c.id}><button className={current?.id===c.id?'active':''} onClick={()=>setSelected(c.id)}>{c.name} · {c.enabled?'Live':'Off'}</button><div className="connector-actions"><button title={c.enabled?'Disable':'Enable'} disabled={busy} onClick={()=>void action(c.id,c.enabled?'revoke':'enable')}>{c.enabled?<PowerOff size={16}/>:<Power size={16}/>}</button><button title="Rotate URL" disabled={busy} onClick={()=>void action(c.id,'rotate')}><RefreshCw size={16}/></button></div></div>)}
 <button disabled={busy} onClick={()=>void create()}><Plus size={16}/> New connector</button></section></div>
}
