// Siping Road campus. Ground-level details of the tree-lined approach.
// The original monument node is left entirely in the campus GLB.
import * as T from './three.module.js';
import {Draw} from './geo.js';

const z0=-239.61, iron=0x343f41;
const bollards=[-7.05,-4.53,4.53,7.05];
export function avenueObstacles(add){
  add(214.67,z0,1.86,2.9);
  for(const z of bollards)add(216.9,z0+z,.24,.24);
  for(const sign of [-1,1])for(let i=0;i<6;i++)add(221.5+i*20.3,z0+sign*9.22,.21,.21);
}

export function avenue(){
  const g=new Draw(),spheres=[];
  const globe=(x,y,z,r,c,sy=1,sz=1)=>spheres.push({x,y,z,r,c,sy,sz});
  for(const offset of bollards){
    g.cyl(216.9,.097,z0+offset,.156,.095,0x746f67);
    globe(216.9,.331,z0+offset,.247,0xcbc3b3);
  }
  for(const sign of [-1,1])for(let i=0;i<6;i++){
    const x=221.5+i*20.3,z=z0+sign*9.22;
    g.cyl(x,.19,z,.21,.30,iron);g.cyl(x,.59,z,.128,.65,iron);
    g.cyl(x,2.45,z,.077,3.65,iron);
    for(const y of [.325,.92,1.04,3.56,3.8,4.1])g.cyl(x,y,z,.111,.057,0x697273);
    for(const j of [-1,0,1]){
      const px=x+j*.536,py=j?3.98:4.36;
      if(j)g.cyl(x+j*.27,3.74,z,.043,.68,iron,0,-j*1.119);
      g.cyl(px,py-.08,z,.054,.22,iron);
      g.cyl(px,py,z,.138,.102,iron);
      globe(px,py+.223,z,.203,0xf6f5e8,1.18);
      g.cyl(px,py+.46,z,.112,.035,0x636558);
    }
  }
  // Elliptic raised flower bed, outside the footprint of the stone plinth.
  const x=214.67, tau=2*Math.PI;
  for(let k=0;k<48;k++){
    const a=k*tau/48,dx=1.87*Math.cos(a),dz=2.91*Math.sin(a);
    const len=tau/48*Math.hypot(1.87*Math.sin(a),2.91*Math.cos(a));
    g.box(x+dx,.225,z0+dz,len-.006,.331,.185,'stone',Math.atan2(-2.91*Math.cos(a),-1.87*Math.sin(a)));
  }
  for(let k=0;k<169;k++){
    const a=k*2.3999632,r=Math.sqrt(k/169);
    const px=x+1.7*r*Math.cos(a),pz=z0+2.73*r*Math.sin(a);
    const h=.46+(1-r)*.45;
    globe(px,h,pz,.256,k%2?0x3e6037:0x60792a,1,1.11);
    if(k%3)for(let j=0;j<3;j++){
      globe(px+.117*Math.cos(a+j*2.1),h+.236,pz+.113*Math.sin(a+j*2.1),
        .076,[0xb43325,0xec711a,0xf6b323,0xe48a18][k%4],.82);
    }
  }
  const root=g.build('正门林荫道 · 三头路灯与花坛');
  const objects=new T.InstancedMesh(new T.SphereGeometry(1,10,8),
    new T.MeshStandardMaterial({roughness:.81}),spheres.length);
  spheres.forEach(({x,y,z,r,c,sy,sz},i)=>{
    objects.setMatrixAt(i,new T.Matrix4().makeScale(r,r*sy,r*sz).setPosition(x,y,z));
    objects.setColorAt(i,new T.Color(c));
  });
  objects.castShadow=objects.receiveShadow=true;
  root.add(objects);
  return root;
}
