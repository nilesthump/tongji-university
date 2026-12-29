import {Draw} from './geo.js';
import {furnish} from './furniture.js';

const PI=Math.PI, wall=0xf6f3e8, sill=0xd5d5cc, frame=0x536260, trim=0x97b0a8, line=0x506d6a;
export const BASE=.14, CORE=5.85, HALL=1.62, START=1.72, FLIGHT=3.63, LAND=START+FLIGHT;
const stone=0xdddbca;
const hallColor={'安楼':0x85c9c6,'博楼':0xeed17f,'诚楼':0xa4ce95,'复楼':0x8ab5d5,'广楼':0xe9ac79};
export const mid=(s,fl=0)=>BASE+s.rise*fl;
export function layout(s,campus,index){
  const a=s.angle*PI/180;
  const n=4;
  Object.assign(s,{campus,index,c:Math.cos(a),s:Math.sin(a),a,n,hw:s.w/2,hd:s.d/2,
    rise:Math.min(4.4,(s.h-.3)/n),rooms:[],cores:s.w>=42?[-1,1]:[1]});
  s.halfLobby=s.w>=42?3.65:2.25;
  s.lobby=s.w>=42?0:-s.hw+s.halfLobby+.2;
  const lo=s.lobby-s.halfLobby, hi=s.lobby+s.halfLobby;
  const bands=s.w>=42?[[-s.hw+CORE,lo],[hi,s.hw-CORE]]:[[hi,s.hw-CORE]];
  s.bands=bands;
  const ideal=campus==='siping'?12.1:12.9;
  let number=0;
  for(const [left,right] of bands){
    const count=Math.max(1,Math.min(Math.round((right-left)/ideal),Math.floor((right-left)/9.75)));
    const step=(right-left)/count;
    for(let i=0;i<count;i++)for(const side of [-1,1]){
      const x=left+step*(i+.5), z=side*((s.hd-.23+HALL+.09)/2);
      const w=step-.18, d=s.hd-.23-HALL-.09;
      const room={x,z,w,d,side,h:s.rise-.225,idx:number++,campus};
      s.rooms.push(room);
    }
  }
  s.demo=s.rooms.filter(r=>r.side===-1).sort((a,b)=>Math.abs(a.x-s.lobby)-Math.abs(b.x-s.lobby))[0];
  return s;
}
export function roomCode(r,f){return 'M'+(f+1)+String(r.idx+1).padStart(2,'0')}
export function inRoom(s,x,z){return s.rooms.find(r=>Math.abs(x-r.x)<r.w/2+.08&&Math.abs(z-r.z)<r.d/2+.08)}
export function door(r,x){return Math.abs(Math.abs(x-r.x)-(r.w/2-1.2))<.675}
export const stairSide=(s,x)=>s.cores.includes(Math.sign(x))&&Math.abs(x)>=s.hw-CORE;
export function floorIndex(s,y){return Math.max(0,Math.min(s.n-1,Math.round((y-BASE)/s.rise)))}

function facade(g,s,f){
  const y=f*s.rise,H=s.rise, W=s.w,D=s.d, L=s.halfLobby;
  const sp=s.campus==='siping',col=sp?'brick':0xe4e6e5;
  for(const side of [-1,1]){
    const z=side*(s.hd-.115);
    for(const r of s.rooms.filter(r=>r.side===side)){
      const w=r.w+.18,x=r.x;
      g.box(x,y+.455,z,w,.91,.23,col);
      g.box(x,y+H-.303,z,w,.606,.23,col);
      g.box(x,y+.924,z,w,.066,.295,sill);
      g.box(x,y+.47,z-side*.12,w,.87,.034,wall);
      g.box(x,y+H-.396,z-side*.12,w,.36,.034,wall);
      // Three individual bays, each with a lower sash and a transom.
      const bays=Math.max(2,Math.round(w/3.72)),unit=w/bays;
      for(let i=0;i<bays;i++){
        const xx=x-w/2+unit*(i+.5), wh=H-1.516, wy=y+.91+wh/2;
        for(const dir of [-1,1]){
          g.box(xx+dir*(unit/2-.165),wy,z,.33,wh,.23,col);
          g.box(xx+dir*(unit/2-.165),wy,z-side*.121,.33,wh,.029,wall);
        }
        const sw=unit-.66;
        g.box(xx,wy,z,sw,wh,.012,'glass');
        for(const j of [-.5,0,.5])g.box(xx+j*sw,wy,z,.068,wh,.104,frame);
        for(const yy of [y+.96,y+H-1.13,y+H-.65])g.box(xx,yy,z,sw,.065,.10,frame);
      }
    }
    for(const end of s.cores){
      const x=end*(s.hw-CORE/2);
      g.box(x,y+H*.5,z,CORE,H,.23,col);
      for(let i=0;i<6;i++) g.box(x+(i-2.5)*.76,y+H*.52,z+side*.131,.42,H*.59,.047,frame);
      g.box(x,y+H-.12,z+side*.21,CORE,.24,.45,stone);
    }
    const opening=f===0?1.74:0;
    if(!f){
      for(const dir of [-1,1]){
        const dx=s.lobby+dir*(L+opening)/2;
        g.box(dx,1.43,z,L-opening,2.86,.23,stone);
        g.box(s.lobby+dir*1.77,1.46,z,.13,2.92,.32,frame);
        g.box(s.lobby+dir*(L-.22),H*.5,z+side*.16,.45,H,.55,stone);
      }
      g.box(s.lobby,3.03,z+side*1.00,L*2+.55,.28,2.58,stone);
      g.box(s.lobby,3.01,z+side*2.3,L*2+.55,.29,.087,frame);
      g.box(s.lobby,2.60,z,L*2,.47,.28,frame);
      g.sign(s.lobby,2.591,z+side*.16,Math.min(3.58,L*1.8),.384,side===1?0:PI,s.name,'#285550','#fdf7e8');
      g.box(s.lobby,.001,side*(s.hd+.83),2*L,.028,1.68,0xbdbeb6);
      g.box(s.lobby,-.067,side*(s.hd+1.86),2*L+.35,.096,.43,stone);
    }else g.box(s.lobby,y+.39,z,2*L,.78,.25,stone);
    const low=f?y+.78:y+3.17;
    if(low<y+H-.15){
      const hh=y+H-.15-low;
      g.box(s.lobby,low+hh*.5,z,2*L,hh,.012,'glass');
      for(let i=-4;i<=4;i++)g.box(s.lobby+i*L/4,low+hh*.5,z,.085,hh,.15,frame);
      for(const q of [0,.65,1])g.box(s.lobby,low+hh*q,z,2*L,.083,.17,frame);
      g.box(s.lobby,y+H-.075,z,2*L,.15,.26,stone);
    }
    g.box(side*(s.hw-.109),y+H/2,0,.218,H,D,col);
    g.box(side*(s.hw-.23),y+H/2,0,.026,H,D,wall);
    g.box(0,y+H-.092,side*(s.hd+.04),W,.18,.20,sp?0xdbc5a9:0xc8cfce);
  }
}

function slab(g,s,f) {
  const y=f*s.rise;
  if(!f||f===s.n){
    g.box(0,y-.11,0,s.w,.22,s.d,f===0?0xd5d0bf:0xd5d8d2);
  }else{
    const left=s.cores.includes(-1)?-s.hw+CORE:-s.hw;
    const right=s.hw-CORE;
    g.box((left+right)/2,y-.11,0,right-left,.22,s.d,wall);
    for(const end of s.cores){
      g.box(end*(s.hw-CORE/2),y-.11,(s.hd-START)/2,CORE,.22,s.hd+START,wall);
    }
  }
}
function stairs(g,s,f,end){
  const y=f*s.rise,inner=s.hw-CORE;
  const rail=0x44615f;
  const X=v=>end*(inner+v);
  // Glass-block stairwell wall and entry from the floor landing.
  g.box(X(.06),y+s.rise/2,(-s.hd-START)*.5,.12,s.rise,s.hd-START,sill);
  g.box(X(CORE/2),y+1.17,START,CORE,2.34,.16,wall);
  g.box(X(CORE/2),y+.48,START-.089,CORE,.96,.03,trim);
  g.sign(X(CORE/2),y+1.68,START-.11,1.2,.51,PI,(f+1)+' F   /   楼梯','#215652','#f6fcfa');
  if(f===s.n-1){
    g.box(X(1.54),y+.52,-START,2.8,1.04,.115,rail);
    return;
  }
  const count=Math.ceil(s.rise/.36), rise=s.rise/(2*count), tread=FLIGHT/count;
  for(let q=0;q<2;q++){
    const cx=q?4.31:1.54;
    const startZ=q?-LAND:-START;
    const dir=q?1:-1;
    const y0=y+q*s.rise/2;
    for(let k=0;k<count;k++){
      const height=y0+rise*(k+1),z=startZ+dir*tread*(k+.5);
      g.box(X(cx),height-.106,z,2.69,.212,tread+.008,0xc6c1b0);
      g.box(X(cx),height-.006,z-dir*(tread/2-.029),2.685,.014,.046,0x707a77);
      if(k%2===0||k===count-1){
        for(const offset of [-1.302,1.302])g.cyl(X(cx+offset),height+.435,z,.029,.88,rail);
      }
    }
    for(const off of [-1.302,1.302]){
      const len=Math.hypot(FLIGHT,s.rise/2);
      g.box(X(cx+off),y0+s.rise/4+.954,-START-FLIGHT/2,.08,.087,len,0x8b5735,0,-dir*Math.atan2(s.rise/2,FLIGHT));
    }
  }
  const landing=s.hd-LAND;
  g.box(X(CORE*.5),y+s.rise/2-.12,-LAND-landing/2,CORE,.24,landing,0xd6d0c0);
  g.box(X(CORE*.5),y+s.rise/2+.49,-LAND-landing+.22,CORE,.95,.045,trim);
}

export function shell(s) {
  const g=new Draw(),sp=s.campus==='siping';
  for(let f=0;f<s.n;f++){
    facade(g,s,f);slab(g,s,f);
    for(const end of s.cores)stairs(g,s,f,end);
  }
  const roof=s.n*s.rise;
  slab(g,s,s.n);
  g.box(0,roof+.18,0,s.w+.91,.43,s.d+1.19,sp?(s.index===0?0x90866c:0x49817f):0xc9d9dc);
  g.box(0,roof+.42,0,s.w,.13,s.d,0x94a5a1);
  if(sp)for(const x of [-s.hw+CORE/2,0,s.hw-CORE/2]){
    g.box(x,roof+.62,0,CORE+1.04,1.22,s.d+.53,0xd2c6b0);
    g.box(x,roof+1.32,0,CORE+1.55,.34,s.d+1.1,s.index===0?0x90866c:0x49817f);
  }
  return g.build(s.name);
}
function passageWall(g,s,r,f){
  const h=s.rise-.22,side=r.side,z=side*(HALL+.01),x=r.x,w=r.w;
  const gap=w/2-1.20;
  const segment=(cx,length)=>{
    g.box(cx,h/2,z,length,h,.16,wall);
    g.box(cx,.493,z-side*.083,length,.986,.015,hallColor[s.name]??(s.campus==='siping'?0xb7cabd:0xc3d6db));
    g.box(cx,.105,z-side*.097,length,.21,.04,line);
    g.box(cx,1.008,z-side*.094,length,.036,.032,line);
  };
  for(const dir of [-1,1]){
    segment(x+dir*(w/2-.215),.43);
    const dx=x+dir*gap;
    for(const q of [-1,1])g.box(dx+q*.714,1.137,z,.078,2.274,.244,frame);
    g.box(dx,2.303,z,1.501,.083,.243,frame);
    g.box(dx,(h+2.344)/2,z,1.508,h-2.344,.16,wall);
    g.box(dx,.013,z,1.35,.022,.224,sill);
    // Open door leaf is folded flat against the classroom side of the wall.
    const leaf=dx-dir*1.345;
    g.box(leaf,1.12,z+side*.15,1.31,2.24,.072,'oak');
    g.box(leaf,1.64,z+side*.19,.56,.56,.024,0x87adb0);
    g.box(leaf-dir*.532,1.04,z+side*.229,.20,.043,.05,0xc3beb5);
    g.sign(dx,2.608,z-side*.091,.87,.307,side===1?PI:0,roomCode(r,f),'#1e5550','#ffffff');
  }
  segment(x,2*gap-1.493);
  const pane=Math.min(3.3,w-6.4);
  g.box(x,1.756,z-side*.089,pane+.14,.93,.029,0x365451);
  g.box(x,1.756,z-side*.108,pane,.803,.02,0xa1bec3);
  for(const i of [-1,1])g.box(x+i*pane*.166,1.756,z-side*.122,.046,.85,.018,frame);
  g.box(x-w/2-.09,h/2,r.z,.18,h,r.d+.11,wall);
  g.box(x+w/2+.09,h/2,r.z,.18,h,r.d+.11,wall);
  for(const m of [-1,1])g.box(x+m*(w/2-.013),.065,r.z,.03,.13,r.d,0x716e63);
  // Terrazzo floor seams and edge strips.
  for(let k=1;k<w/.9;k++)g.box(x-w/2+k*.9,.005,r.z,.009,.006,r.d,0xbeb9ad);
  for(let k=1;k<r.d/.9;k++)g.box(x,.005,r.z+side*(k*.9-r.d/2),w,.006,.009,0xbeb9ad);
}
export function storey(s,f){
  const g=new Draw(),H=s.rise-.22;
  for(const r of s.rooms)passageWall(g,s,r,f);
  for(const side of [-1,1]){
    g.box(0,.009,side*1.38,s.w,.012,.101,0x587770);
    g.box(0,H-.12,side*1.32,s.w,.148,.128,sill);
  }
  for(const end of s.cores){
    const x=end*(s.hw-CORE/2);
    g.box(x,H*.5,(s.hd+START)/2,CORE,H,s.hd-START,wall);
  }
  for(let x=-s.hw+.86;x<s.hw-.4;x+=.9)g.box(x,.007,0,.008,.01,HALL*2,0xbcb7ad);
  for(let x=-s.hw+2.8;x<s.hw-1;x+=4){
    g.box(x,H-.082,0,1.27,.105,.30,0x6b807c);
    g.box(x,H-.142,0,1.194,.036,.247,'light');
  }
  for(const dir of [-1,1]){
    for(const side of [-1,1]){
      const x=s.lobby+dir*(s.halfLobby-.23);
      const z=side*(s.hd+1.6)*.5;
      g.box(x,H*.5,z,.36,H,.42,sill);
      g.box(x,.55,z,.4,1.1,.455,line);
      const loc=s.lobby+dir*(s.halfLobby-.137);
      if(dir===1){
        g.box(loc,1.68,z,.103,1.3,2.67,frame);
        g.sign(loc-.061,1.68,z,2.51,1.15,-PI/2,'教学公告栏\n校园漫游  ·  '+s.name+'\n'+(f+1)+' 层    自习区','#f3edd7','#155753');
      }else{
        for(const k of [-1,1])g.box(loc+.36,.22,z+k*.91,.44,.44,.084,frame);
        for(let k=0;k<5;k++)g.box(loc+.12+.11*k,.473,z,.097,.068,2.47,'oak');
        g.box(loc+.097,.75,z,.072,.53,2.47,'oak');
        g.block(loc+.33,z,.68,2.5);
      }
    }
    g.sign(s.lobby,H-.495,dir*1.64,2.69,.43,dir===-1?0:PI,
      (s.cores.length>1?'← 楼梯   ':'')+(f+1)+' F   楼梯 →','#175f59','#ffffff');
  }
  const group=g.build(s.name+' · '+(f+1)+'F');
  group.position.y=f*s.rise;
  return {group,blocks:g.blocks};
}
export function contents(s,r,f) {
  const g=new Draw();
  const v=(r.idx+s.index+f)%4;
  furnish(g,{...r,code:roomCode(r,f),variant:v});
  const group=g.build(s.name+' · '+roomCode(r,f));
  group.position.set(r.x,f*s.rise,r.z);
  group.rotation.y=r.side===1?PI:0;
  return {group,blocks:g.blocks,seats:g.seats};
}
