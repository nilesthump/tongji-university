// Walk-scale replacements of the named GLB silhouettes. Each local +Z faces
// the front. Footprints follow the existing collision polygons in walk/*.json.
// References for estimated details, all graphics drawn locally
// https://study.tongji.edu.cn/info/1082/2882.htm
// https://photo.tongji.edu.cn/zt/jzkyd.htm
// https://jjc.tongji.edu.cn/tsjz/jdxq/jdxqtsg.htm
// https://news.tongji.edu.cn/info/1003/77435.htm
// https://www.maschinenbau.tu-darmstadt.de/studieren/international_1/outgoer/dd_tongji_shanghai.en.jsp
import * as T from './three.module.js';
import {Draw} from './geo.js';
import {frieze,glazing,inscription,randomStream} from './landmark-skins.js';

const pi=Math.PI, sides=[-1,1], stone=0xd5d0c6,lead=0x47535c;

// Uniform local façade axes, also used on the four diagonal tower elevations.
function face(g,cx,cz,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const X=(x,z)=>cx+c*x+s*z,Z=(x,z)=>cz-s*x+c*z;
  return {
    box(x,y,z,w,h,d,m){g.box(X(x,z),y,Z(x,z),w,h,d,m,yaw)},
    sign(x,y,z,w,h,...a){g.sign(X(x,z),y,Z(x,z),w,h,yaw,...a)},
    panel(x,y,z,w,h,...a){g.panel(X(x,z),y,Z(x,z),w,h,yaw,...a)},
    panes(x,y,z,w,h,cols,rows,kind='door',pw=512,ph=512){
      this.panel(x,y,z,w,h,'lm-'+kind+'-'+cols+'-'+rows,glazing(cols,rows,kind),pw,ph);
    }
  };
}

function sipingGate(){
  const g=new Draw(),scale=2.94,half=4.1*scale;
  // Granite plinths, recessed open joints and ashlar courses on the piers.
  function pier(x,z,w,d){
    g.box(x,3.74,z,w-.07,7.48,d-.07,0x888681);
    g.box(x,.59,z,w,1.18,d,'marble');
    g.box(x,1.18,z,w+.03,.07,d+.03,0x9b9a94);
    for(let i=0;i<6;i++){
      g.box(x,1.743+i*1.05,z,w,1.024,d,'stone');
    }
    g.box(x,7.29,z,w+.14,.21,d+.14,stone);
    if(w>3){
      for(const side of sides){
        for(let j=-1;j<=1;j++)g.box(x+j*w/4,4.26,z+side*d/2,.022,6.08,.009,0x928d84);
        for(let j=-2;j<=2;j++)g.box(x+side*w/2,4.26,z+j*d/6,.009,6.08,.022,0x928d84);
      }
    }
  }
  for(const side of sides){
    pier(side*half,0,2.5*scale,3.4*scale);
    for(const back of sides) pier(side*2.25*scale,back*1.45*scale,.42*scale,.42*scale);
    // Arcades: connect adjacent centres so that each coping course follows
    // the quadratic sweep of the original pillars even at the outer edges.
    const col=j=>[side*(5.65+1.64*j)*scale,(-.4-3.6*(j/5)**2)*scale];
    for(let j=0;j<6;j++){
      const [x,z]=col(j);
      g.box(x,2.98,z,1.44,5.96,1.44,'brick');
      g.box(x,.36,z,1.46,.72,1.46,0xa39386);
      g.box(x,5.76,z,1.61,.22,1.61,0x994e3d);
      if(j===5)continue;
      const [u,v]=col(j+1),yaw=Math.atan2(z-v,u-x);
      const span=Math.hypot(x-u,z-v)+(j===0||j===4?1.74:.31);
      const k=j===0?-.14:j===4?.14:0;
      const mx=(x+u)/2+(u-x)*k,mz=(z+v)/2+(v-z)*k;
      g.box(mx,6.26,mz,span,.84,2.26,'brick',yaw);
      g.box(mx,6.74,mz,span,.14,2.44,0xc89c87,yaw);
      g.box(mx,5.83,mz,span,.14,2.37,0x8c594b,yaw);
    }
  }
  g.box(0,8.52,0,32.05,2.35,10.88,'concrete');
  g.box(0,7.37,0,32.22,.16,11,0xbbb5aa);
  g.box(0,9.72,0,32.83,.23,11.8,'stone');
  g.box(0,10,0,33.99,.4,12.29,stone);
  g.box(0,10.21,0,34,.09,12.3,0x817e74);
  g.box(0,10.47,0,29.5,.44,9.6,'stone');
  g.box(0,10.72,0,29.73,.09,9.82,0x79766e);
  for(const dir of [0,pi]){
    const f=face(g,0,0,dir);
    f.box(0,8.45,5.453,13.24,1.96,.055,0xb4b1aa);
    f.panel(0,8.48,5.512,10.45,1.86,'lm-gate-script',inscription(false),1472,264);
    for(let i=-8;i<=8;i++)f.box(i*1.87,10,6.148,.021,.396,.01,0x807c72);
    for(const sign of sides){
      const x=sign*11.42;
      f.box(sign*6.615,8.5,5.44,1.28,2.3,.31,'stone');
      f.box(x,8.5,5.458,7.23,1.96,.09,0x968f85);
      f.panel(x,8.5,5.518,7.1,1.79,'lm-gate-relief',frieze,768,200);
      for(const edge of sides){
        f.box(x,8.5+edge*.957,5.53,7.46,.12,.17,stone);
        f.box(x+edge*3.68,8.5,5.53,.12,2,.17,stone);
      }
      for(const xx of [6.62,12.36]){
        f.box(sign*xx,10.48,5.39,.15,.09,1.02,lead);
        f.box(sign*xx,10.65,5.84,.37,.29,.21,lead);
        f.box(sign*xx,10.59,5.956,.27,.12,.03,0xefedde);
      }
    }
    for(let i=-2;i<=2;i++){
      f.box(i*2.45,7.321,3.95,.54,.07,.31,lead);
      f.box(i*2.45,7.28,3.95,.41,.03,.24,'light');
    }
  }
  return g.build('四平路正门 · 石材与题字');
}

// Paired framed glass doors with stainless pulls, header transom and sill.
function entrances(f,z,y,count,width){
  const w=width/count;
  f.box(0,y+1.68,z-.05,width,3.36,.15,lead);
  f.panes(0,y+1.7,z+.04,width-.1,3.28,count*2,1,'entrance',1024,336);
  for(let i=0;i<=count;i++)f.box(-width/2+i*w,y+1.68,z+.12,.112,3.35,.17,'aluminum');
  for(const level of [.08,2.53,3.32])f.box(0,y+level,z+.12,width,.106,.17,'aluminum');
  for(let i=0;i<count;i++){
    const x=(i+.5)*w-width/2;
    f.box(x,y+1.68,z+.095,.056,3.3,.13,0x9caaaf);
    for(const side of sides){
      const u=x+side*.125;
      f.box(u,y+1.28,z+.27,.041,1.11,.049,'aluminum');
      for(const dy of [-.4,.4])f.box(u,y+1.28+dy,z+.2,.045,.047,.13,0x929fa2);
    }
  }
}

function sipingLibrary(){
  const g=new Draw(), W=91.14,D=63.504;
  g.box(0,4.4,0,W,8.8,D,'brick');
  g.box(0,9.01,0,W+1.76,.53,D+1.76,0x7e7974);
  g.box(0,8.8,0,W+2,.19,D+2,0xe3d6c4);
  g.box(0,9.31,0,W+1.84,.13,D+1.84,0xb3a79b);
  const terracotta=0xc97f62;
  for(let side=0;side<4;side++){
    const f=face(g,0,0,side*pi/2),count=side%2?20:28;
    const b=(side%2?W:D)/2,size=(side%2?D:W)-5.5,pitch=size/count;
    for(let n=0;n<=count;n++){
      const x=(n-count/2)*pitch;
      if(side===0&&Math.abs(x)<8.7)continue;
      f.box(x,4.36,b+.33,.702,8.72,.94,'brick');
      f.box(x,4.46,b+.812,.55,8.4,.08,terracotta);
      f.box(x,.37,b+.45,.76,.74,.85,0x9b8277);
    }
    const chunks=side===0?[-1,1]:[0];
    for(const k of chunks){
      const n=k===0?count:11;
      const x=k*(size/2-n*pitch/2);
      f.panes(x,4.56,b+.021,n*pitch,7.8,n*2,2,'podium',1536,360);
      f.box(x,4.29,b+.144,n*pitch,1.56,.22,0xd8cabb);
      for(const y of [.69,3.52,5.06,8.46])f.box(x,y,b+.192,n*pitch,.099,.29,0x635750);
    }
  }
  // The approach has seven shallow risers. Raised lips stay inside its footprint.
  const f=face(g,0,0,0);
  for(let i=0;i<7;i++){
    const front=37.926-i*.336,back=34.45,h=(i+1)*.157;
    f.box(0,h/2,(front+back)/2,17.93,h,front-back,'concrete');
    f.box(0,h-.018,front,17.94,.041,.052,0xd8cdc1);
  }
  f.box(0,4.56,33.18,16.46,7.07,4.1,0x605a54);
  f.panes(0,6.7,35.249,16.37,3.58,15,1,'foyer',1240,288);
  f.box(0,4.81,35.49,16.6,1.36,.61,0xdfd2c1);
  f.sign(0,4.81,35.817,4.05,1.24,'图 书 馆','transparent','#812e24');
  entrances(f,35.31,1.094,6,16.33);
  f.box(0,8.83,34.68,19.11,.47,7.79,'stone');
  f.box(0,9.145,34.68,19.4,.16,7.99,0x77716c);
  for(const x of [-8.43,-2.81,2.81,8.43]){
    f.box(x,4.83,35.445,.49,7.56,.78,'brick');
    f.box(x,4.83,35.849,.38,7.55,.07,terracotta);
    f.box(x,1.37,35.48,.543,.55,.88,0x968a7b);
  }
  // Glazed atrium visible between a pair of chamfered corner towers.
  g.box(0,24.8,.88,14.406,31,17.05,'blueglass');
  for(const yaw of [0,pi]){
    const atrium=face(g,0,.88,yaw);
    atrium.panes(0,24.8,8.54,14.39,31,9,8,'atrium',420,840);
    for(let i=-4;i<=4;i++)atrium.box(0,24.8+i*3.86,8.75,14.61,.27,.52,0xb6ac9e);
  }
  for(const side of sides){
    const x=side*6.57*2.94,z=1.4*2.94,w=9.84*2.94;
    const block=(y,width,height,m)=>g.box(x,y,z,width,height,width,m,pi/4);
    block(10.55,21.17,2.5,0x857d74);
    block(26.3,w,30.4,0xe3baaa);
    block(41.67,w+.23,.34,0x8d7a72);
    block(43.965,10.76,4.25,0xebccbc);
    block(46.28,11.55,.38,0xc2a393);
    block(46.68,7.53,.42,0x887a76);
    for(let j=0;j<4;j++){
      const a=face(g,x,z,pi/4+j*pi/2),b=w/2,span=w-3.68;
      // Eight storeys, seven deep bays with paired lights on each face.
      a.panes(0,26.3,b+.022,span,30.4,14,8,'siping',896,1024);
      for(let i=0;i<=7;i++){
        const u=(i/7-.5)*span;
        a.box(u,26.3,b+.17,.66,30.56,.41,0xe3bcaa);
        a.box(u,41.45,b+.16,.69,.55,.53,0xe8c6b4);
      }
      for(let i=0;i<=8;i++){
        const y=11.1+i*3.8;
        a.box(0,y,b+.08,span,i===0||i===8?1.08:1.61,.12,0xe8c3b0);
        if(i>0)a.box(0,y-.795,b+.13,span,.087,.19,0xab8078);
      }
      for(const k of sides){
        a.box(k*(b-.95),26.3,b+.21,1.86,30.84,.49,0xe3bfb0);
        a.box(k*(b-1.68),42.19,b+.28,.095,1.6,.1,'aluminum');
      }
    }
  }
  return g.build('四平路图书馆 · 双塔与三跨入口');
}

function jiadingLibrary(){
  const g=new Draw(),W=50.4,D=52.2;
  g.box(0,32.3,0,W,64.6,D,0x303f57);
  g.box(0,64.72,0,W+.72,.24,D+.72,0xb1bcc3);
  g.box(0,64.9,0,W-.72,.12,D-.72,0x647984);
  g.box(1.8,65.03,-7.2,27,.14,14.4,0x9ab5b0);
  g.box(14.4,65.03,16.2,14.4,.14,12.6,0x85a479);
  for(let i=0;i<4;i++){
    const f=face(g,0,0,i*pi/2),b=(i%2?W:D)/2,w=i%2?D:W;
    f.panes(0,32.36,b+.027,w,64.35,48,12,'jiading',1260,1500);
    // Slab edges behind the shading screen, then the deep vertical fins.
    for(let j=0;j<=12;j++){
      const y=.23+j*5.34;
      f.box(0,y,b+.074,w+.15,.28,.126,0x728699);
      if(j%4===0)f.box(0,y+.16,b+.195,w+.12,.126,.26,0xb8c6ce);
    }
    for(let j=-24;j<=24;j++){
      const x=w*j/48,full=j%3===0,accent=j%12===0;
      const h=i===0&&Math.abs(x)<12.6?57.45:64.34;
      f.box(x,64.57-h/2,b+(full?.286:.165),accent?.254:full?.158:.078,h,
        full?.52:.274,accent?0xb4bfc7:full?0x72899d:0x596f89);
      if(accent)f.box(x,64.57-h/2,b+.565,.105,h,.045,0xd3d7d6);
    }
    // Pale vertical end walls frame the finer blue curtain wall.
    for(const k of sides){
      const width=i%2?3.72:1.62,x=k*(w-width)/2;
      f.box(x,32.57,b+.47,width,64.03,.23,0xbfc2be);
      for(let j=0;j<12;j++)f.box(x,5.54+j*5.34,b+.59,width,.028,.024,0x808789);
      f.box(k*(w/2-width),32.57,b+.41,.15,64.03,.38,0xedede7);
    }
  }
  const f=face(g,0,0,0);
  // Open-sided cantilever at the entrance; no extra obstacles in the plaza.
  f.box(0,6.63,30.6,25.2,.66,9,0xacb7bf);
  f.box(0,6.87,30.6,25.35,.139,9.11,'aluminum');
  f.box(0,6.32,30.6,25.3,.115,9.09,0x6b777c);
  for(let j=-9;j<=9;j++){
    f.box(j*1.32,6.24,30.6,.077,.12,8.98,0x909ea6);
    if(j%3===0)f.box(j*1.32+.66,6.236,30.6,.13,.091,4.79,'light');
  }
  f.box(0,4.77,26.31,25.08,2.85,.21,0x394e60);
  f.sign(0,4.98,26.44,8.93,1.36,'同 济 大 学 图 书 馆','transparent','#f6efde');
  f.sign(0,4.03,26.44,8.07,.524,'T O N G J I   U N I V E R S I T Y   L I B R A R Y','transparent','#e2e6e3');
  entrances(f,26.21,.102,8,24.87);
  return g.build('嘉定图书馆 · 遮阳翼与玻璃幕墙');
}

function sandstone(){
  const c=document.createElement('canvas');c.width=768;c.height=480;
  const ctx=c.getContext('2d'),r=randomStream(178);
  const img=ctx.createImageData(c.width,c.height),a=img.data;
  const grid=Float32Array.from({length:65536},()=>r()-.5);
  function noise(x,y){
    const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy;
    const j=(ix+iy*256)&65535;
    return (grid[j]*(1-u)+grid[(j+1)&65535]*u)*(1-v)
      +(grid[(j+256)&65535]*(1-u)+grid[(j+257)&65535]*u)*v;
  }
  for(let y=0,i=0;y<c.height;y++)for(let x=0;x<c.width;x++,i+=4){
    const u=x-.42*y+36*noise(x/72,y/75);
    const ore=noise(u/85,y/105),grit=noise(x/5,y/4),line=noise(u/22,y/56);
    const q=ore*131+line*75+grit*48+(r()-.5)*36+(Math.abs(line+ore*.5)<.027?19:0);
    a[i]=200+q;a[i+1]=137+q;a[i+2]=76+q*1.11;a[i+3]=255;
  }
  ctx.putImageData(img,0,0);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return t;
}

// Irregular contour rings. The front face is dressed flat only beneath
// the inscription. Side facets and weathered fracture edges are true geometry.
function carvedRock(){
  const contour=[
    [-3.64,1.05],[-3.93,1.39],[-4.06,1.82],[-3.53,3.16],[-3.23,3.62],
    [-2.97,4.62],[-2.19,5.4],[-1.57,5.32],[-1.04,5.09],[-.11,5.05],
    [.91,4.91],[1.53,4.7],[2.26,4.65],[3.5,4.26],[3.91,3.26],
    [3.96,2.66],[3.28,2.13],[2.58,1.64],[1.75,.92],[.46,.91],[-.78,1.04],
    [-1.91,1.16],[-2.32,.96]
  ];
  const r=randomStream(760),pos=[],uv=[];
  const rings=[[.08,-1.46],[.71,-1.2],[.96,-.62],[1,.46],[.93,1.12],[.78,1.55],[.09,1.56]].map(([k,z])=>
    contour.map(([x,y])=>[x*k+(r()-.5)*.19,2.98+(y-2.98)*k+(r()-.5)*.12,z+(r()-.5)*(k<.9?.129:.72)]));
  function tri(...points){
    for(const p of points){
      pos.push(...p);
      uv.push(.5+(p[0]+p[2]*.4)/10,.5+(p[1]-2.9+p[2]*.17)/6);
    }
  }
  for(let i=0;i<contour.length;i++){
    const j=(i+1)%contour.length;
    for(let a=1;a<rings.length;a++){
      const b=rings[a-1],c=rings[a];
      tri(b[i],c[i],c[j]);tri(b[i],c[j],b[j]);
    }
    tri(rings[0][i],rings[0][j],[0,3,-1.6]);
    tri(rings[6][j],rings[6][i],[0,3,1.59]);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));
  geom.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));
  geom.computeVertexNormals();
  const mesh=new T.Mesh(geom,new T.MeshStandardMaterial({map:sandstone(),roughness:.96,side:T.DoubleSide}));
  mesh.name='校名石 · 黄褐色天然石面';mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

function coloured(name,pos,colors){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));
  geo.setAttribute('color',new T.BufferAttribute(new Float32Array(colors),3));
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.name=name;mesh.receiveShadow=true;
  return mesh;
}

// Two concentric courses of radial wedges with bevelled coping stones.
function planter(){
  const pos=[],colors=[],step=pi/24;
  function wedge(a,section,color){
    const rgb=new T.Color(color).toArray();
    const point=([rad,y],angle)=>[rad*Math.sin(angle),y,rad*Math.cos(angle)];
    const start=section.map(p=>point(p,a+.0009));
    const end=section.map(p=>point(p,a+step-.0009));
    function tri(x,y,z){
      pos.push(...x,...y,...z);colors.push(...rgb,...rgb,...rgb);
    }
    for(let i=0;i<section.length;i++){
      const j=(i+1)%section.length;
      tri(start[i],end[i],end[j]);tri(start[i],end[j],start[j]);
      if(i>1){
        tri(start[0],start[i],start[i-1]);tri(end[0],end[i-1],end[i]);
      }
    }
  }
  for(let i=0;i<48;i++){
    const a=step*(i-.5),b=a+step/2;
    wedge(a,[[8.77,.01],[9.68,.01],[9.68,.38],[8.77,.38]],i%3===0?0x807870:0x736c67);
    wedge(a,[[8.55,.38],[9.72,.38],[9.72,.447],[9.7,.467],[8.55,.467]],i%2===0?0xb9b3a9:0xb6afa5);
    wedge(b,[[7.97,.31],[8.76,.31],[8.76,.75],[7.97,.75]],i%2===0?0x73685e:0x6b6057);
    wedge(b,[[7.95,.75],[8.81,.75],[8.81,.81],[8.79,.83],[7.95,.83]],0xafa294);
  }
  return coloured('校名石 · 花坛石材压顶',pos,colors);
}

// Petals and angled leaf blades packed into one mesh. Each cluster grows
// from the sloped soil surface and has a slightly different crown height.
function flowerBed(software){
  const r=randomStream(1284),pos=[],colors=[];
  const palette=[0x38501a,0x628128,0x6e9227,0x9ca839,0xcb2949,0xfd8578,0xe74553,0xb31b34,0xf06d64]
    .map(v=>new T.Color(v).toArray());
  function tri(a,b,c,t){
    pos.push(...a,...b,...c);
    const rgb=palette[t];colors.push(...rgb,...rgb,...rgb);
  }
  for(let i=0,n=software?640:1440;i<n;i++){
    const a=i*2.399963,rad=5.23+r()*2.69,x=Math.sin(a)*rad,z=Math.cos(a)*rad;
    const y=1.09-.065*(rad-3.5),h=.11+r()*.19;
    const root=[x,y-.05,z],centre=[x,y+h,z];
    for(let j=0;j<6;j++){
      const b=a+j*pi/3,u=Math.sin(b),v=Math.cos(b);
      const l=.13+r()*.13,k=.048+r()*.061;
      const tip=[x+u*l,y+h*(.52+r()*.48),z+v*l];
      tri(root,[x+v*k,y+h*.44,z-u*k],tip,j%3);
      tri(root,tip,[x-v*k,y+h*.4,z+u*k],j%3+1);
    }
    const tint=r()<.28?5:i%2?4:7;
    for(let j=0;j<6;j++){
      const b=a+j*pi/3,u=Math.sin(b),v=Math.cos(b);
      const l=.052+r()*.035,k=l*.58;
      tri(centre,[x+l*u+v*k,y+h+.055,z+l*v-u*k],[x+l*u-v*k,y+h+.03,z+l*v+u*k],tint+j%2);
    }
  }
  return coloured('校名石 · 花境',pos,colors);
}

function jiadingStone(software){
  const g=new Draw();
  g.box(0,3.31,1.525,5.58,1.45,.28,0xbd8a51);
  g.box(0,3.31,1.67,5.32,1.25,.044,0xf4d195);
  g.box(0,3.918,1.702,5.32,.061,.04,0x815734);
  g.box(0,2.72,1.7,5.32,.055,.04,0xffe4ac);
  g.panel(0,3.313,1.713,5.08,1.16,0,'lm-jiading-script',inscription(true),1084,250);
  const root=g.build('嘉定校名石 · 环形花坛');
  for(const [rad1,rad2,y,h,color] of [[8.96,9.05,.18,.36,0x655d52],[7.96,8.32,.51,.5,0x554838],
    [7.96,8.15,.771,.147,0x425023],[3.5,8.03,.95,.29,0x6c8436]]){
    const disc=new T.Mesh(new T.CylinderGeometry(rad1,rad2,h,48),new T.MeshStandardMaterial({color}));
    disc.position.y=y;disc.receiveShadow=true;root.add(disc);
  }
  root.add(carvedRock(),planter(),flowerBed(software));
  return root;
}

export function installLandmarks(scene,world,objects,software=false){
  const sites=world.campus==='siping'?[
    ['四平路正门',342.51,-240.49,90,sipingGate],
    ['四平路校区图书馆',84.966,-239.61,90,sipingLibrary]
  ]:[
    ['校名石',-115.2,240.3,-38,jiadingStone],
    ['嘉定校区图书馆',-153,-215.1,56,jiadingLibrary]
  ];
  const targets=sites.map(([name,x,z,yaw,build])=>({base:objects.get(name),x,z,yaw,build}));
  return p=>{
    for(const t of targets){
      const radius=(software?(p.floor>0?91:159):265)+(t.detail?.visible?13:0);
      const near=(p.x-t.x)**2+(p.z-t.z)**2<radius**2;
      if(near&&!t.detail){
        t.detail=t.build(software);
        t.detail.position.set(t.x,0,t.z);
        t.detail.rotation.y=t.yaw*pi/180;
        scene.add(t.detail);
      }
      if(t.detail)t.detail.visible=near;
      if(t.base)t.base.visible=!near;
    }
  };
}
