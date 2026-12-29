// Measured in metres. Room origin = floor centre. Front = −X, windows = −Z.
// The dimensions below are estimates, not surveyed furniture or room inventories.
// Visual references: https://see.tongji.edu.cn/info/1143/2753.htm
// https://news.tongji.edu.cn/info/1003/79135.htm
// https://see.tongji.edu.cn/info/1143/2099.htm
const right = Math.PI / 2;
const steel = 0x455362, charcoal = 0x27343c, silver = 0xacb6b8, ivory = 0xe6e7df;
const paper = 0xfff9e9, cream = 0xdbc6a8, chalk = 0xe8f3dc, blue = 0x195989;
const inks = [0x315b7f, 0x497e77, 0xbb6944, 0x977d56];
const css = c => '#' + c.toString(16).padStart(6,'0');
const subjects = [
  ['高等数学', '函数与导数', 'y = sin x', 'y′ = cos x'],
  ['工程力学', '简支桁架', 'Σ Fx = 0', 'Σ Fy = 0'],
  ['大学物理', '简谐振动', 'x = A sin ωt', 'T = 2π / ω'],
  ['桥梁工程', '桁架结构', 'Σ M = 0', 'Σ F = 0']
];

/**
 * g.box / g.cyl take centred solids, g.sign faces +Z before yaw.
 * g.block(x,z,w,d) is a floor obstacle. g.seat(x,z) faces −X.
 * w ≥ 9.5, d ≥ 6.2, 3.1 ≤ h ≤ 4.2. No geometry outside the room is needed.
 */
export function furnish(g, {w, d, h, variant = 0, campus, code}) {
  const front = -w/2, j = campus === 'jiading', v = variant % 4;
  const screen = board(g, front, d, h, v);
  lectern(g, front + 1.53, .60, j);
  seating(g, w, d, j, v);
  overhead(g, w, d, h, screen, j);
  curtains(g, w, d, h, j);
  backWall(g, w/2, d, h, v, code);
  // Interior return of the corridor viewing panel.
  const pane = Math.min(3.3,w-6.4), z = d/2;
  g.box(0,1.756,z-.021,pane+.14,.93,.029,0x365451);
  g.box(0,1.756,z-.042,pane,.803,.02,0x9bb7bd);
  for(const i of [-1,1]) g.box(i*pane*.166,1.756,z-.058,.046,.85,.018,0x526664);
  g.box(0,1.288,z-.053,pane+.24,.042,.144,0x89958e);
  g.box(0,.071,z-.018,w-4.11,.14,.045,0x716e63);
}

// Flat diagram drawn from line segments, in the audience's left-to-right coordinate.
function diagram(g, x, y, z, width, truss, lineColor, highlight) {
  const line = (u, v, a, b, c=lineColor, thickness=.019) =>
    g.box(x, y+(v+b)*width/2, z-(u+a)*width/2,
      .004, thickness, Math.hypot(a-u,b-v)*width+.003, c, 0, Math.atan2(b-v,a-u));
  if (truss) {
    line(-.47,-.09, .47,-.09);
    line(-.31,.085, .31,.085);
    for(let i=0; i<6; i++) {
      const q = -.465 + .155*i;
      line(q,i%2 ? .085 : -.09,q+.155,i%2 ? -.09 : .085);
    }
    for (const s of [-1,1]) {
      const t = .465*s;
      line(t,-.09,t-.041,-.14,highlight);
      line(t,-.09,t+.041,-.14,highlight);
      line(t-.045,-.14,t+.045,-.14,highlight);
    }
    line(0,.166,0,-.04,highlight);
    line(0,-.04,-.025,0,highlight);
    line(0,-.04,.025,0,highlight);
  } else {
    line(-.5,0,.50,0,highlight,.012);
    line(-.37,-.14,-.37,.147,highlight,.012);
    const yAt = u => Math.sin((u+.37)*Math.PI*3)*.11;
    for(let i=0; i<24; i++) {
      const u = i/24-.5, a=u+1/24;
      line(u, yAt(u), a, yAt(a));
    }
  }
}

function board(g, x, d, h, v) {
  const span = Math.min(d-1.45, 6.5), b = span / 2, sz = b/2;
  const dark = 0x173c35, frame = 0x819596;
  g.box(x+.064,1.78,0,.105,1.86,span+.08,frame);
  for (const s of [-1,1]) {
    g.box(x+.115,1.78,s*sz,.04,1.78,b-.05,s===1?dark:0x204c42);
    g.box(x+.15,1.78,s*b,.046,1.86,.045,ivory);
    for(const a of [-1,1]) g.box(x+.145,1.78+a*.906,s*sz,.04,.034,b,silver);
  }
  g.box(x+.14,1.78,0,.026,1.83,.038,silver);
  g.box(x+.149,.848,0,.236,.034,span+.23,silver);
  g.box(x+.25,.876,0,.018,.032,span+.23,frame);
  g.box(x+.198,.88,-sz,.08,.03,.143,charcoal);
  g.box(x+.198,.901,-sz,.074,.025,.135,0x986041);
  for (let i=0;i<4;i++) g.cyl(x+.218-i*.017,.872,-sz-.24-.035*(i%2),
    .006,.055+i*.006,[chalk,0xf1a798,0xffe78b,chalk][i],right);
  const [title, topic, eq1, eq2] = subjects[v], truss = v%2===1;
  const write = (y,z,w,l,t,c=chalk) => g.sign(x+.14,y,z,w,l,right,t,'transparent',css(c));
  write(2.42,-sz,b*.69,.18,topic,0xffefac);
  g.box(x+.14,2.26,-sz,.004,.012,b*.65,chalk);
  write(2.07,-sz,b*.56,.174,eq1);
  diagram(g,x+.144,1.63,-sz,b*.59,truss,chalk,0xf6dc80);
  write(1.146,-sz,b*.56,.166,eq2);
  // Roll-down 16:10 projection screen. The +Z half is on the left in audience view.
  const sw = Math.min(3.05,b-.09), sh=sw*.625, top = Math.min(2.87,h-.307), cy=top-sh/2;
  for(const side of [-1,1]) {
    g.box(x+.137,top+.063,sz+side*sw*.445,.274,.056,.054,silver);
  }
  g.box(x+.275,top+.06,sz,.16,.124,sw+.19,ivory);
  for(const s of [-1,1]) g.box(x+.275,top+.06,sz+s*(sw/2+.073),.17,.131,.052,steel);
  g.box(x+.246,cy,sz,.025,sh+.065,sw+.068,charcoal);
  g.box(x+.265,cy,sz,.017,sh,sw,0xf2f7f5);
  g.box(x+.25,top-sh-.036,sz,.062,.055,sw+.13,charcoal);
  g.box(x+.279,top-sh*.115,sz,.013,sh*.23,sw,blue);
  g.sign(x+.291,top-sh*.115,sz,sw*.84,sh*.118,right,
    title+'   /   '+topic,'transparent',css(0xffffff));
  diagram(g,x+.285,cy-sh*.078,sz,sw*.67,truss,blue,0xd0783c);
  g.box(x+.28,cy-sh*.442,sz,.012,.013,sw*.91,0x6591aa);
  for(let i=0;i<4;i++) g.box(x+.28,cy-sh*.465,sz+sw*(.415-i*.043),.01,.011,.05,i===v?blue:silver);
  g.block(x+.155,0,.31,span+.15);
  // Speakers at either end of the board, with separate grilles and status LEDs.
  for(const s of [-1,1]){
    const z = s*(b+.332);
    g.box(x+.148,2.46,z,.272,.508,.29,charcoal);
    g.box(x+.291,2.46,z,.02,.452,.248,steel);
    for(const [dy,r] of [[-.078,.094],[.11,.048]]) {
      g.cyl(x+.31,2.46+dy,z,r,.022,charcoal,0,right);
      g.cyl(x+.326,2.46+dy,z,r*.44,.014,0x344149,0,right);
    }
    g.box(x+.313,2.26,z,.024,.009,.033,0x57bf92);
  }
  return sz;
}

function lectern(g,x,z,j) {
  const finish = j ? 'wood' : 'oak';
  g.block(x,z,.73,1.67);
  g.box(x,.051,z,.64,.102,1.53,charcoal);
  g.box(x,.515,z,.64,.856,1.53,finish);
  g.box(x,.951,z,.72,.063,1.655,steel);
  g.box(x,.99,z,.709,.024,1.646,finish);
  for(const s of [-1,1]) {
    g.box(x+.328,.516,z+s*.584,.023,.647,.165,steel);
    for(let i=0;i<6;i++) g.box(x+.344,.44+i*.032,z+s*.584,.01,.011,.131,charcoal);
    g.box(x-.332,.488,z+s*.37,.033,.74,.695,0xa7b0b1);
    g.cyl(x-.357,.774,z+s*.114,.025,.025,steel,0,right);
  }
  g.sign(x+.333,.568,z,.755,.188,right,'同济大学','transparent',css(j?blue:ivory));
  g.box(x+.334,.417,z,.013,.014,.713,j?blue:ivory);
  // Monitor, stand, keyboard with a space bar, mouse and gooseneck microphone.
  g.box(x+.117,1.019,z-.245,.165,.032,.265,charcoal);
  g.box(x+.14,1.168,z-.245,.046,.301,.069,steel);
  g.box(x+.112,1.295,z-.245,.053,.328,.554,charcoal);
  g.box(x+.081,1.295,z-.245,.011,.291,.522,0x21496a);
  g.sign(x+.072,1.29,z-.245,.39,.047,-right,'TONGJI','transparent',css(ivory));
  g.box(x+.15,1.393,z-.245,.03,.015,.125,steel);
  g.box(x-.164,1.016,z-.214,.148,.027,.42,charcoal);
  for(let i=0;i<4;i++) g.box(x-.118-.026*i,1.032,z-.214,.019,.007,.393,steel);
  g.box(x-.224,1.032,z-.214,.02,.007,.157,silver);
  g.box(x-.173,1.022,z+.101,.092,.039,.055,charcoal);
  g.cyl(x+.09,1.019,z+.23,.05,.032,steel);
  g.cyl(x+.038,1.147,z+.23,.008,.25,charcoal,0,.449);
  g.cyl(x-.027,1.277,z+.23,.021,.066,steel,0,.449);
  notebook(g,x-.016,1.004,z+.49,1);
}

// Small classroom traces. No downloaded textures or names on papers.
function notebook(g,x,y,z,k) {
  const ink=inks[k%4];
  g.box(x,y+.009,z,.254,.018,.18,ink);
  g.box(x,y+.025,z,.246,.017,.177,paper);
  g.box(x,y+.036,z,.253,.006,.18,ink);
  g.box(x-.054,y+.04,z,.056,.003,.116,paper);
  g.box(x,y+.041,z+.081,.253,.004,.009,cream);
  g.cyl(x+.047,y+.046,z,.006,.146,steel,right);
  g.cyl(x+.047,y+.046,z-.062,.007,.03,silver,right);
}

function seating(g,w,d,j,v) {
  const free = v===3; // Small individual writing tables, otherwise shared desks.
  const pitch = free ? .705 : .622;
  const n = Math.min(free?4:5,Math.floor((d/2-1.55)/pitch));
  const span = n*pitch;
  const aisle = Math.min(1.78, d-2*span-1.80);
  const first = -w/2+3.28, last = w/2-2.08;
  const rows = Math.min(free?7:9,Math.floor((last-first)/(free?1.36:1.116))+1);
  const metal = j ? charcoal : steel, surface = j && v===1 ? ivory : 'wood';
  for(let r=0;r<rows;r++) for(const s of [-1,1]) {
    const x=first+(last-first)*r/(rows-1), z=s*(aisle+span)/2;
    g.block(x+.226,z,.938,span-.02);
    // Floor plates and cross members, one section per desk.
    for(let m=0;m<(free?n:1);m++) {
      const size=(free?pitch:span)-.025;
      const t=free ? z+(m-(n-1)/2)*pitch : z;
      g.box(x,.7315,t,.461,.037,size,surface);
      g.box(x,.704,t,.45,.021,size-.009,cream);
      g.box(x-.191,.58,t,.028,.245,size-.118,free?ivory:'wood');
      g.box(x-.14,.315,t,.041,.042,size-.108,metal);
      g.box(x+.013,.604,t,.318,.019,size-.125,silver);
      for(const side of [-1,1]) {
        const l=t+side*(size/2-.069);
        g.box(x-.067,.356,l,.076,.705,.039,metal);
        g.box(x,.685,l,.382,.04,.034,metal);
        g.box(x-.014,.025,l,.436,.05,.044,metal);
      }
    }
    if(!free) g.box(x+.485,.279,z,.075,.064,span-.229,metal);
    for(let i=0;i<n;i++) {
      const p=z+(i-(n-1)/2)*pitch, k=r*13+i*7+(s+1)*5+v*3;
      const a=x+.482+(free ? .022*((k%3)-1):0);
      g.seat(a,p);
      const finish=free?inks[(i+r+v)%2]:'wood';
      // Slightly raked backrests, folded steel underframes and separate seat pans.
      // 750 mm desktop and 445 mm seat, using the Zhangwu Rd tender as a scale reference.
      g.box(a,.4265,p,.396,.037,.426,finish);
      g.box(a,.3945,p,.357,.034,.397,metal);
      g.box(a+.177,.688,p,.033,.285,.428,finish,0,0,-.112);
      g.box(a+.197,.741,p,.012,.016,.281,free?silver:cream,0,0,-.112);
      for(const q of [-1,1]) {
        const t=p+q*.158;
        g.box(a+.151,.458,t,.031,.423,.027,metal,0,0,-.112);
        if(free) {
          g.box(a+.116,.163,t,.033,.323,.03,metal);
          g.box(a-.124,.207,t,.033,.413,.03,metal);
        } else {
          g.box(a,.323,t,.042,.153,.028,metal);
          g.box(a+.071,.282,t,.174,.03,.03,metal);
        }
      }
      if(!free && (i===0 || i===n-1 || (n===5 && i===2))) {
        g.box(a,.139,p,.053,.277,.051,metal);
        g.box(a,.019,p,.31,.038,.092,metal);
      }
      if(k%16===0 || (r===rows-2 && i===0 && s===1))
        notebook(g,x+.014,.751,p,k+r);
      if(k%19===2 || (r===1 && i===n-1 && s<0)) {
        const l=p+.195;
        g.cyl(x-.075,.87,l,.037,.24,inks[(v+r)%4]);
        g.cyl(x-.075,.975,l,.038,.015,silver);
        g.cyl(x-.075,1.003,l,.037,.032,steel);
      }
    }
  }
}

function overhead(g,w,d,h,sz,j) {
  // Suspended light rails, recessed conduits and a dedicated board wash light.
  const sections = Math.round((w-2)/2.16), step = (w-2)/sections;
  for (const z of [-d*.325,0,d*.325]) {
    g.box(0,h-.016,z,w-.63,.032,.067,silver);
    g.box(0,h-.233,z,w-2,.088,.123,ivory);
    for(let m=0;m<sections;m++){
      const x=step*(m-(sections-1)/2);
      g.box(x,h-.277,z,step-.037,.018,.102,'light');
      g.cyl(x-step*.42,h-.11,z,.009,.206,silver);
    }
    g.cyl((w-2)/2-.14,h-.11,z,.009,.206,silver);
  }
  const a=-w/2+.797;
  g.box(a,h-.15,0,.142,.107,4*sz,ivory);
  g.box(a,h-.207,0,.127,.013,4*sz-.06,'light');
  for(const t of [-1,0,1]) g.cyl(a,h-.053,t*sz*1.72,.018,.105,silver);
  // Ceiling-mounted projector aligned to the screen's centreline.
  const x=-w/2+3.48;
  g.box(x,h-.029,sz,.168,.058,.168,silver);
  g.cyl(x,h-.219,sz,.027,.407,steel);
  g.box(x,h-.466,sz,.295,.134,.413,ivory);
  g.box(x,h-.531,sz,.28,.017,.396,silver);
  g.cyl(x-.155,h-.465,sz,.054,.056,steel,0,right);
  g.cyl(x-.186,h-.465,sz,.04,.009,'light',0,right);
  for(let q=0;q<6;q++) g.box(x+.15,h-.505+.014*q,sz+.07,.011,.008,.187,steel);
  if(!j) {
    for (const [cx,z] of [[-w*.146,-d*.163],[w*.243,d*.163],[w*.243,-d*.163]]) {
      const y=h-.508;
      g.cyl(cx,h-.209,z,.018,.419,ivory);
      g.cyl(cx,h-.047,z,.081,.092,ivory);
      g.cyl(cx,y+.039,z,.151,.12,ivory);
      g.cyl(cx,y-.029,z,.115,.032,silver);
      for(let k=0;k<3;k++) {
        const t=k*Math.PI*2/3+cx;
        g.box(cx+.379*Math.cos(t),y,z-.379*Math.sin(t),.531,.018,.117,ivory,t,.104);
      }
    }
  } else {
    for(const [cx,z] of [[-w*.118,-d*.175],[w*.278,d*.175]]) {
      g.box(cx,h-.054,z,.868,.103,.868,ivory);
      g.box(cx,h-.113,z,.738,.022,.738,steel);
      g.box(cx,h-.129,z,.619,.034,.619,silver);
      for(let q=0;q<8;q++) g.box(cx-.257+q*.074,h-.15,z,.052,.019,.613,ivory);
    }
  }
}

function curtains(g,w,d,h,j){
  const z=-d/2+.144, n=Math.round(w/3.2), step=(w-.752)/n;
  g.cyl(0,h-.238,z,.023,w-.35,silver,0,right);
  for(let i=0;i<=n;i++){
    const x=(i-n/2)*step, bottom=j ? .866:.251;
    const cy=(h-.257+bottom)/2, length=h-.257-bottom;
    g.box(x,h-.134,z,.093,.268,.086,silver);
    for(let q=-3;q<=3;q++){
      const a=x+q*.064;
      const dark=q%2===0;
      const fabric=j?(dark?0x93aab6:0x7894a2):(dark?0xc1b294:0xb09e82);
      g.box(a,cy,z+(dark ? .035:0),.093,length,.054,fabric,dark ? .38:-.38);
      if(dark) g.box(a,cy-length/2+.04,z+.061,.091,.035,.014,j?0x657f8e:0x988968,.38);
    }
    if(!j) g.box(x,1.014,z+.027,.465,.085,.117,0x9e875d);
  }
}

function backWall(g,x,d,h,v,code) {
  // Clock face, hour markers and hands, in the local YZ plane.
  const y = h-.506;
  g.cyl(x-.072,y,0,.228,.105,steel,0,right);
  g.cyl(x-.127,y,0,.202,.013,ivory,0,right);
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    g.box(x-.137,y+.169*Math.cos(a),.169*Math.sin(a),.008,i%3 ? .018:.032,.012,steel,0,a);
  }
  for (const [t,length] of [[-1.00,.098],[1.047,.148]])
    g.box(x-.148,y+length/2*Math.cos(t),length/2*Math.sin(t),.009,length,.014,charcoal,0,t);
  g.cyl(x-.157,y,0,.014,.017,0xb03c2a,0,right);
  // Quiet pinboard with a timetable, paper notices and pushpins.
  const z=d*.167;
  g.box(x-.047,1.634,z,.063,1.032,2.059,'wood');
  g.box(x-.082,1.634,z,.029,.968,1.998,0x556b69);
  g.sign(x-.099,1.955,z,.92,.114,-right,String(code ?? '')+'   /   课程表','transparent',css(paper));
  for(let i=0;i<5;i++) {
    const p=z+(i-2)*.367;
    g.box(x-.103,1.527,p,.012,.536,.32,paper);
    g.box(x-.114,1.687,p,.012,.057,.286,inks[(i+v)%4]);
    for(let k=0;k<4;k++)
      g.box(x-.114,1.612-k*.087,p,.011,.037,.253,k===i%4?0xbccfd1:0xe3e2dc);
    g.cyl(x-.123,1.756,p,.011,.024,0xab3735,0,right);
  }
  // A wall split unit and a narrow console under it. Offset from the rear door.
  const ac=-d*.278;
  g.box(x-.147,h-.467,ac,.278,.401,1.394,ivory);
  g.box(x-.289,h-.585,ac,.028,.122,1.28,steel);
  for(let k=0;k<3;k++) g.box(x-.309,h-.613+k*.036,ac,.048,.016,1.251,silver,0,0,.41);
  g.box(x-.292,h-.407,ac+.469,.021,.029,.082,0x4d9f96);
  g.box(x-.219,.415,ac,.415,.83,1.452,'wood');
  g.box(x-.219,.849,ac,.437,.041,1.48,cream);
  g.block(x-.219,ac,.445,1.48);
  for (const s of [-1,1]) {
    g.box(x-.434,.436,ac+.355*s,.017,.738,.694,ivory);
    g.box(x-.46,.645,ac+.063*s,.036,.166,.021,steel);
  }
}
