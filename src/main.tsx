import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import './style.css';
class ErrorBoundary extends React.Component<{children:React.ReactNode},{error:string}> {
 state={error:''};
 static getDerivedStateFromError(error:Error){return {error:error.message||'Unknown error'}}
 render(){return this.state.error?<div style={{background:'#11151b',color:'#e4e9ef',padding:24,height:'100dvh'}}><h2>YourStudios gagal dimuat</h2><p>{this.state.error}</p><button onClick={()=>location.reload()}>Muat ulang</button></div>:this.props.children}
}
createRoot(document.getElementById('root')!).render(<ErrorBoundary><App/></ErrorBoundary>);
