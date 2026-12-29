// Building elevations for the street viewer. One atlas covers four bays by
// two floors. Window sizes, blinds and cladding joints are visual estimates.
// Sources for the recognisable typologies, see also sources-{campus}.md.
// https://photo.tongji.edu.cn/zt/jzkyd/xnyl.htm  西南一楼
// https://photo.tongji.edu.cn/zt/jzkyd/dlt.htm   大礼堂
// https://photo.tongji.edu.cn/zt/jzkyd/yfl.htm   逸夫楼
// https://xxgk.tongji.edu.cn/index.php?classid=3190&newsid=17099&t=show  朋园
// https://xxgk.tongji.edu.cn/index.php?classid=3190&newsid=21109&t=show  友园
// https://www.archiposition.com/items/20250429101939  艺嘉楼
import * as T from './three.module.js';
import {sampled} from './finishes.js';

// cladding, sash, trim, typical bay and floor height, glazing ratios, divisions
const presets={
  civic:   ['#be7869','#72504a',0xe2d1b6,3.75,4.15,.53,.59,3],
  heritage:['#f1e8d6','#664139',0xc1ac93,3.6,3.35,.55,.53,3],
  tile:    ['#eeede9','#bccecf',0xd3d4d4,4,4.05,.77,.58,4],
  brick:   ['#a45a43','#514946',0xbeb3a4,3.8,3.65,.62,.56,3],
  red:     ['#a75542','#6e6663',0xe2d9c9,3.72,3.36,.71,.71,3],
  dorm:    ['#dac3aa','#dadbd7',0xf0e7db,3.6,3.35,.68,.54,3],
  court:   ['#dbb496','#514e4a',0xefdec8,3.72,3.4,.66,.65,3],
  ivory:   ['#ebe9db','#555753',0xc1beb4,3.85,3.65,.79,.56,4],
  stone:   ['#c6bba8','#565c61',0xb2ada8,4.2,3.87,.69,.58,4],
  lab:     ['#dadfdd','#768990',0x95a5ae,4.6,3.94,.89,.49,4],
  office:  ['#e0d4c2','#525856',0xe2dbd1,4.8,3.7,.78,.52,4],
  tower:   ['#c7cccb','#434d57',0xf1f0e7,3.6,4.4,.93,.82,3],
  glass:   ['#486072','#233341',0x829299,4.5,4.2,.98,.91,3],
  atrium:  ['#737f84','#53636b',0xdedcd6,3.9,4.1,.97,.94,3],
  fins:    ['#dce1dc','#879698',0xe8ece6,3.25,3.96,.87,.78,2],
  canteen: ['#cbaa8d','#473e38',0xb08560,4.5,4.65,.87,.76,4],
  wood:    ['#9b6848','#463732',0x664733,3.2,3.75,.68,.64,3],
  factory: ['#c2ccd0','#596971',0xb1bcc2,5.9,6.1,.91,.34,6],
  hall:    ['#d9d7cf','#46575c',0xd5d0bf,5.2,5.8,.79,.67,4],
  stair:   ['#e6decd','#726e67',0xd3c8b7,3.25,3.43,.39,.7,2]
};
export function profile({name,style,h,poly,base},campus){
  if(/^行政[南北]楼/.test(name))return 'civic';
  if(name==='西南一楼')return 'heritage';
  if(name==='逸夫楼')return 'tile';
  if(name==='艺嘉楼'||name.includes('连廊'))return 'atrium';
  if(name==='大礼堂前厅'||name==='大礼堂'&&style==='hall')return 'atrium';
  if(name==='教学科研综合楼')return 'glass';
  if(/^东区\d号楼/.test(name))return 'tower';
  if(name==='东区双院楼')return 'glass';
  if(/^(春禾苑|秋谷苑)|食堂|餐厅|饮食|餐饮/.test(name)&&!base&&style!=='brick')return 'canteen';
  if(/^(朋园|新建学生社区)/.test(name)&&style==='brick')return 'red';
  if(/^友园/.test(name)&&style!=='glass'){
    const longest=Math.max(...poly.map(([x,z],i)=>{
      const [u,v]=poly[(i+1)%poly.length];return Math.hypot(x-u,z-v);
    }));
    return longest<13?'stair':'court';
  }
  if(/彰武三期公寓/.test(name))return 'tower';
  if(style==='dorm'||(/公寓|宿舍/.test(name)&&h>5))return 'dorm';
  if(style==='historic')return 'heritage';
  if(style==='industrial')return 'factory';
  if(style==='glass'||style==='dark')return name.includes('体育')?'atrium':'glass';
  if(style==='white')return campus==='jiading'&&h>15?'fins':'ivory';
  return Object.hasOwn(presets,style)?style:'office';
}
const library=new Map();
export function skin(kind){
  if(library.has(kind))return library.get(kind);
  const [wall,sash,trim,bay,rise,width,height,divisions]=presets[kind];
  const glass=kind==='glass'||kind==='atrium';
  const residential=['red','heritage','dorm','court'].includes(kind);
  const top=kind==='factory'?.115:glass?.012:(1-height)*.46;
  const material=paint({kind,wall,sash,bay,width,height,top,divisions,glass,residential});
  const info={kind,wall,sash,trim,bay,rise,width,height,top,divisions,glass,residential,material};
  library.set(kind,info);return info;
}
function paint({kind,wall,sash,bay,width,height,top,divisions,glass,residential}){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const g=canvas.getContext('2d');
  g.fillStyle=wall;g.fillRect(0,0,1024,512);
  let seed=kind.charCodeAt(0)*1237+kind.length*95;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const brick=['brick','red','civic'].includes(kind);
  const id=brick?'brick':kind==='wood'?'walnut':kind==='stone'?'concrete':'plaster';
  const image=sampled(id)?.image;
  if(image&&!glass){
    const repeat=id==='brick'?1.15:id==='concrete'?2.5:1.68;
    const tile=Math.round(256*repeat/bay);
    g.globalAlpha=brick?.73:kind==='wood'?.61:.29;
    // Avoid thousands of full-size drawImage calls by sampling once.
    const c=document.createElement('canvas');c.width=c.height=tile;
    c.getContext('2d').drawImage(image,0,0,tile,tile);
    g.fillStyle=g.createPattern(c,'repeat');
    g.fillRect(0,0,1024,512);g.globalAlpha=1;
  }
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  function wash(x,y,w,h,c,d,vertical=true){
    const grad=g.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0));
    grad.addColorStop(0,c);grad.addColorStop(1,d);
    rect(x,y,w,h,grad);
  }
  const graphite='#112531',white='#fff6dd';
  for(let k=0;k<8;k++){
    g.save();g.translate(k%4*256,Math.floor(k/4)*256);
    if(['stone','office','tile','wood','fins','lab','ivory','factory'].includes(kind)){
      const slices={wood:14,tile:20,factory:19,lab:4}[kind]||5;
      const line=kind==='factory'?'#4256634a':'#524b3e36';
      for(let i=1;i<=slices;i++){
        const x=Math.round(256*i/slices)-1;
        rect(x,0,1,256,line);
        rect(x-1,0,1,256,'#fff9e747');
        if(kind!=='factory'&&kind!=='wood')rect(0,x,256,1,line);
      }
    }
    if(kind==='factory'){
      rect(0,188,256,52,'#70868f');rect(0,194,256,6,'#a7b8b8');
      rect(0,206,256,2,'#425762');
    }
    const left=Math.round((1-width)*128),y=Math.round(top*256);
    const w=256-2*left,h=Math.round(256*height),bayWidth=w/divisions;
    if(!glass){
      wash(left+3,y+h,w,9,'#0a101659','#1b0d0100');
      rect(left-4,y-4,w+8,h+7,'#e3ddcf');
      rect(left-3,y-3,w+6,h+4,'#342e2d');
      rect(left-5,y+h+2,w+10,4,'#e7e3da');
    }
    rect(left,y,w,h,sash);
    for(let j=0;j<divisions;j++){
      const x=left+bayWidth*j,solid=rand(),a=kind==='tile'?['#89b9ce','#285881']:
        glass?['#98bacb','#2d4454']:['#78929e','#293a42'];
      wash(x+1,y+1,bayWidth-2,h-2,...a);
      rect(x+2,y+2,bayWidth-4,h-5,'rgba(14,31,44,'+(.075+.25*solid)+')');
      // Seen through the glazing, a small subset of bays have blinds or curtains.
      if(!glass&&rand()<(residential?.67:.32)){
        const curtain=rand()>.44;
        const size=curtain?bayWidth*(.31+rand()*.56):bayWidth-4;
        const drop=curtain?h-5:h*(.32+.59*rand());
        const start=x+(curtain&&j===divisions-1?bayWidth-size-2:2);
        rect(start,y+2,size,drop,['#bfc4b7b5','#d1c5acbf','#879596ae','#c6beb3b8'][k%4]);
        for(let z=1;z<(curtain?size:drop)-2;z+=curtain?5:3){
          if(curtain)wash(start+z,y+2,4,drop,'#161b2a38','#f1f1e021',false);
          else rect(start,y+z+2,size,1,'#26374144');
        }
      }
      if(glass){
        const a=y+h*(.7+.04*Math.sin(k+j*.8));
        rect(x+1,a,bayWidth-2,y+h-a-2,'#18344293');
        rect(x+1,y+h*.83,bayWidth-2,h*.15,'#172d407f');
        rect(x+1,y+2,bayWidth-2,h*.09,'#d7e3ed26');
      }
      if(!residential&&rand()<.38)rect(x+6,y+h*.29,bayWidth-11,1.4,'#f9f5dc92');
      rect(x,y,2,h,sash);rect(x+1,y,1,h,'#c8d7d55e');
      rect(x+2,y+1,1.2,h-2,'#06142179');
    }
    const row=y+h*(kind==='factory'?.5:.285);
    rect(left,row,w,3,sash);rect(left,row+3,w,1,'#00000062');
    if(kind==='heritage'||kind==='civic'){
      rect(left,y+h*.75,w,3,sash);
      for(let i=0;i<divisions;i++)rect(left+(i+.5)*bayWidth,y,2,row-y,sash);
    }
    wash(left,y,w,glass?6:14,'#080c1489','#18282b00');
    wash(left,y,6,h,'#111b2267','#1a293300',false);
    if(!glass)rect(left-6,y+h+1,w+12,1,white);
    if(kind==='tile'||kind==='office'||kind==='lab'||kind==='tower'){
      rect(0,y+h+5,256,4,'#e3e2dc');
      wash(0,y+h+9,256,7,'#20313662','#13272c00');
    }
    if(kind==='red'||kind==='court'){
      rect(0,246,256,10,'#e9e4d8');rect(0,245,256,1,'#443926');
      rect(0,0,256,5,'#827970');
    }
    g.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.name='facade-'+kind;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map,roughness:glass?.32:.74,metalness:glass?.21:.01});
  mat.userData.metres=bay*4;
  return mat;
}
