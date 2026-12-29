// The outdoor GLBs use the flat, indexed format verified by verify.py.
import * as T from './three.module.js';
import {Draw,toLocal,dispose} from './geo.js';
import {BASE,shell,storey,contents,floorIndex} from './architecture.js';

// Partition dense vegetation for frustum culling on the CPU fallback.
// All tiles reference the same original triangles, each stored exactly once.
function splitTrees(geom){
  const {position,color,normal}=geom.attributes;
  const {array:xyz}=position,idx=geom.index.array,tiles=new Map();
  for(let i=0;i<idx.length;i+=3){
    const key=1000*Math.floor(xyz[3*idx[i]]/76)+Math.floor(xyz[3*idx[i]+2]/76);
    if(!tiles.has(key))tiles.set(key,[]);
    tiles.get(key).push(idx[i],idx[i+1],idx[i+2]);
  }
  return Array.from(tiles.values(),list=>{
    const tile=new T.BufferGeometry(),lookup=new Map();
    for(let i=0;i<list.length;i++){
      const j=list[i];
      if(!lookup.has(j))lookup.set(j,lookup.size);
      list[i]=lookup.get(j);
    }
    for(const [name,src] of Object.entries({position,color,normal})){
      const n=src.itemSize,arr=new src.array.constructor(n*lookup.size);
      for(const [j,i] of lookup)for(let k=0;k<n;k++)arr[i*n+k]=src.array[j*n+k];
      tile.setAttribute(name,new T.BufferAttribute(arr,n,src.normalized));
    }
    tile.setIndex(list);
    return tile;
  });
}

function outdoor(buffer,software){
  const dv=new DataView(buffer);
  if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('GLB 2 required');
  const size=dv.getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)));
  const get=(index,Type,num)=>{
    const a=doc.accessors[index],v=doc.bufferViews[a.bufferView];
    return new Type(buffer,28+size+(v.byteOffset||0)+(a.byteOffset||0),num*a.count);
  };
  const group=new T.Group(),objects=new Map();
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(const node of doc.nodes){
    if(node.name==='教学楼连廊')continue; // Rebuilt below, flush with classroom facades.
    const item=new T.Group(),layer=node.extras.layer;
    item.name=node.name;group.add(item);objects.set(item.name,item);
    for(const p of doc.meshes[node.mesh].primitives){
      const a=p.attributes,pos=get(a.POSITION,Float32Array,3);
      if(node.name==='中央连廊'){
        const a=33.5*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
        for(let i=0;i<pos.length;i+=3){
          const x=pos[i]-10.4896,z=pos[i+2]+124.1264;
          const u=x*c+z*s-54*1.8, v=z*c-x*s+22*1.8;
          const edge=v<-31.5*1.8?[-19.5,22]:[-20.5,21.5];
          const shift=Math.max(edge[0]*1.8,Math.min(edge[1]*1.8,u))-u;
          pos[i]+=c*shift;pos[i+2]+=s*shift;
        }
      }
      if(layer!=='buildings'){
        // Reduce the deliberate vertical exaggeration of roads in the aerial model.
        for(let i=1;i<pos.length;i+=3)if(pos[i]>0)pos[i]-=Math.min(pos[i],.77)*.81;
      }
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.BufferAttribute(pos,3));
      geom.setAttribute('normal',new T.BufferAttribute(get(a.NORMAL,Float32Array,3),3));
      geom.setAttribute('color',new T.BufferAttribute(get(a.COLOR_0,Uint8Array,4),4,true));
      geom.setIndex(new T.BufferAttribute(get(p.indices,Uint32Array,1),1));
      for(const part of software&&layer==='trees'?splitTrees(geom):[geom]){
        const mesh=new T.Mesh(part,mat);mesh.name=node.name;
        mesh.castShadow=['buildings','trees'].includes(layer);
        mesh.receiveShadow=true;item.add(mesh);
      }
    }
  }
  return {group,objects};
}

function street({props,campus}){
  const g=new Draw(),metal=0x344c4d;
  if(campus==='siping'){
    for(const side of [-1,1]){
      g.sign(342.51+side*5.56,8.52,-240.49,10.9,1.66,side*Math.PI/2,'同 济 大 学','transparent','#902f29');
    }
    g.sign(124.1,6.36,-239.61,11.7,1.31,Math.PI/2,'同济大学图书馆','#486063','#fff5dc');
  }else{
    const a=38*Math.PI/180;
    for(const sign of [-1,1]){
      g.sign(-115.2-sign*1.68*Math.sin(a),3.44,240.3+sign*1.68*Math.cos(a),5.66,1.38,
        -a+(sign<0?Math.PI:0),'同 济 大 学','transparent','#8c2625');
    }
    // Upper-level links are separate from the accessible classroom wings.
    const b=33.5*Math.PI/180;
    for(const [u,v,d] of [[-61,1.75,26.5],[-41,-30.75,15.5],[87,1.75,26.5],[75,-31.25,15.5],[114,-31.25,15.5]]){
      const x=10.4896+1.8*((u+54)*Math.cos(b)-(v-22)*Math.sin(b));
      const z=-124.1264+1.8*((u+54)*Math.sin(b)+(v-22)*Math.cos(b));
      g.box(x,9.75,z,5.4,3.5,d*1.8,0x78a3b5,-b);
      for(const height of [8,11.5])g.box(x,height,z,5.61,.24,d*1.8,0xd6d8cc,-b);
    }
    for(const [left,right,v] of [[52,74,-45],[52.5,78,-18],[75.5,87.5,22]]){
      const u=(left+right)*.5;
      const x=10.4896+1.8*((u+54)*Math.cos(b)-(v-22)*Math.sin(b));
      const z=-124.1264+1.8*((u+54)*Math.sin(b)+(v-22)*Math.cos(b));
      const width=(right-left)*1.8;
      g.box(x,9,z,width,7.9,12,0xe38b56,-b);
      for(const y of [6.95,10.6])g.box(x,y,z,width,1.93,12.1,0x6e8d99,-b);
      g.box(x,12.99,z,width,.32,12.43,0xebe7dc,-b);
    }
  }
  for(const p of props){
    const {x,z,angle:a}=p;
    if(p.bench){
      const c=Math.cos(a),s=Math.sin(a);
      const bar=(u,y,v,w,h,d,m)=>g.box(x+u*c+v*s,y,z+v*c-u*s,w,h,d,m,a);
      for(const dir of [-1,1]){
        bar(dir*.78,.3,0,.084,.53,.52,metal);
        bar(dir*.78,.719,-.233,.081,.626,.075,metal);
        bar(dir*.78,.691,0,.054,.044,.55,metal);
        bar(dir*.78,.584,.204,.046,.22,.05,metal);
      }
      for(let i=0;i<5;i++)bar(0,.531,i*.104-.19,2,.063,.094,'oak');
      for(let i=0;i<3;i++)bar(0,.749+i*.12,-.202,2,.098,.052,'oak');
    }else{
      g.cyl(x,.328,z,.124,.62,metal);
      g.cyl(x,2.34,z,.063,4.5,metal);
      g.cyl(x,4.48,z,.142,.114,metal);
      g.cyl(x,4.741,z,.19,.424,'light');
      g.cyl(x,4.96,z,.29,.063,metal);
      g.cyl(x,5.03,z,.175,.109,metal);
    }
  }
  return g.build('校园路灯与长椅');
}

// Assemble detailed wings near the observer, replacing the low-detail shell.
// A separate radius for furniture avoids generating hundreds of hidden rooms.
export class CampusScene {
  constructor(world,glb,software=false){
    this.world=world;
    this.software=software;
    const scene=this.scene=new T.Scene();
    this.camera=new T.PerspectiveCamera(68,1,.055,560);
    this.camera.rotation.order='YXZ';
    scene.background=new T.Color(0xc0dfef);
    scene.fog=new T.Fog(0xc0dfef,74,425);
    this.campus=outdoor(glb,software);
    scene.add(this.campus.group,street(world));
    this.zone=new Map();
    const ambient=new T.HemisphereLight(0xf2f7ff,0xffeee0,2.04);
    const sun=this.sun=new T.DirectionalLight(0xffefd5,1.87);
    sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-38,right:38,bottom:-38,top:38,near:1,far:172});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.normalBias=.026;sun.shadow.bias=-.00011;
    scene.add(ambient,sun,sun.target);
    this.relight=true;
  }
  size(w,h){
    const c=this.camera;
    c.aspect=w/h;c.fov=Math.min(89,Math.max(64,68/Math.pow(c.aspect/1.5,.16)));
    c.updateProjectionMatrix();
  }
  update(p,force=false){
    const {camera,sun,scene}=this;
    camera.position.set(p.x,p.y,p.z);
    camera.rotation.set(p.pitch,-p.yaw,0,'YXZ');
    if(!force&&this.previous&&camera.position.distanceToSquared(this.previous)<.7)return;
    this.previous=camera.position.clone();
    const interior=p.floor>0;
    if(this.software){
      camera.far=interior?155:360;
      scene.fog.near=interior?46:72;scene.fog.far=camera.far-4;
      camera.updateProjectionMatrix();
    }
    this.relight=force||camera.position.distanceToSquared(sun.target.position)>38;
    if(this.relight){
      sun.target.position.copy(camera.position);
      sun.position.set(p.x+27,p.y+67,p.z-42);
    }
    const active=new Set();
    for(const s of this.world.schools){
      const {x,z}=toLocal(s,p.x,p.z);
      const d=Math.max(0,Math.abs(x)-s.hw,Math.abs(z)-s.hd);
      if(d<(this.software?26:61))active.add(s.name);
    }
    for(const s of this.world.schools){
      const {x,z}=toLocal(s,p.x,p.z);
      const d=Math.max(0,Math.abs(x)-s.hw,Math.abs(z)-s.hd);
      let zone=this.zone.get(s);
      const original=this.campus.objects.get(s.name);
      if(original)original.visible=!active.has(s.name);
      if(!active.has(s.name)){
        if(zone){dispose(zone.root);this.zone.delete(s);this.relight=true}
        continue;
      }
      if(!zone){
        const root=shell(s);
        root.position.set(s.x,BASE,s.z);root.rotation.y=-s.a;
        zone={root,parts:new Map()};this.zone.set(s,zone);
        scene.add(root);this.relight=true;
      }
      const keep=new Set();
      const use=(key,builder)=>{
        if(!zone.parts.has(key)){
          const obj=builder().group;
          zone.parts.set(key,obj);
          zone.root.add(obj);this.relight=true;
        }
        keep.add(key);
      };
      if(d<(this.software?14:29)){
        const feet=p.y-(this.world.standing?1.17:1.63);
        const f=floorIndex(s,feet);
        use(f,()=>storey(s,f));
        if(Math.abs(x)>s.hw-9&&d<1){
          for(const j of [f-1,f+1])if(j>=0&&j<s.n)use(j,()=>storey(s,j));
        }
        for(const r of s.rooms){
          const key=f+'-'+r.idx;
          const distance=Math.hypot(Math.max(0,Math.abs(r.x-x)-r.w/2),Math.max(0,Math.abs(r.z-z)-r.d/2));
          if(distance<(this.software?2.85:8.5)+(zone.parts.has(key)?1.4:0)){
            use(key,()=>contents(s,r,f));
          }
        }
      }
      for(const [k,obj] of zone.parts){
        if(!keep.has(k)){zone.parts.delete(k);dispose(obj);this.relight=true}
      }
    }
  }
}
