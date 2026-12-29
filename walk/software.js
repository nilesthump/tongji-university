// Canvas 2D fallback for the campus viewer's static opaque geometry and signs.
// All triangles share the same inverse-depth buffer, including textured labels.
import * as T from './three.module.js';

import {daylight} from './lighting.js';
import {projection} from './finishes.js';
const clamp = (x,b) => x < 0 ? 0 : x > b ? b : x;
const srgb = Uint8Array.from({length:4097},(_,i)=>{
  const t=i/4096;
  return Math.round(255*(t<=.0031308?12.92*t:1.055*Math.pow(t,1/2.4)-.055));
});
const channel = x => srgb[clamp(Math.round(x*4096),4096)];
const color = (r,g,b) => 0xff000000 | (b<<16) | (g<<8) | r;
const texCache = new WeakMap();
function textureData(map) {
  const image=map?.image;
  if(!image?.getContext)return null;
  let tex=texCache.get(image);
  if(!tex || tex.version!==map.version){
    const w=image.width,h=image.height;
    const data=image.getContext('2d').getImageData(0,0,w,h).data;
    tex={w,h,pixels:new Uint32Array(data.buffer,data.byteOffset,w*h),version:map.version};
    // Pre-filter fine lettering, wood grain and brick mortar at a distance.
    // Smaller levels share the material's lifetime, not the camera's.
    let level=tex, source=image;
    while(level.w>32 && level.h>16 && typeof document!=='undefined'){
      const w=level.w>>1,h=level.h>>1,surface=document.createElement('canvas');
      surface.width=w; surface.height=h;
      const c=surface.getContext('2d');
      c.drawImage(source,0,0,w,h);
      const data=c.getImageData(0,0,w,h).data;
      level=level.next={w,h,pixels:new Uint32Array(data.buffer,data.byteOffset,w*h)};
      source=surface;
    }
    texCache.set(image,tex);
  }
  return tex;
}

// Vertex layout: screen X,Y, 1/depth, U/depth, V/depth, view X,Y, positive depth.
const stride = 8;
export class SoftwareRenderer {
  constructor(canvas) {
    this.domElement=canvas;
    this.ctx=canvas.getContext('2d',{alpha:false});
    if(!this.ctx)throw Error('Canvas 2D unavailable');
    this.centre=new T.Vector3();
    this.mv=new T.Matrix4();
    this.im=new T.Matrix4();
    this.combined=new T.Matrix4();
    this.sun=new T.Vector3();
    this.up=new T.Vector3();
    this.vertices=new Float64Array(0);
    this.codes=new Uint8Array(0);
    this.setSize(canvas.width||320,canvas.height||180);
  }
  setSize(width,height,still=false) {
    this.still=still;
    const area=still?1800000:320000,limit=still?1920:960;
    const scale=Math.min(1,Math.sqrt(area/(width*height)),limit/width,limit/height);
    const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
    if(w===this.w && h===this.h)return;
    this.w=this.domElement.width=w;
    this.h=this.domElement.height=h;
    this.image=this.ctx.createImageData(w,h);
    this.pixels=new Uint32Array(this.image.data.buffer);
    this.depth=new Float32Array(w*h);
  }
  render(scene,camera,pass=false) {
    this.shadowPass=pass;
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const view=camera.matrixWorldInverse, proj=camera.projectionMatrix;
    this.sun.set(.39,.71,-.68).transformDirection(view);
    this.up.set(0,1,0).transformDirection(view);
    this.cx=this.w/2; this.cy=this.h/2;
    this.fx=this.cx*proj.elements[0]; this.fy=this.cy*proj.elements[5];
    this.near=camera.near; this.far=camera.far;
    this.slopeX=Math.hypot(1,this.cx/this.fx);
    this.slopeY=Math.hypot(1,this.cy/this.fy);
    const bg=scene.background, fog=scene.fog;
    const r=bg?.isColor?channel(bg.r):179,g=bg?.isColor?channel(bg.g):213,b=bg?.isColor?channel(bg.b):235;
    this.fogR=fog?channel(fog.color.r):r;
    this.fogG=fog?channel(fog.color.g):g;
    this.fogB=fog?channel(fog.color.b):b;
    this.fogStart=fog?.near ?? 45;
    this.fogScale=1/((fog?.far ?? this.far)-this.fogStart);
    // Atmospheric horizon, with the elevation computed after pitching the camera.
    for(let row=0;row<this.h;row++){
      const elev=clamp((this.cy-row)/this.fy*camera.matrixWorld.elements[5]-camera.matrixWorld.elements[9],1);
      this.pixels.fill(color(233-118*elev,242-60*elev,245-8*elev),row*this.w,(row+1)*this.w);
    }
    this.depth.fill(1/this.far);
    scene.traverseVisible(obj=>{
      if(pass&&!obj.castShadow)return;
      const m=obj.material;
      if(!obj.isMesh || !m?.visible || !m.color || m.opacity<.15 || !obj.layers.test(camera.layers))return;
      const geom=obj.geometry;
      this.mv.multiplyMatrices(view,obj.matrixWorld);
      if(obj.frustumCulled) {
        const bounded=obj.isInstancedMesh?obj:geom;
        if(!bounded.boundingSphere)bounded.computeBoundingSphere();
        const sphere=bounded.boundingSphere;
        const centre=this.centre.copy(sphere.center).applyMatrix4(this.mv);
        const z=-centre.z, rad=sphere.radius*this.mv.getMaxScaleOnAxis();
        if(z+rad<this.near || z-rad>this.far ||
          Math.abs(centre.x)>z*this.cx/this.fx+rad*this.slopeX ||
          Math.abs(centre.y)>z*this.cy/this.fy+rad*this.slopeY)return;
      }
      this.mat=m;
      this.texture=geom.attributes.uv&&(!pass||m.alphaTest>.1)?textureData(m.map):null;
      this.repeat=!!m.userData.metres;
      this.local=null;
      if(!obj.isInstancedMesh){
        this.geometry(geom,this.mv.elements,null,0);
        return;
      }
      // Draw uses centred unit solids. Test each centre against the four side
      // planes with an enclosing sphere; long walls must survive even edge-on.
      if(!geom.boundingSphere)geom.computeBoundingSphere();
      const radius=geom.boundingSphere.radius, rgb=obj.instanceColor?.array;
      for(let i=0;i<obj.count;i++){
        obj.getMatrixAt(i,this.im);
        const v=this.combined.multiplyMatrices(this.mv,this.im);
        const e=v.elements, z=-e[14], rad=radius*v.getMaxScaleOnAxis();
        if(z+rad<this.near || z-rad>this.far ||
          Math.abs(e[12])>z*this.cx/this.fx+rad*this.slopeX ||
          Math.abs(e[13])>z*this.cy/this.fy+rad*this.slopeY ||
          (z>0 && rad*this.fy<.42*z))continue;
        this.local=this.im.elements;
        this.geometry(geom,e,rgb,i*3);
      }
    });
    if(pass)return;
    if(this.still){
      if(!this.shadow){
        this.shadow=new SoftwareRenderer(document.createElement('canvas'));
        this.shadow.setSize(1152,1152,true);
      }
      daylight(scene,camera,this,this.shadow);
    }
    this.ctx.putImageData(this.image,0,0);
  }

  geometry(geo,e,rgb,start) {
    const mat=this.mat, attr=geo.attributes, pos=attr.position.array, n=attr.position.count;
    let uv=this.texture && attr.uv.array;
    const ids=geo.index?.array, nc=ids?ids.length:n;
    if(uv&&this.local&&this.repeat){
      if(!this.texcoord||this.texcoord.length<2*n)this.texcoord=new Float32Array(n*2);
      const b=this.local,nor=attr.normal.array;
      uv=this.texcoord;
      for(let i=0;i<n;i++){
        const j=i*3,x=pos[j],y=pos[j+1],z=pos[j+2],nx=nor[j],ny=nor[j+1],nz=nor[j+2];
        const [u,v]=projection(b[0]*x+b[4]*y+b[8]*z+b[12],b[1]*x+b[5]*y+b[9]*z+b[13],
          b[2]*x+b[6]*y+b[10]*z+b[14],b[0]*nx+b[4]*ny+b[8]*nz,b[1]*nx+b[5]*ny+b[9]*nz,
          b[2]*nx+b[6]*ny+b[10]*nz,mat.userData.metres);
        uv[2*i]=u;uv[2*i+1]=v;
      }
    }
    if(this.codes.length<n){
      this.codes=new Uint8Array(n);
      this.vertices=new Float64Array((n+2)*stride);
    }
    const p=this.vertices, codes=this.codes, far=this.far, near=this.near;
    const {fx,fy,cx,cy}=this;
    let common=63;
    for(let i=0;i<n;i++) {
      const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2],j=i*stride;
      const a=e[0]*x+e[4]*y+e[8]*z+e[12], b=e[1]*x+e[5]*y+e[9]*z+e[13],
        d=-(e[2]*x+e[6]*y+e[10]*z+e[14]);
      p[j+5]=a; p[j+6]=b; p[j+7]=d;
      const k=d!==0?1/d:0;
      p[j]=cx+a*fx*k; p[j+1]=cy-b*fy*k; p[j+2]=k;
      if(uv){p[j+3]=uv[2*i]*k; p[j+4]=(1-uv[2*i+1])*k}
      codes[i]=(d<near?1:0)|(d>far?2:0)|(a*fx< -cx*d?4:0)|(a*fx>cx*d?8:0)|
        (b*fy< -cy*d?16:0)|(b*fy>cy*d?32:0);
      common &= codes[i];
    }
    if(common)return;
    const att=attr.color, vertex=att?.array, factor=att?.normalized?1/255:1;
    const red=channel(mat.color.r*(rgb?rgb[start]:1));
    const green=channel(mat.color.g*(rgb?rgb[start+1]:1));
    const blue=channel(mat.color.b*(rgb?rgb[start+2]:1));
    const unlit=mat.isMeshBasicMaterial, sun=this.sun, up=this.up;
    for(let i=0;i<nc;i+=3){
      const ia=ids?ids[i]:i, ib=ids?ids[i+1]:i+1, ic=ids?ids[i+2]:i+2;
      if(codes[ia]&codes[ib]&codes[ic])continue;
      let a=ia*stride,b=ib*stride,c=ic*stride;
      if(vertex && !((codes[ia]|codes[ib]|codes[ic])&1) &&
        Math.abs((p[b]-p[a])*(p[c+1]-p[a+1])-(p[c]-p[a])*(p[b+1]-p[a+1]))<.28)continue;
      const ax=p[a+5],ay=p[a+6],az=p[a+7];
      const bx=p[b+5]-ax,by=p[b+6]-ay,bz=p[b+7]-az;
      const tx=p[c+5]-ax,ty=p[c+6]-ay,tz=p[c+7]-az;
      // Stored Z increases forward, so the normal's X/Y change sign.
      const nx=bz*ty-by*tz,ny=bx*tz-bz*tx,nz=bx*ty-by*tx;
      const back=nx*ax+ny*ay-nz*az>0;
      if(back?mat.side===T.FrontSide:mat.side===T.BackSide)continue;
      let light=1;
      if(!unlit){
        const q=(back?-1:1)/Math.sqrt(nx*nx+ny*ny+nz*nz || 1);
        const l=q*(nx*sun.x+ny*sun.y+nz*sun.z);
        const u=q*(nx*up.x+ny*up.y+nz*up.z);
        light=.865+.113*u+.196*Math.max(l,0);
      }
      this.light=light;
      if(!this.texture){
        let r=red,g=green,v=blue;
        if(vertex){
          // Campus GLBs duplicate vertices on colour boundaries.
          const j=ia*att.itemSize;
          r=channel(vertex[j]*factor);g=channel(vertex[j+1]*factor);v=channel(vertex[j+2]*factor);
        }
        const fog=clamp((Math.min(az,p[b+7],p[c+7])-this.fogStart)*this.fogScale,.94);
        const f=(1-fog)*light;
        this.fill=color(Math.min(255,r*f+this.fogR*fog)|0,Math.min(255,g*f+this.fogG*fog)|0,
          Math.min(255,v*f+this.fogB*fog)|0);
      }
      if((codes[ia]|codes[ib]|codes[ic])&1){
        // Rotate the triangle until A is alone on one side of the near plane.
        const i1=codes[ia]&1,i2=codes[ib]&1,i3=codes[ic]&1;
        if(i1===i2){const t=a;a=c;c=b;b=t}
        else if(i1===i3){const t=a;a=b;b=c;c=t}
        const q=n*stride,r=q+stride;
        this.cut(a,b,q,uv);this.cut(a,c,r,uv);
        if(p[a+7]>=near)this.triangle(a,q,r);
        else{this.triangle(q,b,c);this.triangle(q,c,r)}
      }else this.triangle(a,b,c);
    }
  }

  cut(a,b,q,uv){
    const p=this.vertices,k=1/this.near,t=(this.near-p[a+7])/(p[b+7]-p[a+7]);
    p[q]=this.cx+((1-t)*p[a+5]+t*p[b+5])*this.fx*k;
    p[q+1]=this.cy-((1-t)*p[a+6]+t*p[b+6])*this.fy*k;
    p[q+2]=k;
    if(uv){
      const i=a/4,j=b/4;
      p[q+3]=((1-t)*uv[i]+t*uv[j])*k;
      p[q+4]=(1-(1-t)*uv[i+1]-t*uv[j+1])*k;
    }
  }

  triangle(a,b,c){
    const p=this.vertices;
    if(p[a+1]>p[b+1]){const t=a;a=b;b=t}
    if(p[b+1]>p[c+1]){const t=c;c=b;b=t}
    if(p[a+1]>p[b+1]){const t=a;a=b;b=t}
    const x=p[a],y=p[a+1], z=p[a+2], width=this.w;
    const y0=Math.max(0,Math.ceil(y-.5)),y1=Math.min(this.h,Math.ceil(p[c+1]-.5));
    if(y1<=y0)return;
    const bx=p[b]-x,by=p[b+1]-y,cx=p[c]-x,cy=p[c+1]-y;
    const area=bx*cy-by*cx;
    if(Math.abs(area)<.03)return;
    const d=1/area,dzb=p[b+2]-z,dzc=p[c+2]-z;
    const dx=(dzb*cy-dzc*by)*d,dy=(dzc*bx-dzb*cx)*d;
    let texture=this.texture;
    if(texture) {
      let footprint=Math.abs(area)*4.5;
      if(this.repeat){
        const u=p[a+3]/p[a+2],v=p[a+4]/p[a+2];
        const du=p[b+3]/p[b+2]-u,dv=p[b+4]/p[b+2]-v;
        const coverage=Math.abs(du*(p[c+4]/p[c+2]-v)-dv*(p[c+3]/p[c+2]-u));
        footprint*= (this.mat.map?.name==='terrazzo'?.115:.45)/Math.max(.00001,coverage);
      }
      while(texture.next && texture.w*texture.h>footprint)texture=texture.next;
    }
    let ux=0,uy=0,vx=0,vy=0;
    if(texture){
      const ub=p[b+3]-p[a+3],uc=p[c+3]-p[a+3],vb=p[b+4]-p[a+4],vc=p[c+4]-p[a+4];
      ux=(ub*cy-uc*by)*d;uy=(uc*bx-ub*cx)*d;
      vx=(vb*cy-vc*by)*d;vy=(vc*bx-vb*cx)*d;
    }
    const ab=by?bx/by:0,ac=cx/cy,bc=cy===by?0:(cx-bx)/(cy-by);
    const screen=this.pixels,depth=this.depth,fill=this.fill,light=this.light;
    for(let row=y0;row<y1;row++) {
      const sy=row+.5-y;
      const x1=x+sy*ac, x2=sy<by?x+sy*ab:p[b]+(sy-by)*bc;
      const start=Math.max(0,Math.ceil(Math.min(x1,x2)-.5));
      const stop=Math.min(width,Math.ceil(Math.max(x1,x2)-.5));
      if(start>=stop)continue;
      const sx=start+.5-x, end=row*width+stop;
      let i=row*width+start,k=z+sy*dy+sx*dx;
      if(!texture){
        for(;i<end;i++,k+=dx){
          if(k>depth[i]){depth[i]=k;screen[i]=fill}
        }
      }else{
        let u=p[a+3]+sx*ux+sy*uy,v=p[a+4]+sx*vx+sy*vy;
        const {w,h,pixels}=texture;
        for(;i<end;i++,k+=dx,u+=ux,v+=vx) {
          if(k<=depth[i])continue;
          const q=this.repeat?pixels[((v*h/k|0)&(h-1))*w+((u*w/k|0)&(w-1))]:
            pixels[(clamp(v*h/k,h-1)|0)*w+(clamp(u*w/k,w-1)|0)];
          if((q>>>24)<88)continue;
          depth[i]=k;
          screen[i]=light===1?q:color(Math.min(255,(q&255)*light)|0,
            Math.min(255,((q>>>8)&255)*light)|0,Math.min(255,((q>>>16)&255)*light)|0);
        }
      }
    }
  }
}
