// Coordinates are in metres. The camera points towards -Z when yaw is zero.
import {toLocal,toWorld,pointIn} from './geo.js';
import {BASE,CORE,HALL,START,FLIGHT,LAND,layout,mid,roomCode,stairSide,floorIndex,inRoom} from './architecture.js';
import {furnish} from './furniture.js';

const PI=Math.PI, R=.18, CELL=28;
const probes=[[0,0],[R,0],[-R,0],[0,R],[0,-R]];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const slot=(i,j)=>i*10000+j;
const bucket=x=>Math.floor(x/CELL);
const hit=(list,x,z)=>list?.some(poly=>pointIn(poly,x,z));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const extent=(s,x,z,pad=0)=>Math.abs(x)<s.hw+pad&&Math.abs(z)<s.hd+pad;
const square=(x,z,w,d)=>[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]];

// Avoid building any render meshes just to query collision or seating.
export function fittings(s,r,f){
  const variant=(r.idx+s.index+f)%4;
  r.cache??=new Map();
  if(!r.cache.has(variant)){
    const blocks=[],seats=[];
    const g={box(){},cyl(){},sign(){},
      block(x,z,w,d){blocks.push([x-w/2-R,z-d/2-R,x+w/2+R,z+d/2+R])},
      seat(x,z){seats.push({x,z})}};
    furnish(g,{...r,code:roomCode(r,f),variant});
    r.cache.set(variant,{blocks,seats});
  }
  return r.cache.get(variant);
}

// Only the lane facing the correct storey can be entered. The half landing
// joins both lanes, while the rail prevents jumping between flights.
function indoorHeight(s,x,z,y){
  const ax=Math.abs(x),az=Math.abs(z),lx=x-s.lobby;
  const f=floorIndex(s,y),floor=mid(s,f);
  const groundDoor=f===0&&Math.abs(lx)<1.70-R;
  if(ax>=s.hw-.244-R||(!groundDoor&&az>=s.hd-.235-R))return null;
  if(az<HALL-.12-R)return floor;
  if(stairSide(s,x)){
    const t=ax-s.hw+CORE;
    if(z>0||t<.18+R||t>CORE-.24-R)return null;
    if(z>=-START)return floor;
    if(z>-LAND-.15&&Math.abs(t-CORE/2)<.2+R)return null;
    const q=.5*clamp((-z-START)/FLIGHT,0,1);
    const offset=t<CORE/2?q:1-q;
    const k=Math.round((y-BASE)/s.rise-offset);
    if(k<0||k>=s.n-1)return null;
    return mid(s,k+offset);
  }
  if(Math.abs(lx)<s.halfLobby-.10-R){
    const gap=Math.abs(az-(s.hd+1.6)*.5);
    if(gap<.23+R&&Math.abs(lx)>s.halfLobby-.42-R)return null;
    if(lx<-s.halfLobby+.84+R&&gap<1.26+R)return null;
    return floor;
  }
  const r=s.rooms.find(r=>r.side*z>0&&Math.abs(x-r.x)<r.w/2-R);
  if(!r)return null;
  if(az<HALL+.23+R&&Math.abs(Math.abs(x-r.x)-(r.w/2-1.2))>=.675-R)return null;
  if(az>HALL+.1){
    const u=(r.x-x)*r.side,v=(r.z-z)*r.side;
    if(fittings(s,r,f).blocks.some(([a,b,c,d])=>u>a&&u<c&&v>b&&v<d))return null;
  }
  return floor;
}

export class World {
  constructor(data,campus){
    this.data=data;this.campus=campus;
    this.schools=data.schools.map((s,i)=>layout(s,campus,i));
    this.grid=new Map();
    for(const type of ['land','water','bridges','walkable']){
      for(const poly of data[type])this.index(type,poly);
    }
    for(const b of data.buildings)this.index('buildings',b.poly);
    for(const [x,z,h] of data.trees){
      const r=Math.min(.38,h*.036);
      this.index('trees',square(x,z,r,r));
    }
    this.props=[];
    this.streetFurniture();
    this.places=[];
    this.destinations();
    this.jump(0);
  }
  index(type,poly){
    const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
    const x1=bucket(Math.min(...xs)),x2=bucket(Math.max(...xs));
    const z1=bucket(Math.min(...zs)),z2=bucket(Math.max(...zs));
    for(let i=x1;i<=x2;i++)for(let j=z1;j<=z2;j++){
      const k=slot(i,j);
      if(!this.grid.has(k))this.grid.set(k,{});
      const cell=this.grid.get(k);
      (cell[type]??=[]).push(poly);
    }
  }
  streetFurniture(){
    let count=0;
    for(const road of this.data.roads){
      if(!['road','avenue'].includes(road.kind)||road.w<4)continue;
      for(let i=1;i<road.points.length;i++){
        const [ax,az]=road.points[i-1],[bx,bz]=road.points[i];
        const len=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/len,dz=(bz-az)/len;
        for(let along=13;along<len-9;along+=33){
          const side=++count%2?1:-1, edge=side*(road.w*.5+.74);
          const x=ax+dx*along-dz*edge,z=az+dz*along+dx*edge;
          if(this.schoolAt(x,z,4)||!probes.every(([i,j])=>this.clear(x+6*i,z+6*j)))continue;
          const bench=count%3===0,w=bench?1.04:.15,d=bench?.356:.15;
          const poly=square(0,0,w,d).map(([a,b])=>[x+a*dx-b*dz,z+a*dz+b*dx]);
          this.props.push({x,z,bench,angle:Math.atan2(-dz,dx)+(side===1?PI:0)});
          this.index('buildings',poly);
        }
      }
    }
  }
  clear(x,z){
    const b=this.grid.get(slot(bucket(x),bucket(z)));
    return !!b&&hit(b.land,x,z)&&!hit(b.buildings,x,z)&&!hit(b.trees,x,z)&&
      (!hit(b.water,x,z)||hit(b.walkable,x,z)||hit(b.bridges,x,z));
  }
  schoolAt(x,z,pad=0){
    for(const s of this.schools){
      const p=toLocal(s,x,z);
      if(extent(s,p.x,p.z,pad))return {s,...p};
    }
    return null;
  }
  height(x,z,y=BASE){
    const a=this.schoolAt(x,z,R);
    if(a)return indoorHeight(a.s,a.x,a.z,y);
    if(y>BASE+.36)return null;
    return probes.every(([i,j])=>this.clear(x+i,z+j)) ? .09 : null;
  }
  safe(x,z,minRadius=0){
    for(let r=minRadius;r<150;r+=r<6?.65:2.5){
      const count=r?32:1;
      for(let i=0;i<count;i++){
        const angle=2*PI*i/count;
        const p={x:x+Math.sin(angle)*r,z:z+Math.cos(angle)*r};
        if(!this.schoolAt(p.x,p.z,.5)&&this.height(p.x,p.z)!==null)
          return {...p,y:.09,yaw:r?-angle:0,pitch:r>.5?.095:0};
      }
    }
    return null;
  }
  viewpoint(m){
    // Walk outward from each landmark until the camera has enough room
    // to see the facade. Give the libraries and entrance signs a front view.
    const [angle,gap]=({
      '图书馆':[90,48],'嘉定校区图书馆':[56,52],
      '四平路正门':[90,24],'曹安公路校门':[-38,21],
      '教学北楼':[0,25],'教学南楼':[180,25],'安楼':[-33.5,22]
    })[m.name]??[0,Math.min(26,Math.max(12,.65*m.y))];
    let best=null,score=-Infinity;
    for(let k=0;k<24;k++){
      const a=(angle+Math.ceil(k/2)*(k%2?15:-15))*PI/180;
      const x=Math.sin(a),z=Math.cos(a);
      let run=0;
      for(let r=2;r<=105;r+=2){
        const xx=m.x+x*r,zz=m.z+z*r;
        if(this.schoolAt(xx,zz,1)||!this.clear(xx,zz)){
          run=0;continue;
        }
        run+=2;
        if(run<6||run-.08*r-k*.25<=score)continue;
        if(this.height(xx,zz)===null)continue;
        score=run-.08*r-k*.25;
        best={x:xx,z:zz,y:.09,yaw:-a,pitch:m.name==='嘉定校区图书馆'?.39:clamp((m.y*.39-1.65)/r,.012,.44)};
        if(run>=gap)return best;
      }
    }
    return best??this.safe(m.x,m.z,8);
  }
  destinations(){
    const add=(group,name,s,x,z,yaw,f=0,pitch=0)=>{
      this.places.push({group,name,...toWorld(s,x,z),y:mid(s,f),yaw:yaw+s.a,pitch});
    };
    const ref=this.schools[0];
    for(const s of this.schools){
      const r=s.demo;
      const wing=s.name==='复楼'?(s.index===3?' · 南翼':' · 北翼'):'';
      add('教学楼 · 进入教室',s.name+wing+' '+roomCode(r,0),s,r.x+r.w/2-1,r.z,-PI/2,0,-.075);
    }
    add('步行起点',ref.name+' · 走廊',ref,ref.lobby,0,PI/2);
    add('步行起点',ref.name+' · 楼梯',ref,ref.hw-CORE+1.54,.45,0,0,.18);
    add('步行起点',ref.name+' · 顶层',ref,ref.lobby,0,-PI/2,ref.n-1);
    for(const s of this.schools){
      const {x,z}=toWorld(s,s.lobby,s.hd+6);
      const p=this.safe(x,z);
      if(p)this.places.push({...p,group:'楼外入口',name:s.name+(s.name==='复楼'?(s.index===3?'南翼':'北翼'):'')+'门前',yaw:s.a,pitch:.14});
    }
    const room=ref.demo,front=room.x-room.w/2;
    add('观察细节',ref.name+' · 板书与屏幕',ref,front+2.48,room.z-.85,-PI/2-.18,0,.056);
    add('观察细节',ref.name+' · 从讲台看座位',ref,front+1.16,room.z-1.72,PI/2+.17,0,-.135);
    for(const m of this.data.landmarks){
      const p=this.viewpoint(m);
      if(p)this.places.push({...p,group:'校园地标',name:m.name});
    }
  }
  jump(target){
    const p=typeof target==='number'?this.places[target]:this.safe(target.x,target.z);
    if(!p)return false;
    const {x,z,y,yaw,pitch}=p;
    Object.assign(this,{x,z,y,yaw,pitch,standing:null});
    return true;
  }
  context(){
    const a=this.schoolAt(this.x,this.z);
    if(!a)return null;
    const {s,x,z}=a,f=floorIndex(s,this.y);
    return {...a,f,r:inRoom(s,x,z)};
  }
  nearby(a){
    if(!a?.r)return null;
    const {s,r,x,z,f}=a;
    let best=1.7,target=null;
    for(const p of fittings(s,r,f).seats){
      const u=r.x-r.side*p.x,v=r.z-r.side*p.z,d=Math.hypot(u-x,v-z);
      if(d<best){best=d;target={...toWorld(s,u,v),yaw:s.a+r.side*PI/2,pitch:.012}}
    }
    return target;
  }
  seat(){
    if(this.standing){
      Object.assign(this,this.standing);
      this.standing=null;return true;
    }
    const p=this.nearby(this.context());
    if(!p)return false;
    const {x,z,yaw,pitch}=this;
    this.standing={x,z,yaw,pitch};
    Object.assign(this,p);return true;
  }
  state(){
    const a=this.context();
    let location=this.campus==='siping'?'四平路校区':'嘉定校区';
    if(a){
      const {s,r,f,x,z}=a;
      const label=r?roomCode(r,f):stairSide(s,x)?'楼梯':Math.abs(x-s.lobby)<s.halfLobby?'门厅':'走廊';
      location=s.name+' · '+label;
    }else{
      let range=85;
      for(const m of this.data.landmarks){
        const d=dist(m,this);
        if(d<range){location=m.name+'附近';range=d}
      }
    }
    return {x:this.x,z:this.z,y:this.y+(this.standing?1.17:1.63),yaw:this.yaw,pitch:this.pitch,
      location,floor:a?a.f+1:0,seat:this.standing?'起立':this.nearby(a)?'坐下':''};
  }
  move(x,z){
    const h=this.height(x,z,this.y);
    if(h===null||Math.abs(h-this.y)>.29)return false;
    this.x=x;this.z=z;this.y=h;
    return true;
  }
  tick(input,dt){
    const {forward,right,yaw,pitch,run}=input;
    this.yaw+=yaw;this.pitch=clamp(this.pitch+pitch,-1.43,1.43);
    if(this.standing||(!forward&&!right))return !!(yaw||pitch);
    const d=Math.min(.09,dt)*(run?5.5:1.64),n=Math.max(1,Math.ceil(d/.075));
    const c=Math.cos(this.yaw),s=Math.sin(this.yaw);
    const dx=(s*forward+c*right)*d/n,dz=(-c*forward+s*right)*d/n;
    const a=this.schoolAt(this.x,this.z,1);
    // Slide along a wall in building coordinates even when its footprint is rotated.
    const along=a?(dx*a.s.c+dz*a.s.s):dx;
    const ax=a?along*a.s.c:dx,az=a?along*a.s.s:0;
    for(let i=0;i<n;i++){
      if(!this.move(this.x+dx,this.z+dz)){
        this.move(this.x+ax,this.z+az);
        this.move(this.x+dx-ax,this.z+dz-az);
      }
    }
    return true;
  }
}
