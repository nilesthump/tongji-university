// Eye-level cladding and hardware, registered directly against the X/Z building
// outlines exported by walk/export.py. The original solids remain in the GLB.
// Openings and equipment are estimated. Opaque doors are exterior details only.
import * as T from './three.module.js';
import {Draw,dispose,pointIn} from './geo.js';
import {skin,profile} from './facade-skins.js';

const independent=new Set([
  '四平路校区图书馆','嘉定校区图书馆','四平路正门','校名石','中心纪念像','草坪纪念柱',
  '教学楼连廊','中央连廊' // Repositioned in the walk scene.
]);
const oldRoof=new Set(['gray','red','blue']);
const charcoal=0x38464b,ash=0x8d9c9e,silver=0xd5d9d4,light=0xf3efe3;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function edges(block){
  // Positive polygon winding in the site plan. Local +Z points outwards,
  // +X to the right when looking at the elevation from the street.
  const poly=block.poly.slice();
  const area=poly.reduce((a,[x,z],i)=>{
    const [u,v]=poly[(i+1)%poly.length];
    return a+x*v-z*u;
  },0);
  if(area<0)poly.reverse();
  const result=[];
  for(let i=0;i<poly.length;i++){
    const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],len=Math.hypot(u-x,v-z);
    if(len<1.2)continue;
    result.push({block,x:(u+x)/2,z:(v+z)/2,nx:(v-z)/len,nz:(x-u)/len,len,i});
  }
  return result;
}

function doorway(faces,blocks,streets,data){
  // Favour a long side close to a footpath. Avoid doors inside adjoining
  // wings, e.g. the intersection of two arms of the E-shaped dormitory.
  let best=-Infinity,entry;
  for(const f of faces){
    const {x,z,nx,nz,len,block:{name,h,base}}=f;
    if(base>.3||h<3.1||len<8||/看台|附属设备|连廊/.test(name))continue;
    for(const t of [0,-.24,.24]){
      if(t&&len<21)continue;
      const X=x+nz*len*t,Z=z-nx*len*t;
      if(blocks.some(b=>b.base<3&&X>=b.x0-4&&X<=b.x1+4&&Z>=b.z0-4&&Z<=b.z1+4&&
        [1,3.5].some(d=>pointIn(b.poly,X+d*nx,Z+d*nz))))continue;
      let gap=55,run=0;
      for(const [a,b,c,d,L,width] of streets){
        if((a-X)*nx+(b-Z)*nz<0&&(a+c-X)*nx+(b+d-Z)*nz<0)continue;
        const q=clamp(((X-a)*c+(Z-b)*d)/L,0,1),dx=a+q*c-X,dz=b+q*d-Z;
        if(dx*nx+dz*nz<1)continue;
        const score=Math.abs(dx*nz-dz*nx)*.69+Math.abs(dx*nx+dz*nz);
        if(score<gap){
          gap=score;
          // Intersect the door axis with this segment, up to its kerb.
          const cross=nx*d-nz*c;
          const reach=((a-X)*d-(b-Z)*c)/cross;
          const v=((a-X)*nz-(b-Z)*nx)/cross;
          const kerb=Math.sqrt(L)*width*.5/Math.abs(cross);
          run=v>=0&&v<=1&&reach>kerb&&reach<kerb+15?reach-kerb:0;
        }
      }
      const east=/^西南一楼|^大礼堂前厅/.test(name)?nx*65:
        name==='逸夫楼'&&len>75&&h===12?-nz*78:0;
      const score=Math.min(len,65)*.32-gap+east-Math.abs(t)*24;
      if(score>best){best=score;entry={f,t,run,X,Z}}
    }
  }
  if(!entry)return;
  const {f,t,run,X,Z}=entry;
  f.entry=t*f.len;
  f.apron=1.95;
  if(run<2)return;
  // A paved threshold may meet the kerb only across unobstructed dry land.
  if((data.trees||[]).some(([x,z])=>{
    const d=(x-X)*f.nx+(z-Z)*f.nz;
    return d>0&&d<run&&Math.abs((x-X)*f.nz-(z-Z)*f.nx)<1.76;
  }))return;
  for(let u=2;u<=run+.5;u+=.83){
    for(const j of [-1.5,0,1.5]){
      const x=X+u*f.nx+j*f.nz,z=Z+u*f.nz-j*f.nx;
      if((data.water||[]).some(r=>pointIn(r,x,z)))return;
      if(blocks.some(b=>b.base<2&&x>b.x0&&z>b.z0&&x<b.x1&&z<b.z1&&pointIn(b.poly,x,z)))return;
    }
  }
  f.apron=run;
}

function layout(face){
  const {len,kind,block:{name,h}}=face;
  const style=skin(kind);
  // Floors refer only to the volume above this block's base (an upper
  // tower on a podium has fewer bays vertically than the entire building).
  let floors=Math.max(1,Math.round(h/style.rise));
  if(name==='教学科研综合楼')floors=21;
  if(name==='艺嘉楼')floors=h>15?7:2;
  if(name==='西南一楼'&&h>11)floors=4;
  if(name.startsWith('朋园')&&h>=52)floors=16;
  if(name==='友园7号楼')floors=6;
  if(name==='东区双院楼')floors=4;
  if(/^东区[1234]号楼/.test(name))floors=[0,16,8,13,10][Number(name[2])];
  const bays=Math.max(1,Math.round(len/style.bay));
  return {style,bays,floors,step:len/bays,rise:h/floors};
}
function elevation(face){
  const {len,block:{name,h,base},x,z,nx,nz,i}=face;
  face.layout=layout(face);
  const {style,bays,floors}=face.layout;
  const root=new T.Group();
  root.name=name+' · 外墙 '+(i+1);
  root.position.set(x,base,z);root.rotation.y=Math.atan2(nx,nz);
  // A positive UV range for software sampling and whole-bay phase shifts
  // keep jambs aligned with the 3D sills and avoid repeating identical blinds.
  const geom=new T.PlaneGeometry(len,h,Math.ceil(bays/5),Math.ceil(floors/3));
  const uv=geom.attributes.uv;
  const off=(Math.abs(Math.round(x+z))+i)%4*.25;
  for(let j=0;j<uv.count;j++)uv.setXY(j,off+uv.getX(j)*bays/4,1-(1-uv.getY(j))*floors/2);
  const mesh=new T.Mesh(geom,style.material);
  mesh.position.set(0,h/2,.154);mesh.name=name+' · 窗格与饰面';mesh.receiveShadow=true;
  root.add(mesh);face.surface=mesh;
  return root;
}

// Each projecting entrance is recessed into a sill frame. Keep canopy
// supports on the facade and above headroom, clear of the walkable plane.
function porch(g,f,detail){
  if(f.entry===undefined)return;
  const {entry:x,len,block:{name,h},layout:{style:s,rise}}=f;
  const civic=s.kind==='civic'||s.kind==='heritage',factory=s.kind==='factory';
  const folded=name==='大礼堂前厅';
  const broad=s.glass||s.kind==='canteen'||factory;
  const width=Math.min(len*.78,broad?7.5:civic?5.25:4.82);
  const height=Math.min(rise-.09,factory?5.2:broad?4:3.46,h-.18);
  const leaf=Math.min(2.57,height-.51);
  const frame=civic?0x704031:factory?0x6a797c:0x4a5a61;
  const B=(u,y,z,w,a,b,m,rx=0,rz=0)=>g.box(x+u,y,z,w,a,b,m,0,rx,rz);
  if(detail){
    if(factory){
      for(let j=.45;j<height-.6;j+=.16)B(0,j,.32,width*.86,.026,.03,0x7e8c93);
      return;
    }
    for(const side of [-1,1]){
      const u=side*.117;
      B(u,1.2,.407,.044,.69,.054,0xeeede2);
      for(const shift of [-.26,.26])B(u,1.2+shift,.364,.041,.036,.084,ash);
      B(side*width*.344,1.27,.33,width*.21,.077,.013,0xe6e7dd);
      B(side*width*.47,1.52,.393,.155,.25,.044,0x334852);
    }
    B(0,.24,.34,width-.36,.105,.05,silver);
    B(0,leaf-.035,.343,.19,.083,.079,0x252f32);
    B(0,height-.273,.445,width-1,.038,.14,'light');
    return;
  }
  B(0,height/2,.221,width,height,.125,frame);
  B(0,leaf/2,.288,width-.54,leaf,.036,factory?0x9ba6ad:0x334a52);
  for(const side of [-1,1]){
    B(side*(width/2-.125),height/2,.268,.27,height,.232,civic?0xb68e68:'stone');
    if(!factory){
      const door=width*.22;
      B(side*door*.5,leaf*.5,.318,door-.055,leaf-.17,.018,0x50676a);
      B(side*door,leaf/2,.335,.067,leaf,.061,civic?frame:silver);
      B(side*width*.33,leaf*.5,.303,width*.185,leaf-.21,.03,0x647a80);
      B(side*width*.332,leaf*.74,.322,width*.185,.05,.032,silver);
    }
  }
  B(0,leaf*.5,.331,.058,leaf,.042,civic?frame:silver);
  B(0,leaf,.331,width-.34,.11,.063,civic?frame:silver);
  // Slightly raised stone apron with narrow contrasting edge bands.
  const reach=f.apron,doorstep=folded?21.33:width+1.4;
  const deep=Math.min(reach,folded?3.7:2.15);
  B(0,.046,deep*.5,doorstep,.084,deep,'walkstone');
  B(0,.076,deep-.072,doorstep,.032,.128,ash);
  if(reach>deep+.015){
    const w=folded?5.1:2.95;
    B(0,.043,(deep+reach)*.5,w,.082,reach-deep,'walkstone');
    for(const side of [-1,1])B(w*.5*side,.045,(deep+reach)*.5,.095,.09,reach-deep,ash);
  }
  if(folded){
    // Traditional red entrance with six white piers and folded slab roof.
    const Y=h-.41,span=Math.min(24.7,len-.2),pitch=span/12;
    B(0,(Y+3.18)/2,.339,span,Y-3.18,.21,0xa95340);
    B(0,Y-.38,.483,span,.64,.124,light);
    for(let k=0;k<72;k++)B((k-35.5)*span/72,Y-.37,.556,.157,.47,.058,0x657170,0,.59);
    for(const side of [-1,1]){
      B(side*span*.324,1.67,.347,span*.342,3.11,.16,0xc4c7bc);
      B(side*span*.324,2.166,.455,span*.34,.731,.093,0x647782);
      for(let k=-3;k<=3;k++)B(side*(span*.324+1.22*k),2.166,.517,.063,.755,.086,light);
    }
    for(let k=0;k<12;k++){
      const slope=k%2===0?-.265:.265;
      const u=(k-5.5)*pitch;
      B(u,Y+.18,1.69,pitch*1.05,.209,3.49,light,0,slope);
      B(u,Y+.145,3.447,pitch*1.05,.168,.062,0xe2e1d9,0,slope);
    }
    for(let j=0;j<6;j++)B((j-2.5)*pitch*2,Y/2,.492,.39,Y-.22,.392,light);
    return;
  }else{
    const reach=broad?2.24:1.55;
    B(0,height,reach*.57,width+.92,.18,reach+.2,civic?0x655d55:s.trim,civic?.145:0);
    B(0,height-(civic?.19:.06),reach+.103,width+1,.145,.12,civic?0x756358:0x6f8187);
    for(const side of [-1,1]){
      B(side*width*.365,height-.17,.77,.132,.156,1.28,frame);
      B(side*width*.365,height-.39,.624,.091,.106,1.07,frame,-.58);
    }
  }
  // No room numbers, brands or names for unnamed clusters.
  if(!/组团|周边|附楼|沿街|校区|片区|小屋|配套|·|裙房|北侧|生活区|门厅|看台|南区宿舍|附馆/.test(name)){
    const text=name.replace(/前厅$/,'');
    const plaque=Math.min(width-.84,Math.max(1.76,.39*text.length));
    B(0,height-.32,.352,plaque+.12,.438,.102,civic?0x995f36:0x53646b);
    g.sign(x,height-.321,.407,plaque,.373,0,text,civic?'#623327':'#243d49',civic?'#f7dfaa':'#f0f2e9');
  }
}
function balcony(g,x,y,w,period){
  const dark=0x4b575b;
  g.box(x,y,.576,w,.15,1.08,0xe4ded2);
  g.box(x,y+.56,1.054,w-.12,.88,.069,0x667983);
  g.box(x,y+1.044,1.04,w-.055,.074,.11,dark);
  g.box(x,y+.3,1.094,w-.083,.046,.029,silver);
  for(const side of [-1,1]){
    g.box(x+side*(w/2-.083),y+.54,.618,.06,1,.86,dark);
    g.box(x+side*(w/2-.069),y+.54,1.065,.074,1.01,.092,dark);
  }
  for(let j=-2;j<=2;j++)g.box(x+j*w/5.32,y+.547,1.102,.029,.92,.028,dark);
  if(period%5===1)g.box(x,y+.852,.778,w*.48,.5,.039,0xbab8a7);
}
function condenser(g,x,y,wide){
  const width=wide?1.04:.83;
  g.box(x,y,.338,width,.586,.318,0xd5d4cb);
  g.box(x,y-.34,.343,width+.12,.068,.42,0x827d73);
  g.box(x+width*.329,y+.021,.503,.15,.47,.022,0xb9bcb8);
  g.box(x+width*.331,y+.164,.526,.106,.052,.037,0x6e8ca5);
  g.cyl(x-.11,y,.509,.228,.042,0x566267,Math.PI*.5);
  for(let k=-2;k<=2;k++)g.box(x-.11,y+k*.072,.538,.44,.018,.022,0xc2c5bd);
  g.box(x-.11,y,.548,.028,.445,.022,silver);
}
function trim(face,software){
  const {block:{name,h,roof,base},len,nx,nz,entry,layout:{style:s,bays,floors,step,rise}}=face;
  const g=new Draw(),half=len/2;
  const historic=s.kind==='heritage'||s.kind==='civic';
  const fins=s.kind==='fins'||s.kind==='tower'||name==='艺嘉楼';
  const bands=s.kind==='lab'||s.kind==='factory'||s.kind==='tile';
  const tint=historic?0xbfa589:s.trim;
  if(base<.3)g.box(0,.305,.129,len+.22,.61,.164,historic?0x8d7b6b:'stone');
  for(const side of [-1,1]){
    g.box(side*(half-.012),h*.5,.095,.231,h,.203,tint);
  }
  const eaves=oldRoof.has(roof);
  if(eaves||historic){
    g.box(0,h-.146,.153,len+.48,.202,.63,historic?0x71584a:0x756c61);
    g.box(0,h-.298,.16,len+.22,.118,.33,tint);
    g.box(0,h-.058,.44,len+.81,.108,.096,0x524d47);
  }
  if(historic)g.box(0,rise-.12,.227,len+.4,.167,.255,0xe6d6bb);
  if(name==='西南一楼'&&entry!==undefined&&floors>=3){
    // Dark wood doors and a second, smaller set of tiled eaves along the east side.
    for(let j=-1;j<=1;j++){
      const x=entry+j*2.06;
      g.box(x,h-1.862,.246,1.22,2.38,.18,0x5d372b);
      for(const i of [-1,1])g.box(x+i*.258,h-1.578,.346,.431,1.6,.051,0x4f6271);
      for(let m=-2;m<=2;m++)g.box(x,h-1.576+m*.32,.397,1.02,.066,.056,0x8a5746);
    }
    for(const i of [-1,1])g.box(entry+3.12*i,h-1.91,.32,.269,3.145,.519,'stone');
    balcony(g,entry,h-3.155,Math.min(len*.67,7.26),0);
    balcony(g,entry,2*rise+.076,Math.min(len*.67,7.3),0);
    for(let k=-1;k<=1;k++){
      g.box(entry+k*2.16,2*rise+.47,1.154,2.07,.71,.122,0xddccb2);
      for(let i=-3;i<=3;i++)g.box(entry+k*2.16+i*.26,2*rise+.488,1.223,.121,.272,.05,0x6b5d4b);
    }
  }
  for(let k=1;k<bays;k++){
    const u=k*step-half;
    if(s.glass||fins||s.kind==='hall'||s.kind==='factory'){
      if(entry!==undefined&&Math.abs(u-entry)<4)continue;
      if(name==='教学科研综合楼')continue;
      g.box(u,h/2,.235,fins?.181:.1,h-.06,fins?.36:.223,tint);
      if(fins&&!software)g.box(u,h/2,.42,.056,h-.19,.039,0x919d9a);
    }else if(s.kind==='stone'&&k%3===1)g.box(u,h/2,.161,.261,h,.116,tint);
  }
  for(let row=0;row<floors;row++){
    const y=rise*row;
    if(bands||s.glass||s.kind==='tower'||s.kind==='court'||s.kind==='red'){
      const yy=y+rise*(1-s.top-s.height);
      g.box(0,yy,.205,len+.128,.11,bands?.401:.22,tint);
    }
    if(row&&s.kind==='red'&&nz>.08&&len>16&&(!software||row<5)){
      for(let k=0;k<bays;k+=2){
        const count=Math.min(bays-k,2);
        balcony(g,(k+.5*count)*step-half,y+.018,step*count-.17,row+k);
      }
    }
  }
  if(roof==='flat'&&len>21&&/lab|factory|office|ivory/.test(s.kind)&&face.i===0){
    for(let j=0;j<3;j++){
      const u=-half*.53+j*1.65;
      g.box(u,h+.86,-1.73,1.45,1.124,1.376,0xd1d8d7);
      g.box(u,h+.88,-1.01,1.268,.783,.079,ash);
      for(let k=-2;k<=2;k++)g.box(u,h+.884+.137*k,-.97,1.28,.041,.11,0x57616a);
      g.cyl(u,h+1.45,-1.73,.54,.113,0x798387);
    }
  }
  if(name==='逸夫楼'&&entry!==undefined&&len>75&&h===12){
    // Shaw Building's pale cylindrical lobby and circular blue grille. Only
    // the upper wall projects, preserving the passable area under the canopy.
    const y=7.6,front=2.86;
    const radius=7.4,halfAngle=1.087;
    for(let i=0;i<26;i++){
      const a=(i-12.5)*(halfAngle/13);
      g.box(entry+radius*Math.sin(a),y,front+radius*(Math.cos(a)-1),.65,8.2,.171,0xe7e6d9,a);
      g.box(entry+radius*Math.sin(a),11.74,front+radius*(Math.cos(a)-1),.651,.142,.207,0xd1d2cb,a);
      g.box(entry+radius*Math.sin(a),3.53,front+radius*(Math.cos(a)-1),.647,.14,.21,0xbcbfba,a);
    }
    for(const [r,d,color] of [[2.06,.1,0xd3d5ce],[1.944,.168,0x536574],[1.806,.252,0x26394b]]){
      g.cyl(entry,y,front+d,r,.104,color,Math.PI*.5);
    }
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12;
      g.box(entry+.938*Math.cos(a),y+.938*Math.sin(a),front+.34,1.56,.038,.059,ash,0,0,a);
      for(const r of [.439,1.21,1.68])g.box(entry+r*Math.cos(a),y+r*Math.sin(a),front+.364,r*.271,.047,.032,0x8d9287,0,0,a+Math.PI/2);
    }
    for(const sign of [-1,1]){
      g.box(entry+sign*3.01,3.48,1.23,6.14,.148,2.43,0xd3d3c8);
      g.box(entry+sign*1.21,h+.899,-1.1,2.41,2.8,3.31,0x5d899d);
    }
  }
  porch(g,face,false);
  return g.build(name+' · 檐口和门廊');
}

function hardware(face,software){
  const {block:{name,h,roof,base},len,nz,entry,layout:{style:s,bays,step,rise,floors}}=face;
  const g=new Draw(),half=len/2;
  const historic=s.kind==='heritage'||s.kind==='civic';
  const frame=historic?0x695145:parseInt(s.sash.slice(1),16);
  const lines=s.kind==='tile'||s.kind==='lab'||s.kind==='factory';
  if(!s.glass&&!['tower','fins','stair'].includes(s.kind)&&h>=4){
    // Roof drains and individual metal wall clips.
    for(let k=0;k<bays;k+=Math.max(4,Math.round(16/step))){
      const x=k?step*k-half:-half+.27;
      if(entry!==undefined&&Math.abs(x-entry)<3.38)continue;
      g.cyl(x,h/2,.272,.058,h-.24,s.trim);
      g.cyl(x,.295,.314,.058,.239,s.trim,.48);
      for(let j=0;j<floors;j++)g.box(x,j*rise+.91,.256,.159,.047,.188,ash);
    }
  }
  if(name==='西南一楼'||s.kind==='civic'){
    const n=Math.ceil(len/1.41);
    for(let k=0;k<n;k++){
      const u=(k+.5)*len/n-half;
      g.box(u,h-.389,.256,.18,.19,.38,0x7c5b44);
      g.box(u,h-.292,.316,.43,.131,.414,0xcead82);
      g.box(u,h-.491,.202,.178,.215,.198,0xb7976d);
    }
  }
  const rows=Math.min(floors,software?6:9);
  const width=step*s.width;
  for(let k=0;k<bays;k++){
    const u=(k+.5)*step-half;
    for(let i=0;i<rows;i++){
      if(i===0&&entry!==undefined&&Math.abs(u-entry)<(s.glass?3.9:2.81))continue;
      const y=rise*i,top=y+rise*(1-s.top),bottom=top-rise*s.height;
      const mid=(bottom+top)/2,ht=top-bottom;
      if(!s.glass){
        g.box(u,bottom-.047,.211,width+.158,.112,.253,s.trim);
        g.box(u,top+.036,.167,width+.09,.085,.094,historic?0xb19479:s.trim);
        for(const side of [-1,1])g.box(u+side*width*.5,mid,.188,.069,ht,.101,frame);
      }
      if(!software||i<2){
        g.box(u,top-.285*ht,.177,width,.038,.062,frame);
        for(let j=1;j<s.divisions;j++)g.box(u+width*(j/s.divisions-.5),mid,.18,.034,ht,.068,frame);
      }
      if(lines||s.kind==='canteen'){
        g.box(u,top+.128,.33,width+.38,.076,.641,s.trim);
        for(const side of [-1,1])g.box(u+side*width*.35,top+.17,.314,.055,.109,.52,ash);
      }
      if((s.kind==='dorm'||s.kind==='court')&&i>0&&nz>.15){
        g.box(u,bottom+.046,.43,width+.235,.1,.683,s.trim);
        g.box(u,bottom+.714,.717,width+.245,.053,.065,charcoal);
        for(const side of [-1,1]){
          g.box(u+side*width*.5,bottom+.709,.43,.043,.049,.603,charcoal);
          g.box(u+side*width*.5,bottom+.369,.711,.052,.686,.055,charcoal);
        }
        for(let j=-2;j<=2;j++)g.box(u+j*width/6,bottom+.373,.714,.033,.687,.037,ash);
      }
      if(i>0&&(k+i)%3===1&&/^(dorm|court|ivory|lab|office)$/.test(s.kind)&&bottom-y>.51){
        condenser(g,u+width*.198,bottom-.48,s.kind==='lab');
      }
    }
  }
  porch(g,face,true);
  return g.build(name+' · 窗框、栏杆和外机');
}

function remove(face,part){
  if(!face[part])return;
  dispose(face[part]);face[part]=null;
}
function update(face,p,software){
  const {nx,nz,x,z,len,block}=face;
  const dx=p.x-x,dz=p.z-z;
  const distance=dx*nx+dz*nz;
  const end=Math.max(0,Math.abs(dx*nz-dz*nx)-len*.5);
  const height=Math.max(0,block.base-p.y,p.y-block.base-block.h);
  const d2=distance*distance+end*end+height*height;
  // Hysteresis at the range boundary avoids rebuilding during short strides.
  const indoor=p.floor>0;
  const far=indoor?91:software?144:185;
  let next=0;
  if(distance>-.22&&d2<(far+(face.lod?9:0))**2){
    next=1;
    if(d2<((indoor?35:software?55:82)+(face.lod>1?6:0))**2)next=2;
    if(!indoor&&d2<((software?24:36)+(face.lod>2?4:0))**2)next=3;
  }
  if(next===face.lod)return false;
  if(next>face.lod){
    if(!face.root)face.container.add(face.root=elevation(face));
    if(next>=2&&!face.trim)face.root.add(face.trim=trim(face,software));
    if(next>=3&&!face.hard)face.root.add(face.hard=hardware(face,software));
  }else{
    if(next<3)remove(face,'hard');
    if(next<2)remove(face,'trim');
    if(!next){
      face.surface.geometry.dispose();face.surface=null;
      face.root.removeFromParent();face.root=null;
    }
  }
  face.lod=next;return true;
}
export function installFacades(scene,world,software=false){
  const seen=new Set([...independent,...(world.schools||[]).map(s=>s.name)]);
  const streets=[];
  for(const {points,w,kind} of world.data.roads||[]){
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],c=points[i][0]-a,d=points[i][1]-b,L=c*c+d*d;
      if(L>1&&kind!=='track'&&kind!=='rail')streets.push([a,b,c,d,L,w]);
    }
  }
  const blocks=(world.data.facades||[]).map(f=>{
    const X=f.poly.map(p=>p[0]),Z=f.poly.map(p=>p[1]);
    return {...f,x0:Math.min(...X),x1:Math.max(...X),z0:Math.min(...Z),z1:Math.max(...Z)};
  });
  const container=new T.Group();
  container.name='沿街建筑外立面';
  const faces=[];
  for(const block of blocks){
    if(seen.has(block.name)||block.h<1.85)continue;
    const sides=edges(block);
    const kind=profile(block,world.campus);
    doorway(sides,blocks,streets,world.data);
    for(const face of sides){
      face.container=container;face.kind=kind;face.lod=0;
      faces.push(face);
    }
  }
  scene.add(container);
  return p=>{
    let changed=false;
    for(const f of faces)if(update(f,p,software))changed=true;
    return changed;
  };
}
