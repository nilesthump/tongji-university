// Ground materials and procedural broadleaf trees, in local campus coordinates.
// Original tree locations and heights come from walk/export.py.
import * as T from './three.module.js';
import {finish,sampled} from './finishes.js';

function random(seed){
  let s=seed;
  return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
}
const coating=new Map();
function surface(id){
  if(!coating.has(id)){
    const m=finish(id,()=>null);
    m.side=T.DoubleSide;coating.set(id,m);
  }
  return coating.get(id);
}

export function landscape(item,geom,layer){
  if(!['ground','roads'].includes(layer)||!sampled('grass'))return false;
  const p=geom.attributes.position.array,c=geom.attributes.color.array;
  const batches=new Map(),index=geom.index.array;
  for(let i=0;i<index.length;i+=3){
    const a=index[i],y=p[3*a+1]/.19;
    let id;
    if(layer==='ground'){
      id=c[a*4+1]>c[a*4]&&y>-.1?'lawn':'walkstone';
    }else{
      id=Math.abs(y-.32)<.001||Math.abs(y-.345)<.001?'asphalt':'walkstone';
    }
    if(!batches.has(id))batches.set(id,[]);
    batches.get(id).push(a,index[i+1],index[i+2]);
  }
  for(const [id,ids] of batches){
    const m=surface(id),tile=m.userData.metres;
    const uv=new Float32Array(2*p.length/3);
    for(let i=0;i<p.length/3;i++){uv[i*2]=p[i*3]/tile;uv[i*2+1]=-p[i*3+2]/tile}
    const g=new T.BufferGeometry();
    g.setAttribute('position',geom.attributes.position);g.setAttribute('normal',geom.attributes.normal);
    g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ids);
    const part=new T.Mesh(g,m);
    part.receiveShadow=true;item.add(part);
  }
  return true;
}

// Leaf sprays are drawn from twigs rather than flat opaque canopy hulls.
// The separate meshes are crossed in 3D and rotate with each branch.
function spray(seed){
  const c=document.createElement('canvas');
  c.width=c.height=512;
  const g=c.getContext('2d'),rand=random(seed);
  const hue=seed%2?82:98;
  const leaf=(x,y,r,angle,h,l)=>{
    g.save();g.translate(x,y);g.rotate(angle);
    g.fillStyle='hsl('+h+' 38% '+l+'%)';
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-.56*r,-.39*r,0,-r);
    g.quadraticCurveTo(.53*r,-.62*r,0,0);g.fill();
    g.lineWidth=.44;g.strokeStyle='#ece8a643';g.beginPath();g.moveTo(0,0);g.lineTo(0,-r*.86);g.stroke();
    g.restore();
  };
  function branch(x,y,r,a,n,light){
    const x1=x+r*Math.sin(a),y1=y-r*Math.cos(a);
    g.strokeStyle=n>1?'#594634':'#656338';g.lineWidth=.42+n*.7;
    g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke();
    if(n>0){
      for(const dir of [0,-1,1]){
        const along=dir?.47+.46*rand():1;
        branch(x+(x1-x)*along,y+(y1-y)*along,r*(.56+.27*rand()),
          a+dir*(.47+.77*rand())+(rand()-.5)*.48,n-1,light+rand()*5);
      }
    }
    if(n<2)for(let i=0;i<18;i++){
      const t=rand()*1.2;
      leaf(x+(x1-x)*t+(rand()-.5)*27,y+(y1-y)*t+(rand()-.5)*29,10+rand()*19,
        a+(rand()-.5)*4.6,hue+rand()*17-8,light+rand()*16-13+(308-y1)*.052);
    }
  }
  for(let i=0;i<9;i++)branch(257,305,54+rand()*39,(i-4)*.69,3,18+i*1.32);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  return new T.MeshLambertMaterial({map:texture,side:T.DoubleSide,alphaTest:.39});
}

function branchMatrix(x,y,z,u,v,w,r){
  const dir=new T.Vector3(u-x,v-y,w-z),size=dir.length();
  const axis=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
  return new T.Matrix4().compose(new T.Vector3((x+u)/2,(y+v)/2,(z+w)/2),axis,new T.Vector3(r,size,r));
}

export function plant(scene,trees,software){
  const leaves=[spray(963),spray(514)],quad=new T.PlaneGeometry();
  const trunk=new T.CylinderGeometry(.66,1,1,7,1,true);
  const batches=new Map();
  const add=(x,z,b,m)=>{
    const region=Math.floor(x/66)*1000+Math.floor(z/66);
    if(!batches.has(region))batches.set(region,[[],[],[],[],[],[]]);
    batches.get(region)[b].push(m);
  };
  const axis=new T.Euler(),rot=new T.Quaternion();
  for(const [x,z,h] of trees){
    const rand=random((x*137+z*581)|0);
    const yaw=rand()*Math.PI,wide=.63+rand()*.19,tone=rand()>.46?1:0;
    const sprayAt=(a,b,c,w,d,yaw,rx,rz,id)=>{
      const q=rot.setFromEuler(axis.set(rx,yaw,rz,'YXZ'));
      add(x,z,id,new T.Matrix4().compose(new T.Vector3(a,b,c),q,new T.Vector3(w,d,1)));
    };
    add(x,z,0,branchMatrix(x,0,z,x,.60*h,z,.031*h));
    for(let k=0;k<3;k++)sprayAt(x,h*.63,z,wide*h*1.19,.87*h,yaw+k*1.047,.04,k*.15,1+tone);
    for(let i=0;i<7;i++){
      const a=yaw+i*2.4,dx=Math.cos(a),dz=Math.sin(a),y=h*(.305+i*.05);
      const reach=h*(.148+.101*rand())*(i<5?1:.52);
      const tx=x+dx*reach,tz=z+dz*reach,ty=y+h*(.195+rand()*.147);
      add(x,z,3,branchMatrix(x,y,z,tx,ty,tz,h*(.017-i*.001)));
      for(let k=0;k<3;k++){
        sprayAt(tx,ty,tz,h*(.36+.12*rand()),h*(.38+rand()*.15),a+k*1.04,
          .2+rand()*.81,(rand()-.5)*1.4,4+tone);
      }
    }
  }
  const cells=[];
  const branchMaterial=new T.MeshStandardMaterial({map:sampled('bark')??null,color:sampled('bark')?0xeee5d5:0x59412b,
    roughness:.9,normalMap:sampled('bark-n')??null});
  for(const [id,parts] of batches){
    const groups=[new T.Group(),new T.Group()];
    const x=Math.round(id/1000),z=id-1000*x;
    scene.add(...groups);
    for(let i=0;i<6;i++){
      if(!parts[i].length)continue;
      const stem=i%3===0;
      const mesh=new T.InstancedMesh(stem?trunk:quad,stem?branchMaterial:leaves[(i%3)-1],parts[i].length);
      parts[i].forEach((m,k)=>mesh.setMatrixAt(k,m));
      mesh.castShadow=true;mesh.receiveShadow=stem;
      mesh.name=stem?'分枝':'叶簇';
      groups[i<3?0:1].add(mesh);
    }
    cells.push({x:(x+.5)*66,z:(z+.5)*66,groups});
  }
  return p=>{
    for(const cell of cells){
      const distance=Math.hypot(cell.x-p.x,cell.z-p.z);
      cell.groups[0].visible=distance<(software?(p.floor?182:339):404);
      cell.groups[1].visible=distance<(software?65:102);
    }
  };
}
