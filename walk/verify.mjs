// Node 24. Exercise navigation using the same collision checks as the viewer.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {World,fittings} from './motion.js';
import {BASE,CORE,HALL,LAND,mid,roomCode} from './architecture.js';
import {toLocal,toWorld,pointIn} from './geo.js';

for(const campus of ['siping','jiading']){
  const w=new World(JSON.parse(readFileSync(new URL(campus+'.json',import.meta.url))),campus);
  const stats={places:w.places.length,rooms:0,seats:0,flights:0};
  assert.equal(w.schools.length,campus==='siping'?2:10);
  assert.equal(w.places.filter(p=>p.group==='校园地标').length,w.data.landmarks.length);
  assert(w.entry>=0&&w.places.length>=45);
  assert(w.start('room')&&w.state().floor===1);
  assert(w.start(null)&&w.state().floor===0);
  if(campus==='siping'){
    // From outside the gate to the monument, along the exact centreline.
    assert(w.x>343&&Math.abs(w.z+240.49)<1);
    for(let x=w.x;x>218;x-=.15)assert(w.move(x,-240.49),'Gate axis blocked at '+x);
    assert(w.start('axis')&&w.x>206&&w.x<235);
    assert(!w.clear(206.682,-239.61));
    assert(w.start('cherry')&&w.state().location.includes('樱花'));
    assert(w.data.trees.filter(t=>t[3]==='cherry').length>0);
  }
  for(const [i,p] of w.places.entries()){
    assert(w.jump(i));
    assert.notEqual(w.height(p.x,p.z,p.y),null,p.name);
  }
  assert.equal(w.places.filter(p=>p.group.startsWith('运动场')).length,w.data.courts.length);
  for(const b of w.data.courts){
    const angle=b.angle*Math.PI/180;
    if(b.kind==='basketball'){
      const u=.45*b.w+.76;
      assert(!w.clear(b.x+u*Math.cos(angle),b.z+u*Math.sin(angle)));
    }
    if(b.kind==='tennis'||b.kind==='volleyball')assert(!w.clear(b.x,b.z));
  }
  for(const s of w.schools){
    const moveTo=(x,z)=>{
      const q=toLocal(s,w.x,w.z),end=toWorld(s,x,z);
      const n=Math.max(1,Math.ceil(Math.hypot(x-q.x,z-q.z)/.064));
      const startX=w.x,startZ=w.z;
      for(let i=1;i<=n;i++){
        const destX=startX+(end.x-startX)*i/n,destZ=startZ+(end.z-startZ)*i/n;
        assert(w.move(destX,destZ),JSON.stringify({at:s.name,y:w.y,from:q,x,z,blocked:toLocal(s,destX,destZ)}));
      }
    };
    const set=(x,z,f=0)=>Object.assign(w,toWorld(s,x,z),{y:mid(s,f),standing:null});
    const check=(x,z,f=0)=>{const pos=toWorld(s,x,z);return w.height(pos.x,pos.z,mid(s,f))};
    w.jump(s.index);
    const prev=w.state();
    assert(w.seat(),s.name);
    assert.equal(w.state().seat,'起立');
    assert(Math.abs(prev.y-w.state().y-.46)<1e-6);
    w.tick({forward:1,right:0,pitch:0,yaw:0,run:true},.09);
    assert(w.seat());
    assert.deepEqual(w.state(),prev);
    const demo=s.demo;
    moveTo(demo.x+demo.w/2-1.2,demo.z);
    moveTo(demo.x+demo.w/2-1.2,0);
    moveTo(s.lobby,0);
    for(const side of [1,-1]){
      moveTo(s.lobby,side*(s.hd+2.4));
      assert.equal(w.state().floor,0);
      moveTo(s.lobby,0);
      assert.equal(w.state().floor,1);
      assert.equal(check(s.lobby,side*(s.hd-.1),1),null);
    }
    for(const side of s.cores){
      const inner=side*(s.hw-CORE+1.54),outer=side*(s.hw-CORE+4.31);
      const z=-LAND-1;
      for(const up of [true,false]){
        const a=up?inner:outer,b=up?outer:inner;
        for(let i=0;i<s.n-1;i++){
          moveTo(a,0);moveTo(a,z);moveTo(b,z);moveTo(b,0);
          const floor=up?i+1:s.n-i-2;
          assert(Math.abs(w.y-mid(s,floor))<1e-5);
          stats.flights+=2;
        }
      }
    }
    for(let f=0;f<s.n;f++)for(const r of s.rooms){
      stats.rooms++;
      const {seats}=fittings(s,r,f);
      assert(seats.length>=20);
      stats.seats+=seats.length;
      assert.equal(check(r.x,r.side*HALL,f),null);
      assert.equal(check(r.x,r.side*(s.hd-.15),f),null);
      assert.equal(check(r.x+r.w/2,r.z,f),null);
      const seat=seats[0];
      assert.equal(check(r.x-r.side*seat.x,r.z-r.side*seat.z,f),null);
      for(const side of [-1,1]){
        const x=r.x+side*(r.w/2-1.2);
        set(x,0,f);
        moveTo(x,r.side*(HALL+.8));
        assert.equal(w.context().r,r,roomCode(r,f));
        moveTo(x,0);
      }
      set(r.x+r.side*(-r.w/2+1),r.z,f);
      moveTo(r.x,r.z);
    }
  }
  assert(w.data.water.some(ring=>ring.some(([x,z])=>!w.clear(x,z))));
  // Sample the centreline with the full player radius. A vertex-average
  // centroid of the clipped span can lie on a rail or even in the lake.
  stats.spans=0;
  for(const {points,kind} of w.data.roads){
    if(kind!=='bridge')continue;
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i];
      const count=Math.ceil(Math.hypot(u-x,v-z)/.25);
      let n=0,over=0;
      for(let j=0;j<=count;j++){
        const a=x+(u-x)*j/count,b=z+(v-z)*j/count;
        if(!w.data.water.some(ring=>pointIn(ring,a,b)))continue;
        over++;
        if(w.height(a,b)!==null)n++;
      }
      if(over>0&&n===over)stats.spans++;
    }
  }
  if(w.data.walkable.length)assert(stats.spans>0);
  assert.equal(w.height(-1e4,1e4),null);
  console.log(campus,stats);
}
