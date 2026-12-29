import * as T from './three.module.js';
import {loadSurfaces} from './finishes.js';
import {World} from './motion.js';
import {CampusScene} from './scene.js';
import {createUI} from './ui.js';

const campus=location.hash==='#jiading'?'jiading':'siping';
const initial=new URLSearchParams(location.search).get('start');
let zoom=1,world,dirty=true,stopped=false;
const ui=createUI({campus,
  onZoom:value=>{zoom=value;dirty=true},
  onJump:p=>{world?.jump(p);dirty=true},
  onReset:()=>{world?.start(initial);dirty=true},
  onSeat:()=>{world?.seat();dirty=true}
});
const {canvas}=ui;
const fetchAsset=async(path,format)=>{
  const response=await fetch(path);
  if(!response.ok)throw Error(path+' HTTP '+response.status);
  return response[format]();
};

async function start(){
  ui.progress('正在读取校园模型和步行路线…');
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
  const [data,glb]=await Promise.all([
    fetchAsset('./walk/'+campus+'.json?v=grounds1','json'),
    fetchAsset('./models/'+campus+'.glb?v=grounds1','arrayBuffer'),
    loadSurfaces(url=>fetchAsset(url,'arrayBuffer'),raw=>createImageBitmap(new Blob([raw],{type:'image/jpeg'}),
      {colorSpaceConversion:'none'}),!!gl).catch(e=>console.warn('Using procedural finishes',e))
  ]);
  world=new World(data,campus);
  world.start(initial);
  let renderer;
  if(gl){
    renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();
      stopped=true;
      ui.fallback('图形设备已断开，刷新页面可重新进入。');
    });
  }else{
    const {SoftwareRenderer}=await import('./software.js');
    renderer=new SoftwareRenderer(canvas);
  }
  ui.progress('正在加载建筑立面、路网和树木…');
  await new Promise(resolve=>requestAnimationFrame(resolve));
  const view=new CampusScene(world,glb,!gl);
  let w,h,shown=false,sharpenAt=Infinity;
  const resize=()=>{
    w=Math.max(1,canvas.clientWidth||innerWidth);h=Math.max(1,canvas.clientHeight||innerHeight);
    if(gl)renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(2450000/(w*h))));
    renderer.setSize(w,h,false);view.size(w,h);dirty=true;
  };
  resize();
  addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{dirty=true});
  let t0=performance.now();
  function frame(t){
    if(stopped)return;
    try{
      const dt=Math.max(0,t-t0)/1000;t0=t;
      if(!document.hidden&&(world.tick(ui.read(),dt)||dirty)){
        const state=world.state();
        if(view.camera.zoom!==zoom){
          view.camera.zoom=zoom;
          view.camera.updateProjectionMatrix();
        }
        view.update(state,dirty);
        if(!gl)renderer.setSize(w,h);
        if(gl&&view.relight)renderer.shadowMap.needsUpdate=true;
        renderer.render(view.scene,view.camera);
        view.relight=false;ui.update(state);dirty=false;
        if(!shown){ui.ready(data,world.places);shown=true}
        if(!gl)sharpenAt=performance.now()+320;
      }else if(!document.hidden&&!gl&&t>=sharpenAt){
        // A stationary observer gets a sharper frame without paying its
        // rasterization cost on every step or camera movement.
        sharpenAt=Infinity;
        const ratio=Math.min(devicePixelRatio||1,2);
        renderer.setSize(w*ratio,h*ratio,true);
        renderer.render(view.scene,view.camera);
      }
      requestAnimationFrame(frame);
    }catch(error){fail(error)}
  }
  requestAnimationFrame(frame);
}
function fail(error){
  console.error(error);
  stopped=true;
  ui.fallback('未能加载实时场景，请刷新重试。下方为同一模型的室内视图。');
}
start().catch(fail);
