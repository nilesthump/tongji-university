/**
 * Rebuild the two self-contained glTF 2.0 interiors from the walk-through.
 * Node 24, Noto Sans CJK SC and npm install --no-save --package-lock=false @napi-rs/canvas@1.2.1
 * Run node walk/export-interiors.mjs from the school repository.
 * Set TONGJI_FONT to a .ttf or .otf file when using a custom CJK installation.
 */
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {loadSurfaces,projection} from './finishes.js';
import * as T from './three.module.js';
import {layout, shell, storey, contents, roomCode, BASE} from './architecture.js';

const {createCanvas,GlobalFonts,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas');
if(process.env.TONGJI_FONT&&!GlobalFonts.registerFromPath(process.env.TONGJI_FONT,'Noto Sans CJK SC'))
  throw Error('Cannot load TONGJI_FONT');
globalThis.document={createElement(type){
  if(type==='canvas')return createCanvas(1,1);
  throw Error('Unsupported element: '+type);
}};
// Reject the missing-glyph box even when the installed font has a CJK name.
function glyph(char){
  const canvas=createCanvas(64,64),g=canvas.getContext('2d');
  g.font='600 50px "Noto Sans CJK SC","PingFang SC",sans-serif';
  g.fillText(char,1,53);
  return canvas.toBuffer('image/png');
}
if(glyph('同').equals(glyph('济')))throw Error('Install Noto Sans CJK or set TONGJI_FONT');

await loadSurfaces(readFileSync,bytes=>loadImage(Buffer.from(bytes)),true,'indoor');
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const root=new URL('../models/',import.meta.url);
const pad4=n=>(4-n%4)%4;
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b};
const add=(array,object)=>array.push(object)-1;
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);

class GLB {
  doc={
    asset:{version:'2.0',generator:'Tongji campus walk / export-interiors.mjs'},
    scene:0,scenes:[],nodes:[],cameras:[],meshes:[],materials:[],textures:[],images:[],
    buffers:[],bufferViews:[],accessors:[]
  };
  blocks=[];
  offset=0;
  node(name,props={}){return add(this.doc.nodes,{name,...props})}
  view(data,target){
    const buffer=bytes(data),padding=pad4(buffer.length);
    const i=add(this.doc.bufferViews,{buffer:0,byteOffset:this.offset,byteLength:buffer.length,target});
    this.blocks.push(buffer,Buffer.alloc(padding));
    this.offset+=buffer.length+padding;
    return i;
  }
  accessor(data,type,props={}){
    const size={VEC2:2,VEC3:3,VEC4:4,SCALAR:1}[type];
    const componentType=data instanceof Float32Array?5126:data instanceof Uint16Array?5123:5125;
    const bufferView=this.view(data,type==='SCALAR'?34963:34962);
    return add(this.doc.accessors,{bufferView,componentType,count:data.length/size,type,...props});
  }
  texIndex=new Map();
  photo(map){
    if(this.texIndex.has(map.name))return this.texIndex.get(map.name);
    const bufferView=this.view(map.userData.jpeg);
    const source=add(this.doc.images,{name:map.name,bufferView,mimeType:'image/jpeg'});
    const value={index:add(this.doc.textures,{source})};
    this.texIndex.set(map.name,value);
    return value;
  }
  texture(canvas,name){
    const bufferView=this.view(canvas.toBuffer('image/png'));
    const source=add(this.doc.images,{name,bufferView,mimeType:'image/png'});
    return {index:add(this.doc.textures,{source})};
  }
  material(name,pbr,props={}){
    return add(this.doc.materials,{name,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.78,...pbr},...props});
  }
  save(file){
    this.doc.buffers.push({byteLength:this.offset});
    const json=Buffer.from(JSON.stringify(this.doc));
    const padded=Buffer.concat([json,Buffer.alloc(pad4(json.length),32)]);
    const size=28+padded.length+this.offset;
    const chunks=[Buffer.from('glTF'),u32(2),u32(size),u32(padded.length),Buffer.from('JSON'),padded,
      u32(this.offset),u32(0x004e4942),...this.blocks];
    writeFileSync(file,Buffer.concat(chunks));
    return size;
  }
}

// Pack identical signs once. Each floor uses the same doors and desks but gets
// its own numbers and timetable textures. A two-sided sign keeps wall text
// visible if a viewer applies its own face-culling rules.
function packSigns(glb,images){
  const side=4096,pad=5;
  const lookup=new Map();
  let x=pad,y=pad,row=0,sheet,ctx,slots=[];
  function flush(){
    if(!slots.length)return;
    const name='导视与板书 '+(glb.doc.images.length+1);
    const tex=glb.texture(sheet,name);
    const material=glb.material(name,{baseColorTexture:tex},{
      doubleSided:true,alphaMode:'MASK',alphaCutoff:.24,emissiveTexture:tex,emissiveFactor:[.25,.25,.25]
    });
    for(const slot of slots)slot.material=material;
    slots=[];x=y=pad;row=0;
  }
  for(const img of [...images].sort((a,b)=>b.height-a.height||b.width-a.width)){
    if(x+img.width+pad>side){x=pad;y+=row+2*pad;row=0}
    if(y+img.height+pad>side)flush();
    if(!slots.length){sheet=createCanvas(side,side);ctx=sheet.getContext('2d')}
    ctx.drawImage(img,x,y);
    const slot={u:(x+.5)/side,v:(y+.5)/side,w:(img.width-1)/side,h:(img.height-1)/side};
    slots.push(slot);lookup.set(img,slot);
    x+=img.width+2*pad;row=Math.max(row,img.height);
  }
  flush();
  return lookup;
}

// Bake local instance transforms into indexed triangles, keeping the normal
// matrix distinct from the point matrix for thin boards, pipes and railings.
class Primitive {
  constructor(material){this.material=material}
  pos=[];norm=[];uv=[];color=[];indices=[];
  append(geo,matrix,tint,tile){
    const base=this.pos.length/3;
    const {position,normal,uv}=geo.attributes;
    const normalMatrix=new T.Matrix4().copy(matrix).invert().transpose();
    const p=vec();
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(matrix);
      this.pos.push(p.x,p.y,p.z);
      const px=p.x,py=p.y,pz=p.z;
      p.fromBufferAttribute(normal,i).transformDirection(normalMatrix);
      this.norm.push(p.x,p.y,p.z);
      if(tint)this.color.push(...tint);
      if(tile?.size){
        const [u,v]=projection(px,py,pz,p.x,p.y,p.z,tile.size);
        this.uv.push(u,1-v);
      }else if(tile){
        // Three uses flipY for canvas textures, glTF puts (0,0) at top left.
        this.uv.push(tile.u+uv.getX(i)*tile.w,tile.v+(1-uv.getY(i))*tile.h);
      }
    }
    for(const i of geo.index.array)this.indices.push(i+base);
  }
  encode(glb){
    const p=new Float32Array(this.pos),min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);
    for(let i=0;i<p.length;i++){
      min[i%3]=Math.min(min[i%3],p[i]);max[i%3]=Math.max(max[i%3],p[i]);
    }
    const attributes={
      POSITION:glb.accessor(p,'VEC3',{min,max}),
      NORMAL:glb.accessor(new Float32Array(this.norm),'VEC3')
    };
    if(this.uv.length)attributes.TEXCOORD_0=glb.accessor(new Float32Array(this.uv),'VEC2');
    if(this.color.length)attributes.COLOR_0=glb.accessor(new Uint16Array(this.color),'VEC4',{normalized:true});
    const Index=p.length/3<65536?Uint16Array:Uint32Array;
    const idx=new Index(this.indices);
    if(glb.doc.materials[this.material].normalTexture){
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.BufferAttribute(p,3));
      geom.setAttribute('normal',new T.BufferAttribute(new Float32Array(this.norm),3));
      geom.setAttribute('uv',new T.BufferAttribute(new Float32Array(this.uv),2));
      geom.setIndex(new T.BufferAttribute(idx,1));
      geom.computeTangents();
      const tangent=geom.attributes.tangent;
      // At the caps of cylinders a collapsed UV face can yield no tangent.
      const n=new T.Vector3(),u=new T.Vector3();
      for(let i=0;i<tangent.count;i++){
        u.fromBufferAttribute(tangent,i);
        if(u.lengthSq()>.99)continue;
        n.fromBufferAttribute(geom.attributes.normal,i);
        if(Math.abs(n.y)>.85)u.set(1,0,0);else u.set(0,1,0);
        u.cross(n).normalize();
        tangent.setXYZW(i,u.x,u.y,u.z,1);
      }
      attributes.TANGENT=glb.accessor(tangent.array,'VEC4');
    }
    const indices=glb.accessor(idx,'SCALAR');
    return {attributes,indices,material:this.material};
  }
}
function compile(groups,glb,atlas){
  const materials=new Map(),templates=new Map();
  const unit={u:0,v:0,w:1,h:1};
  function material(m){
    if(materials.has(m))return materials.get(m);
    const name=m.name||'构件原色';
    const pbr={baseColorFactor:[m.color.r,m.color.g,m.color.b,m.opacity]};
    const props={};
    if(m.map)pbr.baseColorTexture=m.map.userData.jpeg?glb.photo(m.map):glb.texture(m.map.image,name);
    if(m.isMeshStandardMaterial){pbr.roughnessFactor=m.roughness;pbr.metallicFactor=m.metalness}
    if(m.normalMap)props.normalTexture={...glb.photo(m.normalMap),scale:m.normalScale.x};
    if(m.roughnessMap)pbr.metallicRoughnessTexture=glb.photo(m.roughnessMap);
    if(m.transparent){props.alphaMode='BLEND';props.doubleSided=true;pbr.roughnessFactor=.18}
    if(name==='light')props.emissiveFactor=[1,.97,.81];
    const id=glb.material(name,pbr,props);
    materials.set(m,id);return id;
  }
  function bake(name,objects){
    const parts=new Map();
    function part(id){
      if(!parts.has(id))parts.set(id,new Primitive(id));
      return parts.get(id);
    }
    for(const obj of objects){
      if(!obj.isInstancedMesh){
        const tile=atlas.get(obj.material.map.image);
        obj.updateMatrix();
        part(tile.material).append(obj.geometry,obj.matrix,null,tile);
        continue;
      }
      const batch=part(material(obj.material));
      const m=new T.Matrix4(),c=new T.Color();
      for(let i=0;i<obj.count;i++){
        obj.getMatrixAt(i,m);
        let tint;
        if(obj.instanceColor){
          obj.getColorAt(i,c);
          tint=[c.r,c.g,c.b,1].map(f=>Math.round(f*65535));
        }
        batch.append(obj.geometry,m,tint,obj.material.userData.metres?{size:obj.material.userData.metres}:obj.material.map?unit:null);
      }
    }
    const primitives=[...parts.values()].map(p=>p.encode(glb));
    return add(glb.doc.meshes,{name,primitives});
  }
  for(const {group,node} of groups){
    const bodies=group.children.filter(o=>o.isInstancedMesh);
    const labels=group.children.filter(o=>!o.isInstancedMesh);
    // Match actual geometry and finish so a new classroom variant automatically
    // becomes a separate template. Identical rooms share an ordinary glTF mesh.
    const hash=createHash('sha256');
    for(const b of bodies){
      hash.update(JSON.stringify([b.material.name,b.geometry.type,b.count]));
      hash.update(bytes(b.instanceMatrix.array));
      if(b.instanceColor)hash.update(bytes(b.instanceColor.array));
    }
    const key=hash.digest('hex');
    const props=glb.doc.nodes[node];
    if(!templates.has(key))templates.set(key,bake(props.name,bodies));
    props.mesh=templates.get(key);
    if(labels.length){
      const name=props.name+' · 标牌';
      props.children.push(glb.node(name,{mesh:bake(name,labels)}));
    }
  }
}

function interior(campus){
  const data=JSON.parse(readFileSync(new URL(campus+'.json',import.meta.url),'utf8'));
  const b=layout(data.schools[0],campus,0);
  const glb=new GLB(),groups=[],images=new Set();
  let seats=0;
  const name=(campus==='siping'?'四平路校区':'嘉定校区')+' · '+b.name;
  const extras={campus,units:'m',floors:b.n,floorHeight:b.rise,rooms:b.rooms.length*b.n,
    campusPosition:[b.x,BASE,b.z],clockwiseDegrees:b.angle,
    note:'教学楼室内为尺度示意，房间划分和座位布局未经逐室测量。'};
  const building=glb.node(name,{children:[],extras});
  glb.doc.scenes.push({name,nodes:[building]});
  function addGroup(group,parent,props){
    const node=glb.node(group.name,{...props,children:[]});
    glb.doc.nodes[parent].children.push(node);
    for(const obj of group.children)if(!obj.isInstancedMesh)images.add(obj.material.map.image);
    groups.push({group,node});
    return node;
  }
  function camera(name,translation,yaw,pitch){
    const camera=add(glb.doc.cameras,{name,type:'perspective',perspective:{yfov:Math.PI/3,znear:.033,zfar:500}});
    const rotation=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ')).toArray();
    glb.doc.nodes[building].children.push(glb.node(name,{camera,translation,rotation}));
  }
  addGroup(shell(b),building,{name:'外墙、楼板及楼梯'});
  for(let f=0;f<b.n;f++){
    const level=storey(b,f);
    const floor=addGroup(level.group,building,{translation:level.group.position.toArray()});
    for(const room of b.rooms){
      const {group,seats:places}=contents(b,room,f);
      seats+=places.length;
      // contents() returns building-relative placement. The floor node already
      // carries the storey height and must not be translated twice.
      const translation=group.position.clone().sub(level.group.position).toArray();
      const rotation=group.quaternion.toArray();
      addGroup(group,floor,{name:roomCode(room,f),translation,rotation,
        extras:{width:room.w,depth:room.d,seats:places.length}});
    }
  }
  extras.seats=seats;
  camera('教室 '+roomCode(b.demo,0),[b.demo.x+b.demo.w/2-1,1.63,b.demo.z],Math.PI/2,-.075);
  camera('走廊',[b.lobby,1.63,0],-Math.PI/2,0);
  const atlas=packSigns(glb,images);
  compile(groups,glb,atlas);
  const file=campus+'-interior.glb';
  const size=glb.save(new URL(file,root));
  console.log(file,name,JSON.stringify({floors:b.n,rooms:extras.rooms,seats,bytes:size}));
}

mkdirSync(root,{recursive:true});
for(const campus of ['siping','jiading'])interior(campus);
