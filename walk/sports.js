// Coordinates follow Campus.court. The long axis of a court is local +X.
// Standard-height outdoor equipment, with spans matched to the map markings.
import * as T from './three.module.js';
import {Draw} from './geo.js';

const enamel=0x287060, dark=0x204942, pad=0x195687, metal=0x96a6aa;
const white=0xf8f8eb, red=0xe75429, cord=0x313b40;
function steelRing(){
  // Sweep an 18 mm circular rod around the 450 mm clear opening.
  const g=new T.BufferGeometry(),position=[],normal=[],indices=[];
  for(let i=0;i<32;i++)for(let j=0;j<8;j++){
    const a=i*Math.PI/16,b=j*Math.PI/4,x=Math.cos(a),y=Math.sin(a);
    const r=.234+.009*Math.cos(b);
    position.push(x*r,y*r,.009*Math.sin(b));
    normal.push(x*Math.cos(b),y*Math.cos(b),Math.sin(b));
    const u=i*8+j,v=i*8+(j+1)%8;
    indices.push(u,(u+8)%256,v,v,(u+8)%256,(v+8)%256);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  g.setIndex(indices);
  return g;
}
const rimGeometry=steelRing();
const rimMaterial=new T.MeshStandardMaterial({color:red,roughness:.38});
const webGeometry=new T.CylinderGeometry(.223,.133,.426,24,4,true);
let webMaterial;

function hoopWeb(){
  if(!webMaterial){
    const c=document.createElement('canvas');c.width=512;c.height=192;
    const pen=c.getContext('2d');
    pen.lineWidth=3.6;pen.strokeStyle='#fff6dd';
    for(let j=-2;j<15;j++){
      pen.beginPath();
      for(const sign of [-1,1]){
        pen.moveTo(j*512/12,0);
        pen.lineTo((j+sign*2)*512/12,192);
      }
      pen.stroke();
    }
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    webMaterial=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.23});
  }
  return new T.Mesh(webGeometry,webMaterial);
}

function basket(court,end,side){
  const g=new Draw(),post=end+.76,board=end-1.2,ring=board-.375;
  const base=new T.Group();base.name='篮球架';
  // Braced square-steel stanchion, anchoring plate, bolts and padded jacket.
  g.box(post,.031,0,.52,.066,.54,dark);
  for(const z of [-.204,.204])for(const x of [-.198,.198])
    g.cyl(post+x,.079,z,.027,.046,metal);
  g.box(post,1.647,0,.205,3.29,.201,enamel);
  g.box(post,.995,0,.301,1.862,.31,pad);
  for(const y of [.212,1.74])g.box(post,y,0,.309,.045,.323,0x366c9b);
  g.box(post,3.316,0,.22,.064,.22,dark);
  function beam(x,y,u,v,z,w,paint){
    g.box((x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y),w,w,paint,0,0,Math.atan2(v-y,u-x));
  }
  beam(board,3.06,post,3.06,0,.156,enamel);
  beam(board+.27,3.055,post,2.07,0,.12,enamel);
  for(const z of [-.342,.342]){
    g.box(board+.078,3.444,z,.106,.902,.082,dark);
    beam(board+.118,3.84,board+.77,3.08,z,.057,enamel);
    g.box(board+.787,3.071,z/2,.084,.08,.399,dark);
  }
  // 1.80 x 1.05 m backboard with a 0.59 x 0.45 m target rectangle.
  g.box(board,3.425,0,.044,1.05,1.8,0xb3c7c8);
  for(const s of [-1,1]){
    g.box(board-.018,3.425+s*.5,0,.042,.05,1.8,white);
    g.box(board-.018,3.425,s*.876,.042,1.045,.048,white);
    g.box(board-.032,3.275+s*.202,0,.023,.046,.59,white);
    g.box(board-.032,3.275,s*.273,.023,.45,.044,white);
  }
  g.box(board,2.906,0,.126,.125,1.825,pad);
  g.box(board-.056,3.026,0,.061,.159,.195,red);
  g.box(board-.12,3.039,0,.131,.036,.139,red);
  const rim=new T.Mesh(rimGeometry,rimMaterial);
  rim.position.set(ring,3.041,0);rim.rotation.x=Math.PI*.5;rim.name='篮圈';
  const web=hoopWeb();web.position.set(ring,2.82,0);web.name='篮网';
  base.add(g.build('支架与篮板'),rim,web);
  if(side<0)base.rotation.y=Math.PI;
  court.add(base);
}

function gamesNet(court,d,tennis){
  const g=new Draw(),half=.4435*d,span=half+Math.min(.78,.0565*d-.1);
  const top=tennis?1.07:2.43,cap=tennis?1.112:2.55;
  const radius=tennis?.049:.062;
  for(const s of [-1,1]){
    const z=span*s;
    g.cyl(0,cap/2,z,radius,cap,tennis?enamel:metal);
    g.cyl(0,cap,z,radius+.009,.047,white);
    g.cyl(0,.024,z,.121,.048,dark);
    g.cyl(0,top-.188,z,radius+.012,.051,white);
    g.box(0,top-.354,z+s*.066,.081,.129,.089,metal);
    g.box(.061,top-.391,z+s*.066,.023,.117,.027,dark);
    g.box(.108,top-.447,z+s*.066,.103,.028,.031,enamel);
    if(!tennis){
      g.cyl(0,.934,z,.096,1.81,pad);
      g.box(0,top-.5,s*half,.029,1,.056,white);
      // Alternating bands above the two sidelines.
      for(let i=0;i<8;i++)g.cyl(0,top+.05+i*.1,s*half,.013,.102,i%2?red:white);
    }
  }
  const parts=tennis?4:1,step=span*2/parts;
  const level=z=>tennis?.914+.156*(z/span)**2:top;
  for(let i=0;i<parts;i++){
    const lo=i*step-span,hi=lo+step,z=(hi+lo)/2;
    const y=(level(lo)+level(hi))/2,tilt=-Math.atan((level(hi)-level(lo))/step);
    const h=tennis?y-.025:1;
    const w=step/Math.cos(tilt);
    // A cutout mesh preserves the line of sight, including in the CPU renderer.
    const cols=Math.max(1,Math.round(w/(tennis?.047:.10)));
    const rows=tennis?20:10;
    g.panel(0,y-h/2,z,w,h,Math.PI/2,'net-'+cols+'-'+rows,(ctx,W,H)=>{
      ctx.strokeStyle=tennis?'#1d2d2b':'#303a3f';
      ctx.lineWidth=tennis?1.76:1.5;
      ctx.beginPath();
      for(let j=0;j<=cols;j++){const x=j*W/cols;ctx.moveTo(x,0);ctx.lineTo(x,H)}
      for(let j=0;j<=rows;j++){const v=j*H/rows;ctx.moveTo(0,v);ctx.lineTo(W,v)}
      ctx.stroke();
    },1024,256,0,tilt);
    g.box(0,y-.031,z,.032,.062,w+.015,white,0,tilt);
    g.box(0,y-h+.018,z,.024,.036,w+.014,tennis?cord:white,0,tilt);
  }
  if(tennis)g.box(0,.457,0,.039,.914,.051,white);
  court.add(g.build(tennis?'网球网及拉紧器':'排球网及标志杆'));
}

export function sports(data){
  const root=new T.Group();root.name='运动场器材';
  for(const {x,z,w,d,angle=0,kind} of data.courts||[]){
    if(!['basketball','tennis','volleyball'].includes(kind))continue;
    const court=new T.Group();
    court.position.set(x,.525*.19,z);
    court.rotation.y=-angle*Math.PI/180;
    if(kind==='basketball'){
      for(const side of [-1,1])basket(court,w*.45,side);
    }else gamesNet(court,d,kind==='tennis');
    root.add(court);
  }
  return root;
}
