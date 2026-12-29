// Input is camera-relative. Positive yaw turns right, positive pitch looks up.
const $ = id => document.getElementById(id);
const names = { siping:'四平路校区', jiading:'嘉定校区' };
const directions = ['北','东北','东','东南','南','西南','西','西北'];
const rad = Math.PI / 180;
const coarse = () => matchMedia('(any-pointer:coarse),(max-width:680px)').matches;
const codeFor = hash => hash==='#jiading'?'jiading':'siping';

export function createUI({campus, onJump, onReset, onSeat, onZoom}) {
  const canvas=$('view'), pad=$('pad'), travel=$('travel'), help=$('help');
  const keys=new Set();
  const hud=$('hud'), loading=$('loading'), still=$('fallback');
  const blocksMovement=()=>hud.hidden||travel.open||help.open||document.hidden;
  const locked=()=>document.pointerLockElement===canvas;
  const changed=(el,value)=>{ if(el.textContent!==value)el.textContent=value };
  let yaw=0,pitch=0,lastInput=performance.now(), joyX=0,joyY=0, run=false;
  let joy=null,drag=null, pose=null, atlas=null, north=0, seat='', hintTimer;
  let startingHash=codeFor(location.hash);

  document.title=names[campus]+'漫游 · 同济大学';
  $('campus-title').textContent='同济大学 · '+names[campus];
  $('tag').textContent=names[campus]+' · ';
  $('back').href='./?v=grounds1#'+campus;
  const active=$('campuses').querySelector('a[href="#'+campus+'"]');
  if(active)active.setAttribute('aria-current','page');
  for(const link of $('campuses').querySelectorAll('a')){
    link.addEventListener('click',e=>{
      if(codeFor(link.getAttribute('href'))===campus){
        e.preventDefault();travel.close();
      }
    });
  }
  window.addEventListener('hashchange',()=>{
    if(codeFor(location.hash)!==startingHash)location.reload();
  });

  function hint(text,time=2700) {
    clearTimeout(hintTimer);
    $('hint').hidden=false;$('hint').textContent=text;
    hintTimer=setTimeout(()=>$('hint').hidden=true,time);
  }
  function setRun(value) {
    run=value;
    $('sprint').setAttribute('aria-pressed',String(run));
  }
  function endJoystick() {
    joy=null;joyX=joyY=0;
    $('nub').style.transform='';
  }
  function clear() {
    keys.clear();yaw=pitch=0;drag=null;endJoystick();
    lastInput=performance.now();
  }
  function unlock() {
    if(locked())document.exitPointerLock?.();
  }
  function lockError() {
    hint('浏览器未允许锁定鼠标，可按住左键拖动转向。');
  }
  function toggleLock() {
    if(locked()){unlock();return}
    if(blocksMovement()||!canvas.requestPointerLock)return;
    try{
      canvas.requestPointerLock()?.catch(lockError);
    }catch{lockError()}
  }
  if(!canvas.requestPointerLock){$('lock').hidden=true;$('lock-tip').hidden=true}
  document.addEventListener('pointerlockerror',lockError);
  document.addEventListener('pointerlockchange',()=>{
    clear();
    $('lock').setAttribute('aria-pressed',String(locked()));
    $('look-info').innerHTML=locked()?'<kbd>Esc</kbd> 释放鼠标':'<svg><use href="#cursor"/></svg>拖动转向';
  });
  document.addEventListener('mousemove',e=>{
    if(!locked()||blocksMovement())return;
    yaw+=e.movementX*.00225;
    pitch-=e.movementY*.00225;
  });
  function showDialog(dialog){
    if(dialog.open){dialog.close();return}
    if(hud.hidden)return;
    unlock();clear();
    $('hint').hidden=true;
    dialog.showModal();
    if(dialog===travel){
      $('destinations').scrollTop=0;
      requestAnimationFrame(()=>atlas?.draw());
    }
  }
  for(const d of [travel,help]){
    d.querySelector('[data-close]').onclick=()=>d.close();
    d.addEventListener('close',()=>{
      clear();
      canvas.focus({preventScroll:true});
    });
    d.addEventListener('click',e=>{
      if(e.target!==d)return;
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
    });
  }
  let zoom=1;
  function setZoom(value){
    if(zoom===value)return;
    zoom=value;
    const button=$('zoom');
    button.setAttribute('aria-pressed',String(zoom>1));
    button.title=zoom>1?'恢复视角（F）':'放大细节（F）';
    onZoom(zoom);
  }
  $('zoom').onclick=()=>setZoom(3-zoom);
  function jump(dest){
    setZoom(1);
    if(travel.open)travel.close();
    clear();setRun(false);
    onJump(dest);
  }
  function reset() {
    clear();setRun(false);setZoom(1);onReset();
    hint('已回到起点',1500);
  }
  function useSeat(){
    if(!seat||blocksMovement())return;
    clear();setRun(false);onSeat?.();
  }
  $('where').onclick=$('radar').onclick=()=>showDialog(travel);
  $('reset').onclick=reset;
  $('lock').onclick=toggleLock;
  $('instructions').onclick=()=>showDialog(help);
  $('sprint').onclick=()=>setRun(!run);
  $('use').onclick=useSeat;

  const lookupField=$('lookup');
  const motion=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'];
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing||e.target===lookupField||hud.hidden)return;
    const key=e.code;
    if(key==='Escape'){unlock();return}
    if(!e.repeat&&((key==='KeyM'&&!help.open)||(key==='KeyH'&&!travel.open))){
      e.preventDefault();showDialog(key==='KeyH'?help:travel);return;
    }
    if(blocksMovement())return;
    if(motion.includes(key)){
      keys.add(key);
      if(!key.startsWith('Shift'))e.preventDefault();
    }else if(!e.repeat){
      if(key==='KeyE')useSeat();
      if(key==='KeyR')reset();
      if(key==='KeyL')toggleLock();
      if(key==='KeyF')setZoom(3-zoom);
    }
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{clear();setRun(false)});
  document.addEventListener('visibilitychange',()=>{clear();setRun(false)});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    if(blocksMovement()||locked()||drag||e.button!==0)return;
    canvas.focus({preventScroll:true});
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.setPointerCapture(e.pointerId);
    $('hint').hidden=true;
  });
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId||locked()||blocksMovement())return;
    const sensitivity=e.pointerType==='touch' ? Math.min(.007,2.9/Math.min(innerWidth,innerHeight)) : .0036;
    yaw+=(e.clientX-drag.x)*sensitivity;
    pitch-=(e.clientY-drag.y)*sensitivity*.88;
    drag.x=e.clientX;drag.y=e.clientY;
  });
  function joystick(e){
    if(e.pointerId!==joy)return;
    const rect=pad.getBoundingClientRect(), x=e.clientX-rect.left-rect.width/2, y=e.clientY-rect.top-rect.height/2;
    const distance=Math.hypot(x,y), radius=rect.width*.32, amount=Math.min(1,distance/radius);
    const cx=x/(distance||1),cy=y/(distance||1);
    const speed=Math.max(0,(amount-.12)/.88);
    joyX=cx*speed;joyY=-cy*speed;
    $('nub').style.transform='translate('+(cx*amount*radius)+'px,'+(cy*amount*radius)+'px)';
  }
  pad.addEventListener('pointerdown',e=>{
    if(blocksMovement()||joy!==null)return;
    joy=e.pointerId;pad.setPointerCapture(e.pointerId);
    $('hint').hidden=true;joystick(e);
  });
  pad.addEventListener('pointermove',joystick);
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    pad.addEventListener(event,e=>{if(e.pointerId===joy)endJoystick()});
    canvas.addEventListener(event,e=>{if(e.pointerId===drag?.id)drag=null});
  }
  const held=key=>Number(keys.has(key));
  function read() {
    const now=performance.now(),dt=Math.min(.08,(now-lastInput)/1000);
    lastInput=now;
    if(blocksMovement())return {forward:0,right:0,yaw:0,pitch:0,run:false};
    const f=held('KeyW')-held('KeyS')+joyY, r=held('KeyD')-held('KeyA')+joyX;
    const mag=Math.max(1,Math.hypot(f,r));
    const snapshot={
      forward:f/mag,right:r/mag,
      yaw:yaw+dt*1.72*(held('ArrowRight')-held('ArrowLeft')),
      pitch:pitch+dt*1.25*(held('ArrowUp')-held('ArrowDown')),
      run:run||keys.has('ShiftLeft')||keys.has('ShiftRight')
    };
    yaw=pitch=0;
    snapshot.yaw/=zoom;snapshot.pitch/=zoom;
    return snapshot;
  }
  function ready(data,places){
    if(!still.hidden)return;
    north=(data.north||0)*rad;
    atlas=makeAtlas(data,places,north,jump,()=>pose);
    hud.hidden=false;loading.hidden=true;
    clear();
    update(pose||{location:'校园漫游',yaw:0,x:0,z:0,floor:0});
    if(coarse())hint('左侧摇杆行走，滑动画面转向。',3600);
  }
  function update(state) {
    pose=state;
    if(hud.hidden)return;
    const f=Number(state.floor||0);
    $('scope').classList.toggle('indoor',f>0);
    changed($('level'),f?f+'F · 室内为尺度示意':'校园漫游');
    changed($('name'),state.location||'校园漫游');
    if(seat!==(state.seat||'')){
      seat=state.seat||'';
      $('use').hidden=!seat;
      $('use').querySelector('span').textContent=seat;
    }
    const angle=((state.yaw-north)/rad%360+360)%360;
    const deg=Math.round(angle)%360;
    changed($('bearing'),directions[Math.round(angle/45)%8]+' · '+deg+'°');
    const transform='rotate('+deg+'deg)';
    if($('needle').style.transform!==transform)$('needle').style.transform=transform;
    atlas?.drawMini();
  }
  function progress(text) {
    $('phase').textContent=text;
  }
  function fallback(text){
    unlock();clear();
    travel.close();help.close();
    loading.hidden=true;hud.hidden=true;still.hidden=false;
    $('reason').textContent=text||'当前设备无法开启三维漫游，正在显示室内效果图。';
    const preview=id=>{
      document.title=names[id]+'室内预览 · 同济大学';
      $('still-title').textContent=names[id]+' · 室内示意';
      $('still-back').href='./#'+id;
      $('still').alt=names[id]+'教室尺度示意';
      $('still').src='./walk/'+id+'-room.jpg?v=hd1';
      for(const btn of $('still-tabs').querySelectorAll('button')){
        btn.setAttribute('aria-pressed',String(btn.dataset.choice===id));
        btn.onclick=()=>{
          if(startingHash===btn.dataset.choice)return;
          startingHash=btn.dataset.choice;
          history.replaceState(null,'','#'+startingHash);
          preview(startingHash);
        };
      }
    };
    preview(campus);
  }
  return {canvas,read,ready,update,progress,fallback};
}

// Draw the static north-up campus plan once. Both the minimap and the travel
// dialog sample that same image, including the offset Zhangwu parcel.
function makeAtlas(data, places, north, jump, state){
  const map=$('map'),mini=$('mini'),dialog=$('travel'),list=$('destinations');
  const c=Math.cos(north),s=Math.sin(north);
  const project=(x,z)=>[x*c+z*s,-x*s+z*c];
  const unproject=(u,v)=>({x:u*c-v*s,z:u*s+v*c});
  const bounds=data.land.flat().map(([x,z])=>project(x,z));
  const xs=bounds.map(p=>p[0]),ys=bounds.map(p=>p[1]);
  const left=Math.min(...xs)-10,top=Math.min(...ys)-10;
  const width=Math.max(...xs)-left+10,height=Math.max(...ys)-top+10;
  const cache=document.createElement('canvas');
  const ppu=Math.min(1.35,2200/Math.max(width,height));
  cache.width=Math.ceil(width*ppu);cache.height=Math.ceil(height*ppu);
  const bg=cache.getContext('2d');
  bg.scale(ppu,ppu);bg.translate(-left,-top);bg.rotate(-north);
  const path=pts=>{
    bg.beginPath();
    for(const [x,z] of pts)bg.lineTo(x,z);
  };
  const fill=(pts,color,stroke)=>{
    path(pts);bg.closePath();bg.fillStyle=color;bg.fill();
    if(stroke){bg.strokeStyle=stroke;bg.lineWidth=1.1;bg.stroke()}
  };
  for(const ring of data.land)fill(ring,'#c9dfc5','#a4c4a6');
  for(const ring of data.water)fill(ring,'#80c8cd');
  bg.fillStyle='#9fc49a';
  for(const [x,z,h,kind] of data.trees){
    bg.fillStyle=kind==='cherry'?'#e9aabd':kind==='willow'?'#9bbb71':'#9fc49a';
    bg.beginPath();bg.arc(x,z,h*.28,0,Math.PI*2);bg.fill();
  }
  bg.lineJoin='round';bg.lineCap='round';
  for(const road of data.roads){
    path(road.points);
    bg.strokeStyle=road.kind==='path'?'#f7f0d9':'#fdfdf6';
    bg.lineWidth=road.w;bg.stroke();
  }
  for(const ring of data.bridges)fill(ring,'#fff9ec','#bdc5b9');
  for(const b of data.buildings)fill(b.poly,'#a7b7b1','#879e98');
  for(const school of data.schools){
    bg.save();bg.translate(school.x,school.z);bg.rotate(school.angle*rad);
    bg.fillStyle='#327e74';bg.fillRect(-school.w/2,-school.d/2,school.w,school.d);
    bg.restore();
  }

  const coords=places.map(({x,z})=>project(x,z));
  const options=[];
  let lastGroup,marked=-1,box, lastMiniTime=-Infinity, miniTimer, lastX,lastZ,lastAngle,lastFloor;
  function mark(i){
    if(marked===i)return;
    options[marked]?.classList.remove('marked');
    marked=i;
    options[i]?.classList.add('marked');
    draw();
  }
  list.replaceChildren();
  const labels=new Map(),lookup=$('lookup');
  const ranked=places.map(({name,group},i)=>({name,group,i}));
  const groups=['主轴与花径','校园地标','教学楼 · 进入教室','楼外入口','步行起点','观察细节','运动场 · 模型编号','建筑外观'];
  ranked.sort((a,b)=>groups.indexOf(a.group)-groups.indexOf(b.group));
  ranked.forEach(({name,group,i},order)=>{
    if(group&&group!==lastGroup){
      const label=document.createElement('h3');
      label.textContent=group;list.append(label);labels.set(group,label);
    }
    lastGroup=group;
    const b=document.createElement('button');
    const num=document.createElement('em');
    num.textContent=String(order+1).padStart(2,'0');
    b.append(num,name);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.innerHTML='<use href="#go"/>';b.append(svg);
    b.onfocus=()=>mark(i);
    b.onpointerenter=e=>{if(e.pointerType!=='touch')mark(i)};
    b.onclick=()=>jump(i);
    list.append(b);options[i]=b;
  });
  const visible=i=>!options[i].hidden&&(!['运动场 · 模型编号','建筑外观'].includes(places[i].group)||lookup.value.trim()||i===marked);
  lookup.oninput=()=>{
    const needle=lookup.value.trim().toLowerCase(),found=new Set();
    let first=-1;
    for(const {i,name,group} of ranked){
      const show=(name+' '+group).toLowerCase().includes(needle);
      options[i].hidden=!show;
      if(show){found.add(group);if(first<0)first=i}
    }
    for(const [group,label] of labels)label.hidden=!found.has(group);
    $('noresults').hidden=first>=0;
    list.scrollTop=0;mark(needle?first:-1);requestAnimationFrame(draw);
  };
  lookup.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing){
      const target=ranked.find(({i})=>!options[i].hidden);
      if(target)jump(target.i);
    }
  };
  dialog.addEventListener('close',()=>{lookup.value='';lookup.oninput()});
  list.onpointerleave=()=>mark(-1);
  dialog.addEventListener('close',()=>mark(-1));

  function ground(ctx,cx,cy,scale,w,h){
    ctx.fillStyle='#e6eee7';ctx.fillRect(0,0,w,h);
    ctx.drawImage(cache,cx+left*scale,cy+top*scale,width*scale,height*scale);
  }
  function arrow(ctx,x,y,yaw,size){
    ctx.save();ctx.translate(x,y);ctx.rotate(yaw-north);ctx.scale(size/12,size/12);
    ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(10,10);ctx.lineTo(0,6);ctx.lineTo(-10,10);ctx.closePath();
    ctx.lineJoin='round';ctx.strokeStyle='#fff';ctx.lineWidth=3.7;ctx.stroke();
    ctx.fillStyle='#ce572c';ctx.fill();ctx.restore();
  }
  // Reuse each classroom's dimensions and orientation from architecture.layout.
  // Doors are open segments in the corridor walls. The lobby opens outdoors on 1F.
  function floorPlan(ctx,pose,scale){
    for(const b of data.schools){
      if(!b.rooms?.length)continue;
      const dx=pose.x-b.x,dz=pose.z-b.z;
      const x=dx*b.c+dz*b.s,z=dz*b.c-dx*b.s;
      if(Math.abs(x)>b.hw+.5||Math.abs(z)>b.hd+.5)continue;
      ctx.save();ctx.translate(mini.width/2,mini.height/2);
      ctx.scale(scale,scale);ctx.rotate(b.a-north);ctx.translate(-x,-z);
      const paper='#fffdf3',wall='#315b56';
      ctx.fillStyle=paper;ctx.fillRect(-b.hw,-b.hd,b.w,b.d);
      ctx.strokeStyle=wall;ctx.lineWidth=.48;ctx.strokeRect(-b.hw,-b.hd,b.w,b.d);
      if(pose.floor===1){
        for(const sign of [-1,1])ctx.fillRect(b.lobby-1.74,sign*b.hd-.45,3.48,.9);
      }
      for(const room of b.rooms){
        const left=room.x-room.w/2,top=room.z-room.d/2;
        const inside=Math.abs(x-room.x)<room.w/2&&Math.abs(z-room.z)<room.d/2;
        ctx.fillStyle=inside?'#97d5c3':'#d4e7df';
        ctx.fillRect(left,top,room.w,room.d);
        ctx.strokeRect(left,top,room.w,room.d);
        ctx.fillStyle=paper;
        for(const side of [-1,1]){
          const door=room.x+side*(room.w/2-1.2);
          ctx.fillRect(door-.675,room.z-room.side*room.d/2-.38,1.35,.76);
        }
      }
      const core=b.hw-b.bands.at(-1)[1];
      for(const side of b.cores){
        const left=side<0?-b.hw:b.hw-core;
        ctx.fillStyle=wall;ctx.fillRect(left,1.72,core,b.hd-1.72);
        for(let step=0;step<6;step++)ctx.fillRect(left+.4,-5.35+step*.65,core-.8,.29);
      }
      ctx.restore();
      break;
    }
  }
  function drawMini(){
    const pose=state(),now=performance.now();
    if(!pose||dialog.open)return;
    const {x,z,yaw,floor}=pose;
    if(x===lastX&&z===lastZ&&yaw===lastAngle&&floor===lastFloor)return;
    // Some renderers suspend after motion. Preserve the final update even if it
    // lands between map frames, particularly on the first placement or a jump.
    if(now-lastMiniTime<50){
      if(!miniTimer)miniTimer=setTimeout(()=>{miniTimer=null;drawMini()},50-(now-lastMiniTime));
      return;
    }
    lastX=x;lastZ=z;lastAngle=yaw;lastFloor=floor;lastMiniTime=now;
    const [u,v]=project(x,z),w=mini.width,h=mini.height;
    const scale=w/(floor?38:203);
    const ctx=mini.getContext('2d');
    ground(ctx,w/2-u*scale,h/2-v*scale,scale,w,h);
    if(floor)floorPlan(ctx,pose,scale);
    arrow(ctx,w/2,h/2,yaw,floor?20:26);
    ctx.textAlign='center';ctx.font='bold 25px system-ui';ctx.strokeStyle='#fbfdf8';ctx.lineWidth=6;
    ctx.strokeText('N',w/2,37);ctx.fillStyle='#143d39';ctx.fillText('N',w/2,37);
  }
  function draw(){
    const w=map.clientWidth,h=map.clientHeight;
    if(!dialog.open||!w||!h)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    map.width=Math.ceil(w*dpr);map.height=Math.ceil(h*dpr);
    const ctx=map.getContext('2d');ctx.scale(dpr,dpr);
    const scale=Math.min((w-24)/width,(h-49)/height);
    const cx=(w-width*scale)/2-left*scale,cy=(h-28-height*scale)/2-top*scale;
    box={cx,cy,scale};
    ground(ctx,cx,cy,scale,w,h);
    ctx.fillStyle='#33746a';ctx.font='bold 11px system-ui';ctx.fillText('N ↑',13,21);
    for(const [i,[u,v]] of coords.entries()){
      if(!visible(i))continue;
      ctx.beginPath();ctx.arc(cx+u*scale,cy+v*scale,3.25,0,Math.PI*2);
      ctx.fillStyle='white';ctx.fill();ctx.strokeStyle='#33746a';ctx.lineWidth=1.4;ctx.stroke();
    }
    const pose=state();
    if(pose){
      const [u,v]=project(pose.x,pose.z);
      arrow(ctx,cx+u*scale,cy+v*scale,pose.yaw,10);
    }
    if(marked>=0){
      const [u,v]=coords[marked],x=cx+u*scale,y=cy+v*scale;
      ctx.beginPath();ctx.arc(x,y,5.8,0,Math.PI*2);
      ctx.fillStyle='#0b6960';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke();
      const name=places[marked].name;
      ctx.font='600 12px system-ui, sans-serif';ctx.textAlign='center';
      const l=Math.min(w-14,ctx.measureText(name).width+16);
      const mid=Math.min(w-7-l/2,Math.max(7+l/2,x));
      const y0=y<40?y+12:y-37;
      ctx.fillStyle='#103c38';ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(mid-l/2,y0,l,25,6);else ctx.rect(mid-l/2,y0,l,25);
      ctx.fill();ctx.fillStyle='white';ctx.fillText(name,mid,y0+17,l-10);
    }
  }
  function hit(e,range){
    if(!box)return -1;
    const {cx,cy,scale}=box;
    let id=-1,best=range;
    coords.forEach(([u,v],i)=>{
      if(!visible(i))return;
      const d=Math.hypot(e.offsetX-cx-u*scale,e.offsetY-cy-v*scale);
      if(d<best){best=d;id=i}
    });
    return id;
  }
  map.onpointermove=e=>{if(e.pointerType!=='touch')mark(hit(e,10))};
  map.onpointerleave=()=>mark(-1);
  map.onclick=e=>{
    if(!box)return;
    const idx=hit(e,coarse()?12:9);
    if(idx>=0){jump(idx);return}
    const {cx,cy,scale}=box;
    const u=(e.offsetX-cx)/scale,v=(e.offsetY-cy)/scale;
    if(u<left||v<top||u>left+width||v>top+height)return;
    const pixel=bg.getImageData(Math.floor((u-left)*ppu),Math.floor((v-top)*ppu),1,1);
    if(pixel.data[3])jump(unproject(u,v));
  };
  window.addEventListener('resize',()=>{if(dialog.open)draw()});
  return {draw,drawMini};
}
