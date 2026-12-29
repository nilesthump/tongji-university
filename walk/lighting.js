// Resolve penumbras in a small view-centred light map. The CPU path does
// this only when stationary. Inverse depth is stored in camera space.
import * as T from './three.module.js';
export function daylight(scene,camera,frame,shadow){
  const {w,h,fx,fy,cx,cy,pixels,depth}=frame;
  const indoor=scene.userData.interior;
  const eye=camera.position;
  const aim=camera.getWorldDirection(new T.Vector3()).multiplyScalar(indoor?5:14).add(eye);
  const source=new T.PerspectiveCamera(indoor?23:48,1,1,160);
  source.position.set(aim.x+26,aim.y+48,aim.z-46);
  source.lookAt(aim);
  shadow.render(scene,source,true);
  const e=new T.Matrix4().multiplyMatrices(source.matrixWorldInverse,camera.matrixWorld).elements;
  const sw=shadow.w,ss=sw/2,F=shadow.fx,sd=shadow.depth;
  const offsets=[-sw-1,-sw+1,sw-1,sw+1,0];
  for(let y=0;y<h;y++){
    const v=(cy-y-.5)/fy;
    const dy=e[6]*v-e[10],by=e[5]*v-e[9],ay=e[4]*v-e[8];
    for(let x=0,i=y*w;x<w;x++,i++){
      const z=1/depth[i];
      if(z>120)continue;
      const u=(x+.5-cx)/fx;
      const lz=-((dy+e[2]*u)*z+e[14]),scale=F/lz;
      const lx=ss+((ay+e[0]*u)*z+e[12])*scale;
      const ly=ss-((by+e[1]*u)*z+e[13])*scale;
      let lit=0;
      if(lx>2&&ly>2&&lx<sw-2&&ly<sw-2&&lz>1){
        const j=(ly|0)*sw+(lx|0),limit=1/(lz-(indoor?.053:.119));
        for(let k=0;k<5;k++)if(sd[j+offsets[k]]<limit)lit+=.2;
      }else if(!indoor)lit=.48;
      // Symmetric depth pairs cancel out the slope of a flat wall.
      let cavity=0;
      const span=Math.min(22,Math.floor(.16*fx/z)+2);
      if(x>span&&x<w-span&&y>span&&y<h-span){
        for(let ring=1;ring<=3;ring++){
          const r=Math.max(1,Math.round(span*(ring/3)**2));
          const bias=.008+r*z/fx*.18;
          const diagonal=Math.round(r*.715);
          for(let k=0;k<4;k++){
            const d=k===0?r:k===1?r*w:k===2?diagonal*(w+1):diagonal*(w-1);
            const a=z-1/depth[i+d],b=z-1/depth[i-d];
            const near=a>0?a:b;
            if(near<=bias||near>1.08)continue;
            const corr=Math.min(a,b)<-.6?near*.25:(a+b);
            cavity+=Math.max(0,Math.min(1,(corr-bias)/(bias*3)))*(1-near*.86);
          }
        }
      }
      const fade=Math.max(0,Math.min(1,(Math.min(x,w-x,y,h-y)-span)*.085));
      const q=pixels[i],factor=1-fade*Math.min(.29,cavity*.037);
      const brightness=(indoor?.957:.825)+lit*(indoor?.31:.305);
      const s=factor*brightness;
      const r=Math.min(255,(q&255)*s*(.995+.04*lit));
      const g=Math.min(255,((q>>>8)&255)*s);
      const b=Math.min(255,((q>>>16)&255)*s*(1.024-.072*lit));
      pixels[i]=0xff000000|((b|0)<<16)|((g|0)<<8)|(r|0);
    }
  }
}
