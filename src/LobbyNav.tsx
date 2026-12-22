import {useEffect,useRef,useState} from 'react';
import {Box,Home,KeyRound,RotateCcw,Plus,Info,Mail,Copy,X} from 'lucide-react';
type P={id:string;name:string};
const API='https://yourstudios.zelldacoder.my.id';
function deviceId(){let id=localStorage.getItem('ys-device-id-v1');if(!id){id=globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);localStorage.setItem('ys-device-id-v1',id)}return id}
export default function LobbyNav({projects,onOpen,onDelete,onCreate,onRestore}:{projects:P[];onOpen:(id:string)=>void;onDelete:(p:P)=>void;onCreate:(name:string)=>void;onRestore:(p:P[])=>void}){
 const [page,setPage]=useState('home'),[nav,setNav]=useState(false),[dialog,setDialog]=useState(''),[name,setName]=useState(''),[code,setCode]=useState(''),[msg,setMsg]=useState(''),[progress,setProgress]=useState<string[]|null>(null),[busy,setBusy]=useState(false);
 const [drag,setDrag]=useState<number|null>(null);const start=useRef<{x:number;from:number}|null>(null),moved=useRef(false);const W=220;
 useEffect(()=>{const h=(e:KeyboardEvent)=>{if(e.key==='Escape'){setNav(false);setDialog('')}};addEventListener('keydown',h);return()=>removeEventListener('keydown',h)},[]);
 const down=(e:React.PointerEvent)=>{start.current={x:e.clientX,from:nav?0:W};moved.current=false};
 const move=(e:React.PointerEvent)=>{const s=start.current;if(!s)return;const dx=e.clientX-s.x;if(!moved.current&&Math.abs(dx)<6)return;if(!moved.current){moved.current=true;e.currentTarget.setPointerCapture(e.pointerId)}setDrag(Math.min(W,Math.max(0,s.from+dx)))};
 const up=()=>{const s=start.current;start.current=null;if(drag!==null){setNav(s?.from===0?drag<W-40:drag<40);setDrag(null)}};
 const url=localStorage.getItem('ys-connector-url-v1')||'';
 let phone='';try{const k=new URL(url).searchParams.get('key');if(k)phone='YS-PHONE-'+btoa(k).replace(/=+$/,'')}catch{}
 async function copy(s:string){try{await navigator.clipboard.writeText(s);setMsg('Disalin.')}catch{setMsg('Tidak bisa menyalin.')}} 
 async function setup(){setBusy(true);try{const r=await fetch(API+'/connectors',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'create',name:'YourStudios',deviceId:deviceId()})});const d=await r.json();if(!r.ok)throw Error(d.error);localStorage.setItem('ys-connector-url-v1',d.url);localStorage.setItem('ys-connector-session-v1',d.manageToken);localStorage.setItem('ys-connector-keys-v1',JSON.stringify({[d.id]:d.key}));setMsg('MCP siap.')}catch(e){setMsg(e instanceof Error?e.message:String(e))}finally{setBusy(false)}}
 async function restore(){setBusy(true);setMsg('');setProgress([]);try{const raw=code.trim();const key=raw.startsWith('YS-PHONE-')?atob(raw.slice(9)):raw;const r=await fetch(API+'/bridge?restore=1&key='+encodeURIComponent(key));if(!r.ok)throw Error('Kode tidak valid atau server belum siap');const d=await r.json();if(!Array.isArray(d.projects))throw Error('Respons pemulihan tidak valid');localStorage.setItem('ys-connector-url-v1',API+'/mcp?key='+encodeURIComponent(key));const list:P[]=d.projects.filter((p:P)=>p&&typeof p.id==='string'&&typeof p.name==='string');for(let i=0;i<list.length;i++){setProgress(list.slice(0,i+1).map(p=>p.name));await new Promise(r=>setTimeout(r,150))}onRestore(list);setMsg(list.length+' project dipulihkan.');setCode('');}catch(e){setMsg(e instanceof Error?e.message:String(e))}finally{setBusy(false)}}
 const go=(p:string)=>{setPage(p);setNav(false);setMsg('');setProgress(null)};
 return <div className="ys-shell" onClick={()=>{if(nav)setNav(false)}}>
 <div className={'ys-drawer'+(nav?' open':'')+(drag!==null?' dragging':'')} style={drag!==null?{transform:`translateX(${drag}px)`}:undefined} onClick={e=>e.stopPropagation()} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={e=>{if(moved.current){e.stopPropagation();moved.current=false}}}>
  <button className="ys-handle" aria-label="Tarik untuk membuka navigasi" aria-expanded={nav} onClick={e=>{if(nav||e.detail===0)setNav(!nav)}}/>
  <nav>{([[Home,'Lobby','home'],[Plus,'Project baru','new'],[KeyRound,'MCP','mcp'],[RotateCcw,'Recovery','recovery'],[Info,'Credits','credits'],[Mail,'Kontak','contact']] as const).map(([Icon,label,p])=><button key={p} tabIndex={nav?0:-1} className={page===p?'active':''} onClick={()=>{if(p==='new'){setNav(false);setDialog('new');setName('')}else go(p)}}><Icon/>{label}</button>)}</nav>
 </div>
 <div className="ys-page" key={page}>
  <header className="ys-title"><h1>{({home:'Project',mcp:'MCP',recovery:'Recovery',credits:'Credits',contact:'Kontak'} as Record<string,string>)[page]}</h1>
   <p>{({home:projects.length+' project tersimpan di perangkat ini',mcp:'Hubungkan asisten AI ke project kamu.',recovery:'Pulihkan project dengan ID phone.',credits:'Pembuat aplikasi ini.',contact:'Butuh bantuan? Hubungi developer.'} as Record<string,string>)[page]}</p>
   {page==='home'&&<button className="primary" onClick={()=>{setDialog('new');setName('')}}><Plus/>Project baru</button>}</header>
  <main className="ys-body">
  {page==='home'?(projects.length?projects.map(p=><div className="ys-row" key={p.id}><button onClick={()=>onOpen(p.id)}><Box/>{p.name}</button><button aria-label={'Hapus '+p.name} onClick={()=>onDelete(p)}><X/></button></div>):<p>Belum ada project. Tekan Project baru untuk mulai.</p>)
  :page==='mcp'?(url?<><label>URL key<input readOnly value={url}/></label><button onClick={()=>void copy(url)}><Copy/>Salin URL</button><button onClick={()=>void copy(phone)}><Copy/>Salin ID phone</button><p>ID phone adalah kode pemulihan. Simpan secara pribadi.</p></>:<button className="primary" disabled={busy} onClick={()=>void setup()}>Buat koneksi MCP</button>)
  :page==='recovery'?<><label>ID phone<input value={code} onChange={e=>setCode(e.target.value)} placeholder="YS-PHONE-..."/></label><button className="primary" disabled={busy||!code.trim()} onClick={()=>void restore()}>Pulihkan project</button></>
  :page==='credits'?<p>Developed by zello</p>:<a href="https://wa.me/6285181207025" target="_blank" rel="noreferrer">Chat lewat WhatsApp</a>}
  {msg&&<p className="ys-message" role="status">{msg}</p>}
  </main>
 </div>
 {dialog==='new'&&<div className="overlay" onClick={()=>setDialog('')}><section className="dialog" onClick={e=>e.stopPropagation()}><h2>New project</h2><form onSubmit={e=>{e.preventDefault();if(name.trim()){onCreate(name.trim());setDialog('');go('home')}}}><input autoFocus placeholder="Nama project" value={name} onChange={e=>setName(e.target.value)}/><button disabled={!name.trim()}>Create project</button><button type="button" onClick={()=>setDialog('')}>Batal</button></form></section></div>}
 {busy&&progress!==null&&<div className="overlay"><section className="dialog"><h2>Memulihkan project…</h2>{progress.map((n,i)=><p key={i}>✓ {n}</p>)}</section></div>}
 </div>
}
