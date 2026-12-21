import {useEffect,useState} from 'react';
import {Copy,Plus,RefreshCw,Power,PowerOff,PlugZap,KeyRound} from 'lucide-react';
const API='https://yourstudios.zelldacoder.my.id';
type Connector={id:string;name:string;createdAt:string;enabled:boolean};
export default function Connectors(){
 const [token,setToken]=useState(()=>sessionStorage.getItem('ys-admin-token')||'');
 const [name,setName]=useState('My YourStudios');
 const [items,setItems]=useState<Connector[]>([]);
 const [newUrl,setNewUrl]=useState('');
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 async function call(body?:unknown){
  const r=await fetch(API+'/connectors',{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  const data=await r.json();if(!r.ok)throw Error(data.error||'Request failed');return data;
 }
 async function load(){if(!token)return;setBusy(true);try{const d=await call();setItems(d)}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 useEffect(()=>{void load()},[]);
 async function create(){setBusy(true);setMessage('');try{const d=await call({action:'create',name});setItems(v=>[...v,{id:d.id,name:d.name,createdAt:d.createdAt,enabled:true}]);setNewUrl(d.url);setMessage('Connector berhasil dibuat. Salin URL sekarang, key hanya ditampilkan sekali.')}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 async function action(id:string,action:'revoke'|'enable'|'rotate'){setBusy(true);setMessage('');try{const d=await call({action,id});if(action==='rotate')setNewUrl(d.url);else setItems(v=>v.map(x=>x.id===id?{...x,enabled:action==='enable'}:x));setMessage(action==='rotate'?'Key baru dibuat. Salin URL sekarang.':'Status connector diperbarui.')}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 async function copy(s:string){try{await navigator.clipboard.writeText(s);setMessage('URL disalin.')}catch{setMessage('Gagal menyalin. Pilih dan salin URL secara manual.')}}
 return <div className="connectors-panel">
 <div className="connector-intro"><PlugZap size={22}/><div><b>Remote MCP Connectors</b><p>Buat URL privat untuk menghubungkan AI client ke scene YourStudios.</p></div></div>
 <label>Admin device token<input type="password" value={token} autoComplete="off" placeholder="Masukkan token DEVICE_TOKENS yang sudah ada" onChange={e=>{setToken(e.target.value);sessionStorage.setItem('ys-admin-token',e.target.value)}}/></label>
 <div className="connector-create"><label>Nama koneksi<input value={name} maxLength={60} onChange={e=>setName(e.target.value)} placeholder="Nama perangkat"/></label><button className="primary" disabled={!token||busy} onClick={()=>void create()}><Plus size={17}/> Generate URL</button></div>
 {newUrl&&<div className="connector-url"><b><KeyRound size={16}/> URL MCP (key ditampilkan sekali)</b><textarea readOnly value={newUrl}/><button className="primary" onClick={()=>void copy(newUrl)}><Copy size={16}/> Copy URL</button></div>}
 <div className="connector-list-head"><b>Connectors</b><button onClick={()=>void load()} disabled={!token||busy}><RefreshCw size={16}/> Refresh</button></div>
 {items.length===0?<p className="connector-empty">{token?'Belum ada connector.':'Masukkan admin token untuk mengelola connector.'}</p>:items.map(c=><div className="connector-item" key={c.id}><div><b>{c.name}</b><small>{c.enabled?'Live':'Disabled'} · {new Date(c.createdAt).toLocaleDateString()}</small><small>ID: {c.id.slice(0,8)}</small></div><div className="connector-actions">{c.enabled?<button onClick={()=>void action(c.id,'revoke')} disabled={busy} title="Matikan"><PowerOff size={17}/></button>:<button onClick={()=>void action(c.id,'enable')} disabled={busy} title="Aktifkan"><Power size={17}/></button>}<button onClick={()=>void action(c.id,'rotate')} disabled={busy} title="Generate key baru"><RefreshCw size={17}/></button></div></div>)}
 {message&&<p className="connector-message">{message}</p>}
 <p className="connector-warning">Jangan bagikan URL MCP. Siapa pun yang memilikinya dapat mengakses scene yang terhubung. Generate key baru untuk mencabut URL lama.</p>
 </div>
}
