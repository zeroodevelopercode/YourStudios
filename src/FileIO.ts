import {Capacitor} from '@capacitor/core';
import {Filesystem,Directory} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import * as THREE from 'three';
import {OBJExporter} from 'three/examples/jsm/exporters/OBJExporter.js';
import {STLExporter} from 'three/examples/jsm/exporters/STLExporter.js';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader.js';
import {STLLoader} from 'three/examples/jsm/loaders/STLLoader.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {geometry,type Item} from './scene';
function sceneFrom(items:Item[]){const s=new THREE.Scene();for(const i of items){const m=new THREE.Mesh(geometry(i),new THREE.MeshStandardMaterial({color:i.color,side:THREE.DoubleSide}));m.name=i.name;m.position.fromArray(i.position);m.rotation.set(i.rotation[0],i.rotation[1],i.rotation[2]);m.scale.fromArray(i.scale);s.add(m)}s.updateMatrixWorld(true);return s}
async function save(data:BlobPart,name:string,type:string){
 const safe=name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,120);
 const blob=new Blob([data],{type});
 if(Capacitor.isNativePlatform()){
  const base64=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('Gagal membaca file'));reader.readAsDataURL(blob)});
  const path='exports/'+Date.now()+'-'+safe;
  const file=await Filesystem.writeFile({path,data:base64,directory:Directory.Cache,recursive:true});
  await Share.share({title:'Export '+safe,url:file.uri,dialogTitle:'Simpan atau bagikan file 3D'});
 }else{
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=safe;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
 }
}
export async function exportScene(items:Item[],format:'glb'|'obj'|'stl',name:string){const scene=sceneFrom(items);if(format==='obj'){await save(new OBJExporter().parse(scene),name+'.obj','text/plain');return}if(format==='stl'){const view=new STLExporter().parse(scene,{binary:true});const bytes=new Uint8Array(view.byteLength);bytes.set(new Uint8Array(view.buffer,view.byteOffset,view.byteLength));await save(bytes.buffer,name+'.stl','model/stl');return}const data=await new GLTFExporter().parseAsync(scene,{binary:true});await save(data as ArrayBuffer,name+'.glb','model/gltf-binary')}
function meshItem(mesh:THREE.Mesh,name:string):Item|null{const src=new THREE.BufferGeometry();src.setAttribute('position',mesh.geometry.getAttribute('position').clone());if(mesh.geometry.index)src.setIndex(mesh.geometry.index.clone());src.applyMatrix4(mesh.matrixWorld);const g=mergeVertices(src);src.dispose();const p=g.getAttribute('position');if(!p||p.count<3)return null;const vertices:number[][]=[];for(let i=0;i<p.count;i++)vertices.push([p.getX(i),p.getY(i),p.getZ(i)]);const faces:number[][]=[];const idx=g.index;if(idx){for(let i=0;i+2<idx.count;i+=3)faces.push([idx.getX(i),idx.getX(i+1),idx.getX(i+2)])}else for(let i=0;i+2<p.count;i+=3)faces.push([i,i+1,i+2]);g.dispose();return {id:globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2),name,kind:'mesh',position:[0,0,0],rotation:[0,0,0],scale:[1,1,1],color:'#aeb6c2',vertices,faces}}
export async function importScene(file:File):Promise<Item[]>{const ext=file.name.split('.').pop()?.toLowerCase();let root:THREE.Object3D;if(ext==='obj')root=new OBJLoader().parse(await file.text());else if(ext==='stl'){const g=new STLLoader().parse(await file.arrayBuffer());root=new THREE.Mesh(g,new THREE.MeshStandardMaterial())}else if(ext==='glb'||ext==='gltf'){const url=URL.createObjectURL(file);try{const gltf=await new GLTFLoader().loadAsync(url);root=gltf.scene}catch(e){throw e}finally{URL.revokeObjectURL(url)}}else throw Error('Format tidak didukung. Gunakan OBJ, STL, GLB, atau GLTF.');root.updateMatrixWorld(true);const out:Item[]=[];root.traverse(o=>{if((o as THREE.Mesh).isMesh){const item=meshItem(o as THREE.Mesh,o.name||file.name.replace(/\.[^.]+$/,''));if(item)out.push(item)}});if(!out.length)throw Error('File tidak berisi geometri 3D yang bisa dibuka.');return out}
