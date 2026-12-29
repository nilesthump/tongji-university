// Surface samples in metres. Images and authors are listed in materials.md.
// The same projection is used by WebGL, software rendering and glTF export.
import * as T from './three.module.js';
const library=new Map();
export const samples={
  brick:['brick',1,.93,0,.70],clay:['brick',1,.84,0,.52],
  plaster:['plaster',1.6,.91,0,.2],plasterCeil:['plaster',1.6,.91,0,.14],
  concrete:['concrete',2.5,.84,0,.5],stone:['concrete',2.5,.79,0,.37],
  marble:['granite',1.8,.31,0,.16],terrazzo:['terrazzo',2.4,.39,0,.16],
  whiteTile:['plaster',1,.32,0,.07],tile:['terrazzo',2.4,.42,0,.28],
  oak:['oak',1.83,.48,0,.18],wood:['birch',.69,.4,0,.16],birch:['birch',.68,.39,0,.14],
  walnut:['walnut',1.3,.46,0,.2],metal:[null,0,.38,.55],aluminum:[null,0,.34,.73],
  plastic:[null,0,.41,0],fabric:[null,0,.89,0],chalk:[null,0,.91,0],
  leather:[null,0,.51,0],blueglass:[null,0,.22,.22],
  asphalt:['asphalt',3.8,.93,0,.73],lawn:['grass',3.5,.95,0,.58],
  walkstone:['paving',3.4,.88,0,.58],bark:['bark',1.2,.91,0,.53]
};
const plain={metal:0x566268,aluminum:0xc8caca,plastic:0xe4e3dc,fabric:0xb9c9d3,
  chalk:0x20463e,leather:0x583e33,blueglass:0x698897};
export const sampled=name=>library.get(name);
export async function loadSurfaces(read,decode,full=true,mode='all'){
  const jobs=[];
  await Promise.all((mode==='indoor'?['inside']:['inside','outside']).map(async slot=>{
    const data=new Uint8Array(await read(new URL('./maps/'+slot+'.pack',import.meta.url)));
    let start=data.indexOf(10)+1;
    for(const [id,len] of JSON.parse(new TextDecoder().decode(data.subarray(0,start-1)))){
      const raw=data.subarray(start,start+len);
      start+=len;
      if(library.has(id)||(!full&&id.includes('-')))continue;
      jobs.push(async()=>{
        const img=await decode(raw);
        const canvas=document.createElement('canvas');
        canvas.width=img.width;canvas.height=img.height;
        canvas.getContext('2d').drawImage(img,0,0);
        img.close?.();
        const tex=new T.CanvasTexture(canvas);
        if(!id.includes('-'))tex.colorSpace=T.SRGBColorSpace;
        tex.name=id;tex.anisotropy=4;
        tex.wrapS=tex.wrapT=T.RepeatWrapping;
        if(typeof window==='undefined')tex.userData.jpeg=raw;
        library.set(id,tex);
      });
    }
    if(start!==data.length)throw Error('Incomplete surface pack '+slot);
  }));
  await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()()}));
}
export function projection(x,y,z,nx,ny,nz,metres){
  const sx=Math.abs(nx),sy=Math.abs(ny),sz=Math.abs(nz);
  if(sy>=sx&&sy>=sz)return [x/metres,-Math.sign(ny)*z/metres];
  return [(sx>sz?-Math.sign(nx)*z:Math.sign(nz)*x)/metres,y/metres];
}
export function finish(key,grain){
  const [image,size,rough,metal,bump]=samples[key]||[null,0,.62,0,0];
  const map=sampled(image);
  const m=new T.MeshStandardMaterial({color:plain[key]??0xffffff,metalness:metal,roughness:rough});
  m.name=key;
  if(!map){
    if(image)m.map=grain(key);
    return m;
  }
  m.map=map;
  m.userData.metres=size;
  const normal=sampled(image+'-n'),roughness=sampled(image+'-r');
  if(normal){m.normalMap=normal;m.normalScale.set(bump,bump)}
  if(roughness){m.roughnessMap=roughness;m.roughness=Math.min(1,rough*1.48)}
  // Use building-local coordinates. Mortar lines continue across adjacent piers.
  m.customProgramCacheKey=()=>String(size);
  m.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 P=(instanceMatrix*vec4(position,1.)).xyz/${size.toFixed(4)};
        vec3 N=mat3(instanceMatrix)*normal;
        vec3 A=abs(N);
        vMapUv=(A.y>=A.x && A.y>=A.z) ? vec2(P.x,-sign(N.y)*P.z):
          vec2(A.x>A.z ? -sign(N.x)*P.z:sign(N.z)*P.x,P.y);
        #ifdef USE_NORMALMAP
          vNormalMapUv=vMapUv;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv=vMapUv;
        #endif
      #endif
    `);
  };
  return m;
}
