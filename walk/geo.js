/* Metric geometry shared by real-time rendering and GLB export. Y is up. */
import * as T from './three.module.js';
import {samples,finish} from './finishes.js';
// A bevel with a fixed physical radius per size, shared by identical pieces.
const bevels=new Map();
function rounded(w,h,d){
  const key=[w,h,d].join('/');
  if(bevels.has(key))return bevels.get(key);
  const shape=new T.BoxGeometry(1,1,1,3,3,3);
  shape.type='ChamferedBox';
  const {position:pos,normal:n}=shape.attributes,dim=[w,h,d];
  const radius=Math.min(.012,Math.min(...dim)*.23);
  for(let i=0;i<pos.count;i++){
    const xyz=[pos.getX(i),pos.getY(i),pos.getZ(i)];
    const normal=xyz.map(v=>Math.abs(v)>.32?Math.sign(v):0);
    const k=1/Math.hypot(...normal);
    pos.setXYZ(i,...xyz.map((v,j)=>Math.sign(v)*(.5-radius/dim[j])+normal[j]*k*radius/dim[j]));
    n.setXYZ(i,...normal.map((v,j)=>v*dim[j]/Math.hypot(...normal.map((a,b)=>a*dim[b]))));
  }
  bevels.set(key,shape);return shape;
}
const cube=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,12), quad=new T.PlaneGeometry();
const mats=new Map(), cards=new Map();
const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function texture(c) {
  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  t.wrapS=t.wrapT=T.RepeatWrapping;
  return t;
}
function grain(key){
  const c=makeCanvas(512,512),g=c.getContext('2d');
  let seed=1234;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  if(['wood','oak','birch','walnut'].includes(key)){
    g.fillStyle=['wood','birch'].includes(key)?'#deae76':'#a66b40';g.fillRect(0,0,512,512);
    for(let i=0;i<750;i++){
      g.strokeStyle=i%4?'rgba(103,55,12,.12)':'rgba(255,238,200,.21)';
      let y=rand()*512;g.beginPath();g.moveTo(0,y);
      g.bezierCurveTo(197,y+rand()*7-3,350,y+rand()*8-4,512,y);g.stroke();
    }
  }else if(key==='brick'){
    g.fillStyle='#cea787';g.fillRect(0,0,512,512);
    for(let j=0;j<24;j++)for(let i=-1;i<8;i++){
      const q=rand()*24;
      g.fillStyle='rgb('+(161+q)+','+(76+q)+','+(52+q)+')';
      g.fillRect(i*64+j%2*32+1,j*512/24+1,62,19.4);
    }
  }else{
    const floor=key==='tile';
    g.fillStyle=floor?'#ddd9cd':'#e7e2d6';g.fillRect(0,0,512,512);
    for(let i=0;i<32000;i++){
      g.fillStyle=rand()>.45?'rgba(108,98,84,.24)':'rgba(255,255,255,.5)';
      g.fillRect(rand()*512,rand()*512,rand()*3.4,rand()*2.3);
    }
    if(floor){g.strokeStyle='#a7a599';g.lineWidth=1.35;g.strokeRect(0,0,512,512)}
  }
  return texture(c);
}
const neutral=new T.MeshStandardMaterial({color:0xffffff,roughness:.59});
function material(key){
  if(!key)return neutral;
  if(!mats.has(key)){
    let m;
    if(key==='light')m=new T.MeshBasicMaterial({color:0xfffce6});
    else if(key==='glass')m=new T.MeshBasicMaterial({color:0x95cddc,transparent:true,opacity:.105,depthWrite:false});
    else m=finish(key,grain);
    m.name=key;mats.set(key,m);
  }
  return mats.get(key);
}
export function board(w,h,text,bg,fg){
  const id=[w,h,text,bg,fg].join('|');
  if(cards.has(id))return cards.get(id);
  const height=Math.round(Math.min(512,Math.max(94,h*230)));
  const width=Math.round(Math.min(1536,Math.max(128,height*w/h)));
  const c=makeCanvas(width,height),g=c.getContext('2d');
  if(bg!=='transparent'){g.fillStyle=bg;g.fillRect(0,0,width,height)}
  const lines=String(text).split('\n'),lh=height/(lines.length+.4);
  g.font='600 '+Math.floor(lh*.82)+'px "Noto Sans CJK SC","PingFang SC",sans-serif';
  g.fillStyle=fg;g.textBaseline='middle';g.textAlign='center';
  lines.forEach((s,i)=>g.fillText(s,width/2,(i+.7)*lh,width*.915));
  const m=new T.MeshBasicMaterial({map:texture(c),transparent:bg==='transparent',side:T.DoubleSide,
    alphaTest:bg==='transparent'?.1:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  m.name='sign';cards.set(id,m);return m;
}
const matrix=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),pos=new T.Vector3(),scale=new T.Vector3();
const custom=new Set([...Object.keys(samples),'wood','oak','tile','light','glass','brick','stone']);
export class Draw {
  constructor(){this.parts=new Map();this.blocks=[];this.seats=[];this.labels=[]}
  emit(kind,x,y,z,sx,sy,sz,color,ry,rx,rz){
    if(Math.min(sx,sy,sz)<=0)return;
    const style=custom.has(color)?color:'';
    const id=kind+style+(kind==='round'?[sx,sy,sz].join('/'):'');
    let part=this.parts.get(id);
    if(!part){part={kind,style,shape:kind==='round'?rounded(sx,sy,sz):kind==='box'?cube:cylinder,items:[]};this.parts.set(id,part)}
    const m=matrix.compose(pos.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),scale.set(sx,sy,sz));
    part.items.push([m.clone(),style?0xffffff:color]);
  }
  box(x,y,z,w,h,d,c,ry=0,rx=0,rz=0){this.emit('box',x,y,z,w,h,d,c,ry,rx,rz)}
  round(x,y,z,w,h,d,c,ry=0,rx=0,rz=0){this.emit('round',x,y,z,w,h,d,c,ry,rx,rz)}
  panel(x,y,z,w,h,yaw,key,paint,widthPx=1024,heightPx=512,rx=0,rz=0){
    const id='panel/'+key+'/'+widthPx+'/'+heightPx;
    if(!cards.has(id)){
      const c=makeCanvas(widthPx,heightPx);
      paint(c.getContext('2d'),widthPx,heightPx);
      const m=new T.MeshBasicMaterial({map:texture(c),side:T.DoubleSide,
        alphaTest:.23,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
      m.name='panel';cards.set(id,m);
    }
    this.labels.push({x,y,z,w,h,yaw,text:String(key),mat:cards.get(id),rx,rz});
  }
  cyl(x,y,z,r,h,c,rx=0,rz=0){this.emit('cyl',x,y,z,r,h,r,c,0,rx,rz)}
  block(x,z,w,d){this.blocks.push([x-w/2,z-d/2,x+w/2,z+d/2])}
  seat(x,z){this.seats.push({x,z})}
  sign(x,y,z,w,h,yaw,text,bg='#145f5b',fg='#ffffff'){
    this.labels.push({x,y,z,w,h,yaw,text,bg,fg});
  }
  build(name){
    const root=new T.Group();root.name=name;
    for(const {kind,style,items,shape} of this.parts.values()){
      const mesh=new T.InstancedMesh(shape,material(style),items.length);
      mesh.name=name+' '+(style||kind);
      mesh.castShadow=!['glass','light'].includes(style);
      mesh.receiveShadow=true;
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);if(!style)mesh.setColorAt(i,new T.Color(c))});
      root.add(mesh);
    }
    for(const o of this.labels){
      const obj=new T.Mesh(quad,o.mat||board(o.w,o.h,o.text,o.bg,o.fg));
      obj.position.set(o.x,o.y,o.z);obj.rotation.set(o.rx||0,o.yaw,o.rz||0,'YXZ');
      obj.scale.set(o.w,o.h,1);obj.name=o.text;root.add(obj);
    }
    return root;
  }
}
export function dispose(root){
  root.removeFromParent();
  root.traverse(obj=>{if(obj.isInstancedMesh)obj.dispose()});
}
export function toLocal(s,x,z){
  const dx=x-s.x,dz=z-s.z;
  return {x:dx*s.c+dz*s.s,z:dz*s.c-dx*s.s};
}
export function toWorld(s,x,z){
  return {x:s.x+x*s.c-z*s.s,z:s.z+x*s.s+z*s.c};
}
export function pointIn(poly,x,z){
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;
  }
  return hit;
}
