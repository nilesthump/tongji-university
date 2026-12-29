// Original classroom graphics drawn in Canvas, including the engineering
// diagrams. All examples are illustrative material rather than course slides.
// The layouts follow https://news.tongji.edu.cn/info/1002/71952.htm (two flat
// panels flanking a writing surface) and https://news.tongji.edu.cn/info/1003/79135.htm
// (projection, roll shade, green board and four-quadrant clock).
const sans='"Noto Sans CJK SC","Microsoft YaHei",sans-serif';
const script='"Kaiti SC","KaiTi","Noto Serif CJK SC",serif';
const math='"Times New Roman","Noto Serif",serif';
const lessons=[
  {subject:'高等数学', title:'导数的几何意义', section:'从割线到切线',
    lines:['f (x) = x²','f ′(x) = lim  [(x+h)² − x²] / h','h → 0',' = lim  (2x + h) = 2x','h → 0','x = 1     k = 2','切线     y = 2x − 1'],
    result:'f ′(1) = 2',detail:'切线斜率',caption:'点 P 在曲线 y = x² 上，横坐标为 1。'},
  {subject:'工程力学',title:'桁架的支座反力',section:'整体平衡',
    lines:['Σ Fx = 0      Ax = 0','Σ MA = 0','', 'By L − P L / 2 = 0','','By = P / 2','Σ Fy = 0    Ay = P / 2'],
    result:'Ay = By = P / 2',detail:'支座反力',caption:'简支桁架跨中承受竖向集中力 P。'},
  {subject:'大学物理',title:'简谐振动',section:'位移与速度',
    lines:['F = − k x','m x″ + k x = 0','','x = A cos (ωt)','','v = − Aω sin (ωt)','ω² = k / m     T = 2π / ω'],
    result:'T = 2π √(m/k)',detail:'振动周期',caption:'质点从最大正位移处静止释放。'},
  {subject:'桥梁工程',title:'简支梁的内力',section:'跨中弯矩',
    lines:['Σ Fy = 0','Ay + By = qL','','Ay = By = qL / 2','','M (x) = qx(L − x) / 2','M (L/2) = qL² / 8'],
    result:'Mmax = qL² / 8',detail:'最大弯矩',caption:'跨度 L 的简支梁承受满跨均布荷载 q。'}
];

function seed(n){
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}

function label(g,s,x,y,font,c,align='left',width=2000){
  g.textAlign=align;g.fillStyle=c;g.font=font;g.fillText(s,x,y,width);
}
function line(g,x1,y1,x2,y2,c,w=2){
  g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);
  g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
function dot(g,x,y,r,c){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();
}
function arrow(g,x,y,xx,yy,c,width=3,size=13){
  line(g,x,y,xx,yy,c,width);
  const a=Math.atan2(yy-y,xx-x);
  for(const d of [-.43,.43])line(g,xx,yy,xx-size*Math.cos(a+d),yy-size*Math.sin(a+d),c,width);
}

// Fixed design coordinates, 600 × 292, to keep line weight legible at field scale.
function figure(g,v,primary,secondary,ink,explained){
  const text=(s,x,y,c=ink)=>label(g,s,x,y,'italic 26px '+math,c,'center');
  const path=(fn,lo,hi,c)=>{
    g.beginPath();
    for(let i=0;i<=96;i++){const [x,y]=fn(lo+(hi-lo)*i/96);if(!i)g.moveTo(x,y);else g.lineTo(x,y)}
    g.strokeStyle=c;g.lineWidth=5;g.stroke();
  };
  g.lineJoin='round';g.lineCap='round';
  if(v===0){
    arrow(g,36,228,569,228,ink);arrow(g,226,261,226,21,ink);
    text('x',577,255);text('y',202,27);text('O',208,255);
    path(t=>[226+t*150,228-t*t*58],-1.18,1.84,primary);
    path(t=>[226+t*150,228-(2*t-1)*58],.25,2.12,secondary);
    if(!explained)path(t=>[226+t*150,228-(2.62*t-1.62)*58],.52,1.88,'#72a9a5');
    line(g,376,170,376,228,ink,1.5);dot(g,376,170,6,secondary);
    text('P',353,157);text('1',376,255);
    text('y = x²',368,50,primary);
    if(explained)text('y = 2x − 1',510,180,secondary);
  }else if(v===2){
    arrow(g,24,144,577,144,ink);arrow(g,50,269,50,19,ink);
    text('t',580,173);text('x',25,35);text('A',26,74);
    for(let i=1;i<=4;i++){
      const x=50+i*120;
      line(g,x,138,x,150,ink);text(['T/4','T/2','3T/4','T'][i-1],x,178);
    }
    path(t=>[50+t*480,144-87*Math.cos(t*2*Math.PI)],0,1.06,primary);
    if(explained){
      path(t=>[50+t*480,144+87*Math.sin(t*2*Math.PI)],0,1.06,secondary);
      text('x',99,45,primary);text('v / ω',387,44,secondary);
    }
  }else{
    const y=170;
    line(g,57,y,543,y,ink,8);
    for(const x of [57,543]){
      line(g,x,y,x-16,y+24,ink);line(g,x,y,x+16,y+24,ink);
      line(g,x-16,y+24,x+16,y+24,ink);
      if(x>300)for(let i=-1;i<=1;i++)dot(g,x+11*i,y+31,4,ink);
      if(explained)arrow(g,x,263,x,213,secondary);
      text(x<300?'A':'B',x<300?28:571,199);
    }
    text('L',300,263);line(g,81,255,270,255,ink,1.5);line(g,330,255,519,255,ink,1.5);
    if(v===1){
      for(let i=0;i<8;i++)line(g,57+i*60.75,y-77*(i%2),57+(i+1)*60.75,y-77*((i+1)%2),primary,5);
      line(g,117.75,93,482.25,93,primary,5);line(g,300,93,300,y,primary,4);
      for(let i=0;i<=8;i++)dot(g,57+i*60.75,y-77*(i%2),6,ink);
      arrow(g,300,32,300,82,secondary,5,17);text('P',330,48,secondary);
    }else{
      for(let i=0;i<=12;i++)arrow(g,57+i*40.5,70,57+i*40.5,154,primary,3,10);
      line(g,57,70,543,70,primary);text('q',300,48,primary);
      if(explained)path(t=>[57+486*t,170+225*t*(1-t)],0,1,secondary);
    }
  }
}

function screen(v,answer){
  return (g,w,h)=>{
    const lesson=lessons[v];
    g.save();g.scale(w/1000,h/625);
    const accent=answer?'#245c5f':'#174977',ink='#293e4b';
    const bg=g.createLinearGradient(0,0,920,625);
    bg.addColorStop(0,'#edf3f6');bg.addColorStop(.61,'#fffff8');bg.addColorStop(1,'#e2e9e8');
    g.fillStyle=bg;g.fillRect(0,0,1000,625);
    g.fillStyle=accent;g.fillRect(0,0,1000,11);
    label(g,answer?lesson.section:lesson.title,48,88,'bold 49px '+sans,accent);
    label(g,lesson.subject,949,78,'500 28px '+sans,ink,'right');
    line(g,48,114,952,114,'#aec3c9',2);
    if(!answer)label(g,lesson.caption,52,172,'30px '+sans,ink);
    if(answer){
      g.save();g.translate(103,117);g.scale(1.31,1.31);figure(g,v,accent,'#be5a33','#435961',true);g.restore();
      label(g,lesson.detail,158,539,'bold 34px '+sans,accent);
      label(g,lesson.result,650,539,'italic 46px '+math,ink,'center');
    }else{
      g.save();g.translate(137,184);g.scale(1.21,1.21);figure(g,v,accent,'#bc5831','#435961',false);g.restore();
    }
    line(g,49,571,951,571,'#b3c9cf',2);
    label(g,'同济大学     TONGJI UNIVERSITY',50,606,'bold 20px '+sans,accent);
    label(g,String(16+v*3+(answer?1:0)).padStart(2,'0')+'   /   32',950,607,'22px '+sans,ink,'right');
    g.restore();
  };
}

function board(v,white){
  return (g,w,h)=>{
    const r=seed(v+184);g.save();g.scale(w/1000,h/700);
    const paper=g.createLinearGradient(0,0,940,690);
    for(const [i,c] of (white?['#c7cfcf','#f5f4e8','#e0e1d7']:['#17362e','#24473f','#183c36']).entries())
      paper.addColorStop(i*.5,c);
    g.fillStyle=paper;g.fillRect(0,0,1000,700);
    const ink=white?'#203a64':'#fbf8df',accent=white?'#a14435':'#ffd789';
    // Swept chalk and blurred traces of a previous line remain near the tray.
    g.lineCap='round';
    for(let i=0;i<62;i++){
      const x=r()*1000,y=r()*700;
      g.globalAlpha=.01+r()*.024;
      line(g,x,y,x+r()*450-225,y+r()*120-60,i%3===0?'#20262c':'#f2e5c4',r()*53+7);
    }
    for(let i=0;i<2100;i++){
      g.globalAlpha=r()*.15;
      g.fillStyle=ink;g.fillRect(1000*r(),700*r(),r()*2+1,r()+1.1);
    }
    const l=lessons[v];
    function write(str,x,y,size,c=ink,chinese=false){
      g.save();g.translate(x,y);g.rotate((r()-.5)*.037);
      g.transform(1,0,-.09,1,0,0);g.globalAlpha=.95;
      label(g,str,0,0,(chinese?'500 ':'italic ')+size+'px '+(chinese?script:math),c,'left',930-x);
      if(!white){
        g.globalAlpha=.37;label(g,str,1.42,1.1,(chinese?'500 ':'italic ')+size+'px '+(chinese?script:math),c,'left',930-x);
      }
      g.restore();
    }
    write(l.section,55,86,56,accent,true);
    g.globalAlpha=.84;line(g,54,110,383,108,accent,3);
    write(l.lines[0],67,194,61);
    write(l.lines[1],64,303,54);
    if(l.lines[2])write(l.lines[2],237,345,30);
    write(l.lines[3],107,412,59);
    if(l.lines[4])write(l.lines[4],181,449,29);
    write(l.lines[5],72,519,54);
    write(l.lines[6],62,622,56,accent,v===0);
    g.globalAlpha=.6;line(g,61,648,618,643,accent,3);
    if(!white){
      g.fillStyle='#21453b';
      for(let i=0;i<4100;i++){
        g.globalAlpha=.17+r()*.43;g.fillRect(1000*r(),700*r(),2.3*r()+.3,2.5*r()+.4);
      }
    }
    g.restore();
  };
}

export function writing(g,x,y,z,w,h,v,white=false){
  g.panel(x,y,z,w,h,Math.PI/2,'board-'+v+'-'+white,board(v,white),white?780:1000,700);
}
export function projection(g,x,y,z,w,h,v,answer=false){
  g.panel(x,y,z,w,h,Math.PI/2,'lesson-'+v+'-'+answer,screen(v,answer),1000,625);
}

export function clock(g,x,y,z){
  g.cyl(x+.039,y,z,.259,.074,0x482d26,0,Math.PI/2);
  g.cyl(x+.081,y,z,.239,.018,0xb6afa0,0,Math.PI/2);
  g.panel(x+.093,y,z,.454,.454,Math.PI/2,'lecture-clock',ctx=>{
    dot(ctx,192,192,192,'#f1f0e9');
    for(let i=0;i<60;i++){
      const t=i*Math.PI/30,s=Math.sin(t),c=-Math.cos(t),r=i%5?173:162;
      line(ctx,192+r*s,192+r*c,192+184*s,192+184*c,'#352f2a',i%5?1.6:4.2);
      if(i%5===0)label(ctx,''+(i/5||12),192+135*s,204+135*c,'bold 35px '+sans,'#212827','center');
    }
    line(ctx,192,192,286,89,'#282927',9);line(ctx,192,192,114,153,'#282927',13);
    line(ctx,192,192,221,342,'#b5312e',3);dot(ctx,192,192,8,'#383231');
  },384,384);
}

export function notes(g,x,y,z,v){
  const ink='#475169';
  g.panel(x,y,z,.248,.176,0,'notes-'+v,(ctx,w,h)=>{
    ctx.fillStyle='#fffdf3';ctx.fillRect(0,0,w,h);
    const crease=ctx.createLinearGradient(w*.44,0,w*.56,0);
    crease.addColorStop(0,'#fffdf3');crease.addColorStop(.5,'#cfc6b2');crease.addColorStop(1,'#fffdf3');
    ctx.fillStyle=crease;ctx.fillRect(w*.44,0,w*.12,h);
    for(let i=0;i<2;i++)for(let j=0;j<15;j++){
      const x0=22+i*320;line(ctx,x0,66+j*25,x0+275,66+j*25,'#c1d2dc',1);
    }
    const lesson=lessons[v];
    label(ctx,lesson.subject,26,48,'bold 27px '+sans,ink);
    lesson.lines.forEach((s,i)=>label(ctx,s,30,111+i*35,'italic 20px '+math,ink,'left',255));
    ctx.save();ctx.translate(343,108);ctx.scale(.43,.52);figure(ctx,v,ink,'#ac4c3e',ink,true);ctx.restore();
    label(ctx,lesson.result,374,321,'italic 23px '+math,ink);
  },640,454,-Math.PI/2,Math.PI/2);
}
