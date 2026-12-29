import {Draw} from './geo.js';
import {furnish} from './furniture.js';

const PI=Math.PI, frame=0x536260, line=0x506d6a;
export const BASE=.14, CORE=5.85, HALL=1.62, START=1.72, FLIGHT=3.63, LAND=START+FLIGHT;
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

// The red brick piers, stone base and fretwork follow the university's
// 南北楼 archive. The panel repeat and opening sizes are metric estimates.
// https://photo.tongji.edu.cn/zt/jzkyd/nbl.htm
const steel=0x3b4242, bronze=0x49352a, lintel=0xeee8d7;
const accent=s=>hallColor[s.name]??(s.campus==='siping'?0xb8c9be:0xbbcbd1);
function fret(ctx,w,h){
  const step=w/4;
  // Cast concrete meander. The unpainted part is open to daylight.
  for(const [offset,color,weight] of [[4,'#817969',.166],[0,'#ddcfb7',.142],[-2,'#f3e6cf',.023]]){
    ctx.strokeStyle=color;ctx.lineWidth=step*weight;
    ctx.lineJoin='miter';ctx.lineCap='square';
    for(let j=-1;j<=Math.ceil(h/step);j++)for(let i=0;i<4;i++){
      ctx.save();
      ctx.translate((i+.5)*step+offset,(j+.5)*step+offset);
      if((i+j)%2)ctx.rotate(PI);
      ctx.beginPath();
      for(const [x,y] of [[-.5,-.5],[0,-.5],[0,-.20],[-.235,-.20],[-.235,.16],[.235,.16],[.235,-.20],[.5,-.20]])
        ctx.lineTo(x*step,y*step);
      ctx.stroke();
      ctx.beginPath();ctx.moveTo(-step*.5,-step*.5);ctx.lineTo(-step*.5,step*.5);ctx.stroke();
      ctx.restore();
    }
  }
}
function facade(g,s,f){
  const y=f*s.rise,H=s.rise,sp=s.campus==='siping',col=sp?(f?'brick':lintel):'whiteTile';
  const beam=sp?lintel:0xc4cbcc;
  for(const side of [-1,1]){
    const z=side*(s.hd-.115),out=d=>z+side*d;
    for(const r of s.rooms.filter(r=>r.side===side)){
      const w=r.w+.18,x=r.x;
      g.box(x,y+.455,z,w,.91,.23,col);
      g.box(x,y+H-.303,z,w,.606,.23,col);
      g.box(x,y+.47,out(-.12),w,.87,.034,'plaster');
      g.box(x,y+H-.396,out(-.12),w,.36,.034,'plaster');
      g.box(x,y+.922,out(-.075),w,.05,.26,'marble');
      g.box(x,y+.068,out(-.143),w,.136,.032,0x706c60);
      const bays=Math.max(2,Math.round(w/3.72)),unit=w/bays;
      for(let i=0;i<bays;i++){
        const xx=x-w/2+unit*(i+.5),wh=H-1.516,wy=y+.91+wh/2;
        const sw=unit*(sp?.65:.913),pier=(unit-sw)/2;
        for(const dir of [-1,1]){
          g.box(xx+dir*(unit-pier)/2,wy,z,pier,wh,.23,col);
          g.box(xx+dir*(unit-pier)/2,wy,out(-.12),pier,wh,.029,'plaster');
        }
        if(sp){
          if(f)g.box(xx-unit/2,y+H/2,out(.189),.442,H,.185,'clay');
          g.box(xx,y+.887,out(.095),sw+.158,.077,.317,'concrete');
          g.box(xx,y+H-.561,out(.125),sw+.218,.083,.111,f?'clay':beam);
        }else{
          // Continuous aluminium head and projecting sun blade.
          g.box(xx-unit/2,y+H/2,out(.165),.13,H,.224,0xe1e3e3);
          g.box(xx,y+H-1.113,out(.285),unit,.052,.54,'aluminum');
          g.box(xx,y+H-1.108,out(.554),unit,.102,.044,0x9ca4a4);
        }
        const n=sp?3:4,c=sp?steel:0x63747b;
        g.box(xx,wy,z,sw,wh,.012,'glass');
        for(let j=0;j<=n;j++)g.box(xx+(j/n-.5)*sw,wy,z,.056,wh,.114,c);
        for(const yy of [.958,H-1.22,H-.65])g.box(xx,y+yy,z,sw,.063,.10,c);
        g.box(xx,y+H-1.296,out(-.035),sw,.035,.04,c);
        g.box(xx+sw*(1/n-.5),y+1.53,out(-.082),.037,.175,.056,'aluminum');
        if(sp){
          g.box(xx,y+1.284,z,sw,.045,.098,c);
          g.box(xx,y+.828,out(.174),sw+.085,.055,.119,0xb5aca0);
        }
      }
    }
    for(const end of s.cores){
      const x=end*(s.hw-CORE/2),width=CORE-(sp?1.89:1.23);
      const low=.62,high=H-.425,mid=y+(low+high)/2;
      for(const j of [-1,1])g.box(x+j*(CORE+width)/4,y+H/2,z,(CORE-width)/2,H,.23,col);
      g.box(x,y+low/2,z,width,low,.23,col);
      g.box(x,y+H-.2125,z,width,.425,.23,col);
      g.box(x,mid,z,width,high-low,.02,side<0?'glass':'blueglass');
      for(let i=0;i<=6;i++)g.box(x+(i/6-.5)*width,mid,z,.064,high-low,.153,steel);
      for(const k of [0,.25,.73,1])g.box(x,y+low+k*(high-low),z,width,.065,.155,steel);
      if(!sp)for(let i=0;i<8;i++)g.box(x,mid+(i-3.5)*.375,out(.186),width,.075,.25,'aluminum',0,-side*.3);
      g.box(x,y+.59,out(.128),width+.25,.085,.233,beam);
    }
    entrance(g,s,f,side,z);
    // Side walls with interior liner and rainwater pipe.
    const x=side*(s.hw-.109);
    g.box(x,y+H/2,0,.218,H,s.d-.46,col);
    g.box(side*(s.hw-.23),y+H/2,0,.026,H,s.d-.46,'plaster');
    for(const d of [-1,1]){
      const drain=side*(s.hw+.097),pz=d*(s.hd-.65);
      g.cyl(drain,y+H/2,pz,.071,H,0x7f8a86);
      g.box(drain-side*.035,y+.67,pz,.237,.075,.175,'metal');
    }
    if(sp){
      if(!f){
        for(const [h,r,t] of [[.18,.36,.23],[.397,.083,.186],[.48,.087,.13],[H-.143,.28,.23],[H+.046,.102,.343]]){
          if(h<1)for(const end of [-1,1])g.box(end*(s.hw+t+1.78)/2,y+h,out(.115+t/2),s.hw+t-1.78,r,t,'concrete');
          else g.box(0,y+h,out(.115+t/2),s.w+2*t,r,t,'concrete');
          g.box(side*(s.hw+t/2),y+h,0,t,r,s.d,'concrete');
        }
      }
    }else{
      g.box(0,y+H-.065,out(.16),s.w,.13,.17,0xbfc9c9);
      g.box(0,y+H-.21,out(.115),s.w,.022,.025,0x717e81);
      g.box(side*(s.hw+.018),y+H-.13,0,.068,.26,s.d,beam);
      g.box(side*(s.hw+.023),y+H/2,0,.101,H,1.83,'blueglass');
      for(let j=-2;j<=2;j++)g.box(side*(s.hw+.074),y+H/2,j*.458,.078,H,.059,steel);
    }
  }
}
function entrance(g,s,f,side,z){
  const x=s.lobby,L=s.halfLobby,y=f*s.rise,H=s.rise,sp=s.campus==='siping';
  const out=d=>z+side*d,c=sp?bronze:steel,col=sp?lintel:0xe6e7e5;
  const north=sp&&s.index===0;
  // Paired dark stiles and a small square motif in each upper light.
  // Based on https://english.shyp.gov.cn/ywb/university/20240313/450178.html
  function glazing(cx,width,bottom,top,count){
    const pitch=width/count;
    for(let j=0;j<count;j++){
      const xx=cx+(j+.5-count*.5)*pitch;
      for(const sign of [-1,1]){
        g.box(xx+sign*(pitch/2-.077),(bottom+top)/2,z,.029,top-bottom,.068,c);
        for(const yy of [bottom+.19,top-.217]){
          g.box(xx,yy+sign*.064,z,pitch,.027,.079,c);
          g.box(xx+sign*.066,yy,z,.027,.133,.081,c);
        }
      }
    }
  }
  if(!f){
    for(const dir of [-1,1]){
      const dx=x+dir*(L+1.74)/2,span=L-1.74;
      g.box(dx,1.164,z,span,2.328,.024,'glass');
      g.box(dx,north?.478:.262,z,span,north?.956:.524,.18,north?c:col);
      if(north)glazing(dx,span,.957,2.32,2);
      else g.box(dx,1.39,z,span,.078,.133,c);
      g.box(x+dir*1.77,1.42,z,.13,2.84,.32,c);
      g.box(x+dir*(L-.13),H/2,z,.26,H,.43,sp?'brick':col);
      if(sp){
        g.box(x+dir*(L-.432),1.432,out(1.85),.498,2.864,.54,'brick');
        g.box(x+dir*(L-.432),.184,out(1.85),.619,.368,.67,'concrete');
        g.box(x+dir*(L-.432),2.804,out(1.85),.627,.183,.68,col);
      }else g.box(x+dir*(L-.255),2.82,out(1.22),.124,.163,2.1,'metal');
      // Folded entrance doors with bronze rails, kick plate and pull.
      const ax=x+dir*1.777;
      g.box(ax,1.16,out(-.802),.022,2.32,1.686,'glass');
      if(north){
        g.box(ax,.478,out(-.802),.068,.956,1.605,c);
        for(let k=0;k<4;k++)g.box(ax,1.618,out(-.206-.399*k),.042,1.376,.032,c);
      }
      for(const d of [-1.604,-.804,0])g.box(ax,1.16,out(d),.085,2.32,.075,c);
      for(const h of [.097,1.11,2.283])g.box(ax,h,out(-.8),.097,h<.2?.194:.09,1.68,c);
      g.box(ax-dir*.074,1.134,out(-1.433),.036,.623,.036,'aluminum');
      for(const h of [.844,1.427])g.box(ax-dir*.042,h,out(-1.433),.083,.028,.035,'aluminum');
    }
    g.box(x,2.991,out(1.00),L*2+.62,.286,2.67,col);
    g.box(x,3.079,out(1.05),L*2+.83,.094,2.764,'concrete');
    g.box(x,2.887,out(2.354),L*2+.62,.085,.078,c);
    g.box(x,2.35,z,L*2,.123,.28,c);
    g.box(x,2.987,out(2.44),2.53,.498,.107,c);
    g.sign(x,2.987,out(2.499),2.472,.45,side===1?0:PI,s.name,sp?'#533a2d':'#265969','#fdf7e8');
    g.box(x,.001,side*(s.hd+.83),2*L,.028,1.68,'concrete');
    g.box(x,-.067,side*(s.hd+1.86),2*L+.35,.096,.43,'concrete');
    for(let i=0;i<3;i++)g.box(x,.018,side*(s.hd+1.51+i*.047),2*L,.007,.017,steel);
    if(north)glazing(x,L*2,2.41,H-.15,8);
  }else if(sp)g.box(x,y+.39,z,2*L,.78,.25,col);
  const low=f?sp?.78:0:2.41,hh=H-.15-low;
  g.box(x,y+low+hh*.5,z,2*L,hh,.012,'glass');
  for(let i=-4;i<=4;i++)g.box(x+i*L/4,y+low+hh*.5,z,.075,hh,.151,c);
  for(const q of [0,.24,.76,1])g.box(x,y+low+hh*q,z,2*L,.072,.165,c);
  g.box(x,y+H-.075,z,2*L,.15,.26,col);
  if(sp&&f){
    for(const d of [-1,1]){
      const bx=x+d*(L-1.047);
      // Leave the aperture open behind the screen so daylight reaches the hall.
      for(const v of [.015,.5,.985])g.box(bx,y+H*v,out(.155),1.951,.067,.141,lintel);
      g.panel(bx,y+H/2,out(.234),1.91,H,0,'concrete-fret',fret,400,920);
      for(const b of [-1,1]){
        g.box(bx+b*.98,y+H/2,out(.231),.108,H,.143,lintel);
        g.box(bx+b*1.102,y+H/2,out(.184),.176,H,.271,'brick');
      }
    }
  }
}
function slab(g,s,f){
  const y=f*s.rise;
  const patch=(x,z,w,d)=>{
    g.box(x,y-.11,z,w,.22,d,'plasterCeil');
    g.box(x,y+.004,z,w,.008,d,'terrazzo');
  };
  if(!f||f===s.n)patch(0,0,s.w,s.d);
  else{
    const left=s.cores.includes(-1)?-s.hw+CORE:-s.hw,right=s.hw-CORE;
    patch((left+right)/2,0,right-left,s.d);
    for(const end of s.cores)patch(end*(s.hw-CORE/2),(s.hd-START)/2,CORE,s.hd+START);
  }
}
function stairs(g,s,f,end){
  const y=f*s.rise,inner=s.hw-CORE,H=s.rise,X=v=>end*(inner+v);
  const sp=s.campus==='siping',cap=sp?'walnut':'aluminum',rail=sp?steel:'metal';
  g.box(X(.126),y+H/2,(-s.hd-START)*.5,.106,H,s.hd-START,'plaster');
  g.box(X(CORE/2),y+H/2,START,CORE-.466,H,.16,'plaster');
  g.box(X(CORE/2),y+.522,START-.089,CORE-.466,1.044,.03,accent(s));
  g.box(X(CORE/2),y+.076,START-.105,CORE-.466,.152,.037,line);
  g.box(X(CORE/2),y+1.045,START-.105,CORE-.466,.042,.037,rail);
  g.box(X(CORE/2),y+1.784,START-.124,2.31,.862,.12,steel);
  g.sign(X(CORE/2),y+1.784,START-.19,2.24,.795,PI,(f+1)+' F   /   楼梯\n'+s.name,'#255a54','#f6fcfa');
  // Protect the unused lane at both terminal levels.
  if(!f||f===s.n-1){
    const t=f?1.54:4.31;
    for(let i=-6;i<=6;i++)g.box(X(t+i*.214),y+.52,-START,.038,1.04,.041,rail);
    g.box(X(t),y+1.04,-START,2.72,.079,.087,cap);
    g.box(X(t),y+.131,-START,2.72,.05,.042,rail);
  }
  if(f===s.n-1)return;
  const count=Math.ceil(H/.36),rise=H/(2*count),tread=FLIGHT/count;
  for(let q=0;q<2;q++){
    const cx=q?4.31:1.54,startZ=q?-LAND:-START,dir=q?1:-1,y0=y+q*H/2;
    const len=Math.hypot(FLIGHT,H/2),angle=-dir*Math.atan2(H/2,FLIGHT);
    const stringer=(offset,height,w,h,m)=>g.box(X(cx+offset),y0+H/4+height,-START-FLIGHT/2,w,h,len,m,0,angle);
    stringer(0,-.116,2.692,.213,'concrete');
    const wallPos=q?CORE-.257:.19;
    stringer(wallPos-cx,.592,.021,.916,accent(s));
    stringer(wallPos-cx,1.126,.028,.039,line);
    for(let k=0;k<count;k++){
      const height=y0+rise*(k+1),z=startZ+dir*tread*(k+.5);
      g.box(X(cx),height-.106,z,2.69,.212,tread+.008,'terrazzo');
      g.box(X(cx),height-.016,z-dir*tread/2,2.69,.032,.035,'aluminum');
      for(const off of [.027,.061])g.box(X(cx),height+.002,z-dir*(tread/2-off),2.685,.006,.019,steel);
      for(const off of [-1.302,1.302]){
        if(k%3===0||k===count-1)g.box(X(cx+off),height+.427,z,.039,.871,.039,rail);
      }
    }
    for(const off of [-1.302,1.302]){
      stringer(off,.954,.08,.083,cap);
      for(const h of [.209,.47,.731])stringer(off,h,.025,.025,rail);
      for(const vertex of [0,1])g.box(X(cx+off),y0+vertex*H/2+.464,startZ+vertex*dir*FLIGHT,.059,.957,.059,rail);
    }
  }
  const d=s.hd-LAND,landing=y+H/2,cz=-LAND-d/2;
  g.box(X(CORE/2),landing+.954,-LAND,.227,.083,.082,cap);
  g.box(X(CORE*.5),landing-.12,cz,CORE,.24,d,'terrazzo');
  g.box(X(CORE*.5),landing-.207,-LAND,CORE,.083,.052,'metal');
  g.box(X(CORE*.5),landing-.255,cz,1.37,.082,.312,'metal');
  g.box(X(CORE*.5),landing-.315,cz,1.28,.039,.27,'light');
  for(const t of [.19,CORE-.257]){
    g.box(X(t),landing+.56,cz+.115,.021,1.12,d-.23,accent(s));
    g.box(X(t),landing+1.12,cz+.115,.028,.045,d-.23,line);
    g.box(X(t),landing+.086,cz+.115,.041,.167,d-.23,'marble');
  }
  g.box(X(CORE*.5),landing+.45,-s.hd+.267,CORE-.45,.858,.093,'plaster');
  g.box(X(CORE*.5),landing+.881,-s.hd+.303,CORE-.45,.071,.199,'marble');
  g.box(X(CORE*.5),landing+.083,-s.hd+.329,CORE-.45,.15,.047,line);
  g.box(X(CORE-.264),landing+1.791,cz,.041,.658,1.647,'metal');
  g.sign(X(CORE-.293),landing+1.791,cz,1.59,.624,-end*PI/2,(f+1)+'   /   '+(f+2)+' F','#314955','#ffffff');
}
function roof(g,s){
  const top=s.n*s.rise,sp=s.campus==='siping';
  g.box(0,top+.067,0,s.w+1.22,.115,s.d+1.34,sp?lintel:'concrete');
  g.box(0,top+.182,0,s.w+1.438,.144,s.d+1.529,sp?0xe3ddc9:0xbac2c2);
  g.box(0,top+.277,0,s.w,.076,s.d,'concrete');
  for(const e of [-1,1]){
    const z=e*(s.hd-.128);
    g.box(0,top+.396,z,s.w,.222,.24,sp?'brick':'concrete');
    if(sp){
      // A perforated roof screen. Gaps between the brick piers are real.
      const n=Math.round(s.w/.457);
      for(let i=0;i<n;i++)g.box(-s.hw+(i+.5)*s.w/n,top+.643,z,.221,.282,.235,'brick');
    }else g.box(0,top+.642,z,s.w,.287,.24,'whiteTile');
    g.box(0,top+.813,z,s.w,.107,.317,sp?lintel:0xe2e4df);
    g.box(e*(s.hw-.142),top+.563,0,.275,.591,s.d-.58,sp?'brick':'whiteTile');
  }
  if(sp)for(const x of [-s.hw+CORE/2,0,s.hw-CORE/2]){
    const width=x?CORE+1.04:7.82;
    g.box(x,top+.741,0,width,.886,s.d+.53,'brick');
    g.box(x,top+1.192,0,width+.58,.174,s.d+1.22,lintel);
    g.box(x,top+1.314,0,width+.87,.099,s.d+1.48,0x918a80);
  }else{
    // The repeated roof plant is visible in the Jiading aerial photos.
    for(let x=-s.hw+5.4;x<s.hw-3;x+=4.58){
      if(Math.abs(x-s.lobby)<5)continue;
      g.box(x,top+.474,-1,2.3,.294,5.43,'concrete');
      g.box(x,top+1.157,-1,2.08,1.101,5.16,'aluminum');
      for(const j of [-1,0,1]){
        g.cyl(x,top+1.734,-1+j*1.67,.679,.069,'metal');
        g.cyl(x,top+1.775,-1+j*1.67,.168,.042,'aluminum');
      }
      g.box(x,top+.532,2.501,.841,.372,1.969,'aluminum');
    }
    g.box(0,top+.541,3.576,s.w-5,.475,.91,'aluminum');
  }
}
export function shell(s){
  const g=new Draw();
  for(let f=0;f<s.n;f++){
    facade(g,s,f);slab(g,s,f);
    for(const end of s.cores)stairs(g,s,f,end);
  }
  slab(g,s,s.n);
  roof(g,s);
  return g.build(s.name);
}
function passageWall(g,s,r,f){
  const h=s.rise-.22,side=r.side,z=side*(HALL+.01),x=r.x,w=r.w,sp=s.campus==='siping';
  const outer=d=>z-side*d,inner=d=>z+side*d,face=side===1?PI:0;
  const gap=w/2-1.20,edge=gap-.751,pane=Math.min(3.3,w-6.4);
  const lining=(cx,length)=>{
    g.box(cx,.493,outer(.083),length,.986,.015,accent(s));
    g.box(cx,.077,outer(.099),length,.154,.041,'marble');
    g.box(cx,.984,outer(.096),length,.048,.032,line);
    g.box(cx,1.016,outer(.095),length,.016,.034,'aluminum');
  };
  const architrave=sp?bronze:frame;
  for(const dir of [-1,1]){
    const stile=x+dir*(w/2-.2245),dx=x+dir*gap;
    g.box(stile,h/2,z,.449,h,.16,'plaster');
    lining(stile,.449);
    g.box(x+dir*(edge+pane/2)/2,h/2,z,edge-pane/2,h,.16,'plaster');
    for(const q of [-1,1])g.box(dx+q*.714,1.137,z,.078,2.274,.244,architrave);
    g.box(dx,2.303,z,1.501,.083,.243,architrave);
    g.box(dx,(h+2.344)/2,z,1.502,h-2.344,.16,'plaster');
    g.box(dx,.016,z,1.35,.017,.224,'marble');
    // Real vision panel in an open leaf, with a small stainless kick plate.
    const leaf=dx-dir*1.345,wood=sp?'oak':'birch';
    g.box(leaf,.627,inner(.15),1.31,1.224,.072,wood);
    g.box(leaf,2.078,inner(.15),1.31,.324,.072,wood);
    for(const q of [-1,1])g.box(leaf+q*.473,1.578,inner(.15),.364,.677,.072,wood);
    g.box(leaf,1.578,inner(.15),.582,.677,.012,'glass');
    for(const q of [-1,1]){
      g.box(leaf+q*.294,1.578,inner(.15),.046,.68,.091,architrave);
      g.box(leaf,1.578+q*.34,inner(.15),.624,.046,.091,architrave);
    }
    g.box(leaf,.142,inner(.19),1.257,.178,.012,'aluminum');
    for(const h of [.304,1.963])g.box(leaf+dir*.656,h,inner(.138),.055,.113,.058,'metal');
    g.box(leaf-dir*.554,1.006,inner(.214),.072,.197,.062,'metal');
    g.box(leaf-dir*.482,1.038,inner(.254),.213,.037,.04,'aluminum');
    g.box(dx,2.611,outer(.102),.892,.342,.068,'aluminum');
    g.sign(dx,2.611,outer(.141),.849,.3,face,roomCode(r,f),sp?'#254d48':'#23465a','#ffffff');
    g.box(dx+dir*.905,1.428,outer(.096),.125,.15,.039,0xe1ded5);
  }
  g.box(x,.665,z,pane,1.33,.16,'plaster');
  g.box(x,(h+2.2)/2,z,pane,h-2.2,.16,'plaster');
  lining(x,2*edge);
  g.box(x,1.765,z,pane,.87,.012,'glass');
  for(const k of [-.5,-1/6,1/6,.5])g.box(x+k*pane,1.765,z,.056,.87,.164,architrave);
  for(const y of [1.328,2.202])g.box(x,y,z,pane+.074,.059,.181,architrave);
  g.box(x,1.28,z,pane+.127,.05,.264,'marble');
  g.box(x,h-.129,z,w+.18,.258,.284,'plaster');
  for(const m of [-1,1]){
    const ax=x+m*(w/2+.09);
    // One physical partition per shared boundary.
    if(m===1||s.bands.some(([left])=>Math.abs(ax-left)<.01)){
      g.box(ax,h/2,r.z,.18,h,r.d+.11,'plaster');
      g.box(ax,h/2,side*1.609,.18,h,.172,'plaster');
      lining(ax,.18);
    }
    g.box(x+m*(w/2-.013),.069,r.z,.03,.122,r.d,0x716e63);
  }
  // Divider strips in the terrazzo are flush with the finish.
  const nx=Math.round(w/1.2),nz=Math.round(r.d/1.2);
  for(let k=1;k<nx;k++)g.box(x-w/2+k*w/nx,.008,r.z,.006,.003,r.d,0x8e8b80);
  for(let k=1;k<nz;k++)g.box(x,.008,r.z+side*(k*r.d/nz-r.d/2),w,.003,.006,0x8e8b80);
}
function bulletin(ctx,w,h){
  ctx.fillStyle='#34625e';ctx.fillRect(0,0,w,h);
  const line=(t,x,y,size,color='#f6f0dc')=>{
    ctx.font='600 '+size+'px "Noto Sans CJK SC","PingFang SC",sans-serif';
    ctx.fillStyle=color;ctx.fillText(t,x,y);
  };
  line('教学公告栏',35,70,48);line('TONGJI    /    NOTICE BOARD',657,65,24);
  ctx.fillStyle='#e1ddcc';ctx.fillRect(26,94,w-52,h-117);
  for(const [i,title] of ['自习公约','教室使用','校园漫游','学习交流','课程安排'].entries()){
    const x=46+i*196,y=124+[6,18,2,8,16][i],color=['#2d675c','#354c64','#aa5638','#346763','#535978'][i];
    ctx.fillStyle='#b4b3a6';ctx.fillRect(x+5,y+6,173,257);
    ctx.fillStyle='#fffdf6';ctx.fillRect(x,y,173,257);
    ctx.fillStyle=color;ctx.fillRect(x,y+9,173,59);line(title,x+28,y+49,28);
    if(i===2||i===3){
      ctx.fillStyle='#a1c1bc';ctx.fillRect(x+12,y+76,149,86);
      ctx.fillStyle=color;
      for(let k=0;k<8;k++)ctx.fillRect(x+17+k*18,y+89+Math.abs(k-4)*7,14,72-Math.abs(k-4)*7);
    }
    ctx.fillStyle='#887f76';
    for(let j=i===2||i===3?10:0;j<17;j++)ctx.fillRect(x+12,y+86+j*9,j%4===3?88:149,3);
    ctx.fillStyle='#bc533e';ctx.beginPath();ctx.arc(x+86,y+5,5,0,2*PI);ctx.fill();
  }
}
function foyer(g,s,f){
  const H=s.rise-.22,L=s.halfLobby,b=s.lobby,sp=s.campus==='siping';
  for(const side of [-1,1]){
    const z=side*(s.hd+1.6)*.5,depth=s.hd-1.6;
    for(const dir of [-1,1]){
      const x=b+dir*(L-.23);
      const wallX=b+dir*(L-.099);
      g.box(wallX,.494,z,.021,.984,depth-.29,accent(s));
      g.box(wallX,.079,z,.052,.155,depth-.29,'marble');
      g.box(wallX,.99,z,.043,.044,depth-.29,line);
      g.box(wallX,H-.113,z,.135,.222,depth-.29,'plaster');
      // Show actual model room ranges for this wing and floor.
      const wing=s.rooms.filter(r=>(r.x-b)*dir>0);
      const number=roomCode(wing[0]||s.rooms[0],f);
      const rooms=wing.length?number+' – '+roomCode(wing.at(-1),f):s.name;
      const signX=wallX-dir*.047,signZ=side*2.632;
      g.box(signX,1.859,signZ,.087,1.522,1.101,'metal');
      g.sign(signX-dir*.047,2.059,signZ,1.031,1.044,-dir*PI/2,(f+1)+'F',sp?'#2a544d':'#2b5060','#f1f2ee');
      g.sign(signX-dir*.047,1.327,signZ,1.031,.351,-dir*PI/2,rooms,'#eee9dc','#294544');
      g.box(x,H*.5,z,.36,H,.42,'plaster');
      g.box(x,.55,z,.4,1.1,.455,accent(s));
      g.box(x,.1,z,.412,.2,.468,'marble');
      g.box(x,1.112,z,.412,.039,.468,'aluminum');
      g.box(x,H-.174,z,.416,.348,.469,'plaster');
      g.box(b+dir*(L-.672),.011,z,.078,.004,depth,'marble');
      g.box(b+dir*(L-.813),.011,z,.021,.004,depth,line);
      if(dir===1){
        g.box(x-.189,1.714,z,.103,1.339,2.715,'metal');
        g.panel(x-.248,1.714,z,2.616,1.214,-PI/2,'hall-bulletin',bulletin,1040,460);
        g.box(x-.258,1.065,z,.107,.071,2.693,'aluminum');
      }else{
        const wood=sp?'oak':'birch';
        for(const k of [-1,1]){
          g.box(x+.286,.227,z+k*.91,.444,.434,.069,'metal');
          g.box(x+.136,.639,z+k*.91,.059,.711,.069,'metal');
          g.box(x+.307,.67,z+k*.91,.436,.053,.065,'metal');
          g.box(x+.494,.556,z+k*.91,.055,.242,.064,'metal');
        }
        for(let k=0;k<5;k++)g.box(x+.094+.104*k,.46,z,.094,.059,2.471,wood);
        for(let k=0;k<3;k++)g.box(x+.08,.615+k*.135,z,.057,.124,2.471,wood);
        g.block(x+.26,z,.6,2.5);
      }
    }
    for(const dir of [-1,1])for(const q of [.24,.73]){
      const tx=b+dir*(L-.997),tz=side*(1.6+depth*q);
      g.cyl(tx,H-.028,tz,.176,.061,'aluminum');
      g.cyl(tx,H-.067,tz,.139,.023,'light');
    }
    const at=side*1.65;
    for(const offset of [-.995,.995])g.box(b+offset,H-.146,at,.02,.292,.022,'metal');
    g.box(b,H-.495,at,2.781,.474,.092,'metal');
    // Read from the lobby, mirror the single-stair direction on opposite faces.
    const direction=s.cores.length>1?'← 楼梯     '+(f+1)+' F     楼梯 →':side===1?'← 楼梯     '+(f+1)+' F':(f+1)+' F     楼梯 →';
    g.sign(b,H-.495,at-side*.053,2.697,.432,side===-1?0:PI,direction,'#195451','#ffffff');
    g.sign(b,H-.495,at+side*.053,2.697,.432,side===1?0:PI,
      s.cores.length>1?direction:(side===1?(f+1)+' F     楼梯 →':'← 楼梯     '+(f+1)+' F'),'#195451','#ffffff');
    if(!f){
      g.box(b,.014,side*(s.hd-.935),3.36,.01,1.44,0x414845);
      for(let n=0;n<18;n++)g.box(b,.022,side*(s.hd-.26-.079*n),3.326,.007,.029,0x63665c);
    }
  }
}
export function storey(s,f){
  const g=new Draw(),H=s.rise-.22;
  for(const r of s.rooms)passageWall(g,s,r,f);
  for(const side of [-1,1]){
    g.box(0,.01,side*1.38,s.w-.5,.006,.101,'marble');
    g.box(0,.01,side*1.261,s.w-.5,.006,.017,line);
    g.box(0,H-.121,side*1.32,s.w-.48,.188,.128,'plaster');
    g.box(0,H-.164,side*1.243,s.w-.48,.047,.037,'metal');
  }
  for(const end of s.cores){
    const x=end*(s.hw-CORE/2);
    g.box(x,H*.5,(s.hd+START)/2,CORE-.484,H,s.hd-START-.444,'plaster');
  }
  for(let x=-s.hw+.86;x<s.hw-.4;x+=.9)g.box(x,.009,0,.005,.003,2.736,0x989386);
  for(let x=-s.hw+2.8;x<s.hw-1;x+=4){
    g.box(x,H-.078,0,1.312,.122,.367,'metal');
    for(const k of [-1,1])g.box(x,H-.147,k*.081,1.194,.037,.112,'light');
    g.box(x-1.82,H-.084,0,.189,.168,2.68,'plaster');
    g.box(x-1.82,H-.171,0,.115,.008,2.594,0xb1b1a8);
  }
  foyer(g,s,f);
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
