import {useEffect,useState} from 'react';
import {Copy,RefreshCw,Pencil,KeyRound,Check} from 'lucide-react';
const API='https://yourstudios.zelldacoder.my.id';
function migrateUrl(value:string){try{const u=new URL(value);if(u.hostname==='yourstudios.dhikaalfharizza22.workers.dev'){u.hostname='yourstudios.zelldacoder.my.id';return u.toString()}}catch{}return value}
const SESSION='ys-connector-session-v1',URL_KEY='ys-connector-url-v1',KEYS='ys-connector-keys-v1';
type Connector={id:string;name:string;createdAt:string;enabled:boolean};
function readKeys():Record<string,string>{try{return JSON.parse(localStorage.getItem(KEYS)||'{}')}catch{return {}}}
function deviceId(){let id=localStorage.getItem('ys-device-id-v1');if(!id){id=globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);localStorage.setItem('ys-device-id-v1',id)}return id}
export default function Connectors(){
 const [session,setSession]=useState(()=>localStorage.getItem(SESSION)||'');
 const [items,setItems]=useState<Connector[]>([]);
 const [url,setUrl]=useState(()=>{const u=migrateUrl(localStorage.getItem(URL_KEY)||'');if(u)localStorage.setItem(URL_KEY,u);return u});
 const [message,setMessage]=useState('Memeriksa koneksi…');
 const [busy,setBusy]=useState(false);
 const [editing,setEditing]=useState(false),[newName,setNewName]=useState('');
 const [copied,setCopied]=useState(false);
 const [restoreCode,setRestoreCode]=useState(''),[restoreOpen,setRestoreOpen]=useState(false),[backup,setBackup]=useState('');
 async function request(body?:unknown,token=session){const r=await fetch(API+'/connectors',{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok)throw Error(d.error||'Koneksi gagal');return d}
 async function create(){setBusy(true);try{const d=await request({action:'create',name:'YourStudios',deviceId:deviceId()},'');localStorage.setItem(KEYS,JSON.stringify({...readKeys(),[d.id]:d.key}));localStorage.setItem(SESSION,d.manageToken);localStorage.setItem(URL_KEY,d.url);setSession(d.manageToken);setUrl(d.url);setItems([d]);setMessage('API key siap digunakan.')}catch(e){setMessage(e instanceof Error?e.message:String(e))}finally{setBusy(false)}}
 async function load(token:string){setBusy(true);try{const d=await request(undefined,token);setItems(d);setMessage(d.length?'Satu device · satu API key':'Belum ada API key.');}catch(e){setMessage('Sesi koneksi tidak valid. '+String(e))}finally{setBusy(false)}}
 useEffect(()=>{const t=localStorage.getItem(SESSION);if(t)void load(t)},[]);
 const current=items[0],key=current?readKeys()[current.id]:'';
 async function rename(){if(!current||!newName.trim())return;setBusy(true);try{await request({action:'rename',id:current.id,name:newName.trim()});setItems(v=>v.map(x=>({...x,name:newName.trim()})));setEditing(false);setMessage('Nama API key diperbarui.')}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 async function regenerate(){if(!current)return;setBusy(true);try{const d=await request({action:'rotate',id:current.id});localStorage.setItem(KEYS,JSON.stringify({...readKeys(),[current.id]:d.key}));localStorage.setItem(URL_KEY,d.url);setUrl(d.url);setMessage('API key berhasil dibuat ulang. Key lama tidak berlaku.')}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 function makeBackup(){
  if(!session||!url)return;
  const payload=JSON.stringify({v:1,session,url,keys:readKeys()});
  setBackup('YS1-'+btoa(unescape(encodeURIComponent(payload))));
 }
 async function restore(){
  setBusy(true);try{
   const code=restoreCode.trim();
   const d=code.startsWith('YS1-')?JSON.parse(decodeURIComponent(escape(atob(code.slice(4))))):{v:1,url:code,session:'',keys:{}};
   const u=new URL(d.url);if(d.v!==1||u.origin!==API||u.pathname!=='/mcp'||!u.searchParams.get('key')||typeof d.session!=='string')throw Error('Kode pemulihan tidak valid');
   const rr=await fetch(API+'/bridge?restore=1&key='+encodeURIComponent(u.searchParams.get('key')!),{headers:{'Content-Type':'application/json'}});
   if(!rr.ok)throw Error('Kode tidak diterima server. Pastikan Worker terbaru aktif.');
   const data=await rr.json();if(!Array.isArray(data.projects))throw Error('Data pemulihan tidak valid');
   const old=JSON.parse(localStorage.getItem('yourstudios-projects-v1')||'[]');
   const merged=[...old];for(const p of data.projects)if(!merged.some((x:{id:string})=>x.id===p.id))merged.push(p);
   localStorage.setItem('yourstudios-projects-v1',JSON.stringify(merged));
   localStorage.setItem(SESSION,d.session);localStorage.setItem(URL_KEY,d.url);localStorage.setItem(KEYS,JSON.stringify(d.keys||{}));
   setSession(d.session);setUrl(d.url);setRestoreOpen(false);setRestoreCode('');setBackup('');if(d.session)await load(d.session);setMessage('Project dan koneksi dipulihkan. Kembali ke lobby.');
  }catch(e){setMessage(e instanceof Error?e.message:String(e))}finally{setBusy(false)}
 }
 async function copyBackup(){try{await navigator.clipboard.writeText(backup);setMessage('Kode pemulihan disalin. Simpan di tempat aman.')}catch{setMessage('Salin kode secara manual dari kolom.')}} 
 async function copy(){try{await navigator.clipboard.writeText(url);setCopied(true);setMessage('MCP URL disalin.');setTimeout(()=>setCopied(false),1400)}catch{setMessage('Clipboard tidak tersedia. Salin URL secara manual.')}}
 return <main className="connection-screen"><section className="connection-card">
 <div className="connection-heading"><div className="connection-icon"><KeyRound/></div><div><h2>Device connection</h2><p>1 device · 1 API key</p></div><span className="connection-live">{current?.enabled?'Connected':'Offline'}</span></div>
 {current?<><div className="key-name-row">{editing?<form className="key-rename" onSubmit={e=>{e.preventDefault();void rename()}}><input aria-label="Nama API key" value={newName} maxLength={60} onChange={e=>setNewName(e.target.value)} autoFocus/><button disabled={busy||!newName.trim()} type="submit">Save</button><button type="button" onClick={()=>setEditing(false)}>Cancel</button></form>:<><strong>{current.name}</strong><button className="icon-button" title="Ganti nama key" onClick={()=>{setNewName(current.name);setEditing(true)}}><Pencil size={16}/></button></>}</div>
 <label className="connection-label">API KEY</label><div className="key-value">{key||'Key tersimpan di perangkat lain atau belum tersedia'}</div>
 <label className="connection-label">MCP ENDPOINT</label><div className="endpoint-row"><input readOnly value={url} onFocus={e=>e.currentTarget.select()}/><button onClick={()=>void copy()}><Copy size={16}/>{copied?'Copied':'Copy'}</button></div>
 <button className="regenerate-button" disabled={busy} onClick={()=>void regenerate()}><RefreshCw size={16}/> Regenerate API key</button>
 </>:<button className="primary" disabled={busy} onClick={()=>{localStorage.removeItem(SESSION);setSession('');void create()}}>Buat API key baru</button>}
 <div className="recovery-box">
 <h3>Pemulihan device</h3><p>Kode ini memberi akses ke project dan koneksi AI. Simpan secara pribadi, jangan bagikan.</p>
 {session&&url&&<button onClick={makeBackup}>Buat kode pemulihan</button>}
 {backup&&<><textarea readOnly value={backup} onFocus={e=>e.currentTarget.select()} aria-label="Kode pemulihan"/><button onClick={()=>void copyBackup()}>Salin kode</button></>}
 <button onClick={()=>setRestoreOpen(!restoreOpen)}>Pulihkan dengan kode</button>
 {restoreOpen&&<><textarea value={restoreCode} onChange={e=>setRestoreCode(e.target.value)} placeholder="Tempel kode YS1-... atau URL MCP lama" aria-label="Kode pemulihan"/><button disabled={busy||!restoreCode.trim()} onClick={()=>void restore()}>Pulihkan project</button></>}
 </div>
 <ol className="flow"><li><b>HP</b> menyimpan ID device dan API key</li><li><b>Worker</b> memverifikasi hash key</li><li><b>Database</b> menyimpan scene per project</li><li><b>AI (MCP)</b> membaca dan mengubah scene</li></ol>
 <p className="connection-message">{busy?'Memproses…':message}</p>
 </section></main>
}