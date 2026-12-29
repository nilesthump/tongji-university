// Teaching-room assemblies, in metres. Front is -X, windows -Z, floor y=0.
// Typical finishes, equipment and dimensions are estimates drawn from:
// https://news.tongji.edu.cn/info/1002/71952.htm (Siping smart classrooms)
// https://xxgk.tongji.edu.cn/index.php?classid=4579&newsid=14288&t=show (North building upgrade)
// https://news.tongji.edu.cn/info/1003/79135.htm (Jiading class and equipment)
// https://see.tongji.edu.cn/info/1143/2753.htm (desk rows, lighting and ceiling fans)
// https://czb.tongji.edu.cn/sggl/cgw/jggsNews.jsp?type=A&wid=202506120135693419 (desk/seat reference)
import {clock,projection,writing,notes} from './teaching.js';

const right=Math.PI/2;
const steel=0x455362,charcoal=0x263039,silver=0xacb6b8,ivory=0xe6e7df;
const paper=0xfff9e9,cream=0xdbc6a8,chalk=0xe8f3dc,blue=0x195989;
const inks=[0x315b7f,0x497e77,0xbb6944,0x977d56];
const css=c=>'#'+c.toString(16).padStart(6,'0');

export function furnish(g,{w,d,h,variant=0,campus,code}){
  const front=-w/2,j=campus==='jiading',v=variant%4;
  const smart=(!j&&v!==1)||v===3;
  const pitch=v===3?.705:.622;
  const n=Math.min(v===3?4:5,Math.floor((d/2-1.55)/pitch));
  const span=n*pitch,aisle=Math.min(1.78,d-2*span-1.80);
  const first=-w/2+3.28,last=w/2-2.08;
  const rows=Math.min(v===3?7:9,Math.floor((last-first)/(v===3?1.36:1.116))+1);
  const table={first,last,rows,n,span,pitch,aisle};
  // The collision preflight deliberately does no graphics or canvas work.
  g.block(front+(smart?.231:.155),0,smart?.462:.31,smart?d-.32:Math.min(d-1.45,6.5)+.15);
  g.block(front+1.53,.6,.73,1.67);
  g.block(w/2-.219,-d*.278,.445,1.48);
  if(!g.panel||!g.round){seating(g,table,j,v,smart,false);return}
  if(smart)smartBoard(g,front,d,h,v);
  else blackboard(g,front,d,h,v);
  lectern(g,front+1.53,.60,j,smart);
  seating(g,table,j,v,smart,true);
  overhead(g,w,d,h,j,smart,v);
  curtains(g,w,d,h,j,v);
  backWall(g,w/2,d,h,v,code);
  // Deep sill and lower casing. The corridor wall itself includes an open light.
  const pane=Math.min(3.3,w-6.4),z=d/2;
  g.box(0,1.288,z-.074,pane+.24,.042,.144,'aluminum');
  g.box(0,.071,z-.023,w-4.11,.14,.045,0x716e63);
  for(const t of [-1,1]){
    const x=t*(w/2-3.36);
    g.box(x,1.108,z-.022,.108,.108,.033,'plastic');
    g.box(x,1.108,z-.039,.061,.077,.018,0xc9c8c3,0,.12);
    g.box(x,.285,z-.022,.16,.095,.034,'plastic');
    for(const m of [-1,1])for(const q of [-1,1])
      g.box(x+m*.04+q*.009,.29,z-.042,.006,.017,.005,steel);
  }
}

function smartBoard(g,x,d,h,v){
  const span=Math.min(d-.61,7.6),unit=(span-.075)/3;
  const sh=unit*.625;
  const y=1.98;
  const panels=Math.ceil(d/.916),seg=d/panels;
  for(let i=0;i<panels;i++){
    const z=-d/2+(i+.5)*seg;
    g.box(x+.034,h/2,z,.068,h-.016,seg-.008,i%3===1?0xc0966a:0xc29769);
    g.box(x+.038,h/2,z+seg/2-.004,.047,h-.019,.008,0x684838);
  }
  // Continuous timber equipment cabinet with recessed toe kick, locks and vents.
  const width=d-.39,count=Math.round(width/.58),pw=width/count;
  g.box(x+.231,.07,0,.367,.119,width-.15,steel);
  g.box(x+.223,.487,0,.379,.744,width,0x5c4b3c);
  g.round(x+.246,.874,0,.433,.043,width+.023,'oak');
  for(let i=0;i<count;i++){
    const z=(i-(count-1)/2)*pw;
    g.box(x+.426,.488,z,.031,.726,pw-.009,'birch');
    g.cyl(x+.449,.774,z+(i%2?-.35:.35)*pw,.013,.018,'metal',0,right);
    if(i%4===2)for(let q=0;q<5;q++)g.box(x+.444,.229+q*.017,z,.008,.008,.27,0x715c44);
  }
  g.box(x+.12,y,0,.098,sh+.10,span+.044,charcoal);
  g.box(x+.166,y,0,.053,sh+.045,unit+.009,'aluminum');
  writing(g,x+.196,y,0,unit-.019,sh+.01,v,true);
  g.box(x+.22,y-sh/2-.03,0,.18,.029,unit,'aluminum');
  for(let i=0;i<3;i++)g.cyl(x+.267,y-sh/2-.005,-.46+i*.184,.011,.146,[blue,charcoal,0xa84534][i],right);
  for(const s of [-1,1]){
    const z=s*(unit+.025);
    g.round(x+.179,y,z,.104,sh+.076,unit+.046,0x1e252a);
    g.box(x+.231,y-sh/2-.026,z,.021,.012,unit+.01,0x666865);
    projection(g,x+.234,y,z,unit-.022,sh-.011,v,s<0);
    g.box(x+.246,y-sh/2-.021,z-.393*unit,.009,.006,.034,0xa4dba6);
  }
  g.box(x+.158,y+sh*.5+.089,0,.141,.107,.484,charcoal);
  g.cyl(x+.238,y+sh*.5+.089,0,.043,.029,0x152026,0,right);
  g.cyl(x+.256,y+sh*.5+.089,0,.025,.014,0x4c6478,0,right);
  for(const s of [-1,1]){
    const z=s*(d/2-.315);
    g.round(x+.157,h-.639,z,.162,.194,.227,0xe2ded2);
    g.box(x+.24,h-.639,z,.011,.153,.19,0xbfbdb8);
  }
}

function blackboard(g,x,d,h,v){
  const span=Math.min(d-1.45,6.5),b=span/2,sz=b/2;
  const frame=0x667775;
  g.box(x+.064,1.78,0,.105,1.86,span+.08,frame);
  for(const s of [-1,1]){
    g.box(x+.115,1.78,s*sz,.04,1.78,b-.04,'chalk');
    g.box(x+.15,1.78,s*b,.046,1.86,.045,'aluminum');
    for(const a of [-1,1])g.box(x+.145,1.78+a*.906,s*sz,.04,.034,b,silver);
  }
  g.box(x+.14,1.78,0,.026,1.83,.038,silver);
  writing(g,x+.137,1.78,-sz,b-.051,1.78,v);
  g.box(x+.149,.848,0,.236,.034,span+.23,'aluminum');
  g.box(x+.25,.876,0,.018,.032,span+.23,frame);
  g.round(x+.198,.88,-sz,.08,.03,.143,charcoal);
  g.round(x+.198,.901,-sz,.074,.025,.135,'walnut');
  for(let i=0;i<4;i++)g.cyl(x+.218-i*.017,.872,-sz-.24-.035*(i%2),
    .006,.055+i*.006,[chalk,0xf1a798,0xffe78b,chalk][i],right);
  const sw=Math.min(3.05,b-.09),sh=sw*.625,top=Math.min(2.88,h-.53),cy=top-sh/2;
  for(const s of [-1,1])g.box(x+.137,top+.063,sz+s*sw*.445,.274,.056,.054,'aluminum');
  g.round(x+.275,top+.06,sz,.16,.124,sw+.19,ivory);
  for(const s of [-1,1])g.box(x+.275,top+.06,sz+s*(sw/2+.073),.17,.131,.052,steel);
  g.box(x+.246,cy,sz,.025,sh+.065,sw+.068,charcoal);
  g.box(x+.265,cy,sz,.017,sh,sw,0xf2f7f5);
  g.box(x+.25,top-sh-.036,sz,.062,.055,sw+.13,charcoal);
  projection(g,x+.277,cy,sz,sw-.021,sh-.016,v,true);
  if(d>7.6)clock(g,x,2.49,-b-.69);
  else clock(g,x,3.085,-b+.385);
  for(const s of [-1,1]){
    const z=s*(d/2-.243),y=Math.min(3.12,h-.59);
    g.round(x+.148,y,z,.272,.382,.29,charcoal);
    g.box(x+.291,y,z,.02,.343,.248,steel);
    for(const [dy,r] of [[-.058,.081],[.098,.041]]){
      g.cyl(x+.31,y+dy,z,r,.022,charcoal,0,right);
      g.cyl(x+.326,y+dy,z,r*.44,.014,0x344149,0,right);
    }
    g.box(x+.313,y-.156,z,.024,.009,.033,0x57bf92);
  }
}

function lectern(g,x,z,j,smart) {
  const finish = smart?'plastic':'oak';
  g.box(x,.051,z,.64,.102,1.53,charcoal);
  g.box(x,.515,z,.64,.856,1.53,finish);
  g.round(x,.951,z,.72,.063,1.655,smart?silver:steel);
  g.round(x,.99,z,.709,.024,1.646,smart?0xeaeae4:'birch');
  for(const s of [-1,1]) {
    g.box(x+.328,.516,z+s*.584,.023,.647,.165,steel);
    for(let i=0;i<6;i++) g.box(x+.344,.44+i*.032,z+s*.584,.01,.011,.131,charcoal);
    g.box(x-.332,.488,z+s*.37,.033,.74,.695,0xa7b0b1);
    g.cyl(x-.357,.774,z+s*.114,.025,.025,steel,0,right);
  }
  g.sign(x+.333,.568,z,.755,.188,right,'同济大学','transparent',css(smart?blue:ivory));
  g.box(x+.334,.417,z,.013,.014,.713,smart?blue:ivory);
  // Monitor, stand, keyboard with a space bar, mouse and gooseneck microphone.
  g.box(x+.117,1.019,z-.245,.165,.032,.265,charcoal);
  g.box(x+.14,1.168,z-.245,.046,.301,.069,steel);
  g.round(x+.112,1.295,z-.245,.053,.328,.554,charcoal);
  g.box(x+.081,1.295,z-.245,.011,.291,.522,0x21496a);
  g.sign(x+.072,1.29,z-.245,.39,.047,-right,'TONGJI','transparent',css(ivory));
  g.box(x+.15,1.393,z-.245,.03,.015,.125,steel);
  g.box(x-.164,1.016,z-.214,.148,.027,.42,charcoal);
  for(let i=0;i<4;i++) g.box(x-.118-.026*i,1.032,z-.214,.019,.007,.393,steel);
  g.box(x-.224,1.032,z-.214,.02,.007,.157,silver);
  g.round(x-.173,1.022,z+.101,.092,.039,.055,charcoal);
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


function seating(g,table,j,v,smart,visible){
  const {first,last,rows,n,pitch,span,aisle}=table;
  const mobile=v===3;
  const frame=j?0x292a2d:smart?0xd7d8d3:steel;
  for(let r=0;r<rows;r++)for(const s of [-1,1]){
    const x=first+(last-first)*r/(rows-1),z=s*(aisle+span)/2;
    g.block(x+.226,z,.938,span-.02);
    for(let i=0;i<n;i++){
      const p=z+(i-(n-1)/2)*pitch,k=r*13+i*7+(s+1)*5+v*3;
      const a=x+.482+(mobile?.016*((k%3)-1):0);
      g.seat(a,p);
      if(!visible)continue;
      // Nominal 750 mm desk & 445 mm seat above the finished floor.
      if(smart)studyDesk(g,x,p,pitch-.019,frame);
      else if(i===0)lectureDesk(g,x,z,span-.025,frame);
      if(mobile)swivel(g,a,p,k);
      else if(smart)chair(g,a,p,k);
      else fixed(g,a,p,frame);
      if(r===rows-1&&i===(s===1?0:n-1)){
        if(s===1){
          g.box(x,.764,p,.189,.012,.258,'leather');
          notes(g,x,.771,p,v);
          g.cyl(x+.13,.765,p-.026,.007,.137,0x333d4c,right);
          g.cyl(x+.13,.765,p-.098,.007,.019,silver,right);
        }else satchel(g,x,p);
      }else if(k%19===0||(r===rows-2&&i===0&&s===1))notebook(g,x+.014,.758,p,k+r);
      if(k%29===2||(r===1&&i===n-1&&s<0)){
        const l=p+.203;
        g.cyl(x-.075,.873,l,.037,.23,inks[(v+r)%4]);
        g.cyl(x-.075,.985,l,.038,.015,silver);
        g.cyl(x-.075,1.013,l,.037,.041,steel);
        g.cyl(x-.075,1.036,l,.032,.004,0x9c9e9a);
      }
    }
  }
}

function studyDesk(g,x,z,size,frame){
  g.round(x,.74,z,.478,.036,size,'birch');
  g.box(x,.717,z,.463,.013,size-.016,0xb59a78);
  g.box(x-.194,.579,z,.024,.252,size-.082,0xe3e4e1);
  g.box(x+.005,.625,z,.359,.021,size-.083,0xa7acaf);
  for(const s of [-1,1]){
    const p=z+s*(size/2-.036);
    for(const u of [-.177,.177]){
      g.box(x+u,.371,p,.048,.68,.046,frame);
      g.box(x+u,.023,p,.05,.03,.048,0x434742);
    }
    g.box(x,.684,p,.408,.055,.041,frame);
  }
}

function lectureDesk(g,x,z,size,frame){
  g.round(x,.74,z,.465,.036,size,'birch');
  g.box(x,.709,z,.45,.026,size-.009,cream);
  g.box(x-.191,.58,z,.028,.245,size-.118,'birch');
  g.box(x-.14,.315,z,.041,.042,size-.108,frame);
  g.box(x+.013,.604,z,.318,.019,size-.125,silver);
  for(const m of [-1,0,1]){
    const p=z+m*(size/2-.069);
    g.box(x-.067,.373,p,.076,.679,.039,frame);
    g.box(x,.685,p,.382,.04,.034,frame);
    g.box(x-.014,.024,p,.436,.032,.044,frame);
  }
}

function fixed(g,x,z,frame){
  // Side rails run up to the sloping back. A hinge joins the folding pan.
  g.round(x,.435,z,.387,.036,.46,'birch');
  g.box(x,.407,z,.368,.023,.428,0xa89779);
  g.round(x+.184,.709,z,.025,.305,.479,'birch',0,0,-.105);
  for(const q of [-1,1]){
    const p=z+q*.244;
    g.box(x+.117,.377,p,.039,.67,.038,frame);
    g.box(x+.151,.661,p,.038,.178,.04,frame,0,0,-.105);
    g.box(x+.041,.026,p,.305,.036,.055,frame);
    g.box(x+.061,.388,p,.177,.053,.036,frame);
    g.box(x+.018,.392,p-q*.018,.042,.028,.042,0x778080);
    g.box(x+.176,.685,p-q*.019,.027,.06,.045,0x343638);
    g.box(x+.199,.688,p-q*.033,.009,.011,.011,0x9fa4a4);
  }
}

function chair(g,x,z,k){
  const frame=0x6e797a,finish=[0xb1bab5,0x879b96,0x9caca6][k%3];
  g.round(x,.432,z,.403,.042,.422,finish);
  g.round(x+.165,.706,z,.037,.283,.445,finish,0,0,-.122);
  g.box(x+.188,.741,z,.012,.019,.188,0x486665,0,0,-.122);
  for(const q of [-1,1]){
    const p=z+q*.164;
    g.box(x+.125,.337,p,.029,.633,.03,frame,0,0,-.117);
    g.box(x-.149,.205,p,.031,.386,.031,frame);
    g.box(x,.387,p,.339,.044,.032,frame);
    g.box(x-.022,.023,p,.319,.03,.056,0x4c575b);
  }
}

function swivel(g,x,z,k){
  // Five casters support the basket and the central rotating shell.
  const frame=0x5a6063,color=k%2?0xa9c242:0xefbf28;
  g.round(x,.431,z,.403,.044,.426,color);
  g.round(x+.181,.683,z,.033,.352,.432,color,0,0,-.222);
  g.box(x+.156,.507,z,.066,.151,.351,color,0,0,-.212);
  g.cyl(x,.374,z,.155,.067,frame);
  g.cyl(x,.106,z,.25,.053,0x777c79);
  g.cyl(x,.146,z,.193,.031,frame);
  for(let i=0;i<5;i++){
    const t=2*Math.PI*i/5,dx=Math.sin(t),dz=Math.cos(t);
    g.box(x+dx*.161,.237,z+dz*.161,.053,.253,.034,frame,t,-.358);
    g.box(x+dx*.211,.046,z+dz*.211,.049,.076,.06,0x2c3336,t);
  }
}

function satchel(g,x,z){
  // Canvas pencil case and a pair of bound volumes, no student names.
  g.box(x,.775,z,.252,.034,.194,0x455d64);
  g.box(x,.775,z-.006,.245,.025,.191,paper);
  g.box(x,.794,z,.252,.005,.194,0x455d64);
  g.box(x-.004,.811,z-.007,.216,.029,.162,0xb88554,.071);
  g.box(x-.004,.811,z-.009,.211,.021,.162,paper,.071);
  g.round(x+.029,.856,z,.063,.057,.181,0x445268,-.141);
  g.box(x+.027,.886,z,.007,.004,.167,silver,-.141);
  g.box(x+.014,.889,z+.073,.01,.005,.024,0xcca460,-.141);
}

function overhead(g,w,d,h,j,smart,v){
  // Beam soffits run under dark open ceiling services. Luminaires hang
  // from individual cables and diffuser sections line up between the bays.
  const exposed=smart||j;
  const railY=h-(exposed?.593:.279),ink=exposed?0x373f43:0xd2d5d3;
  if(exposed){
    g.box(0,h-.023,0,w-.01,.044,d-.016,0x363d42);
    const count=Math.floor(w/2.8);
    for(let i=0;i<=count;i++){
      const x=(i/count-.5)*(w-.74);
      g.box(x,h-.137,0,.207,.195,d-.03,0x45484b);
      g.box(x,h-.23,0,.224,.034,d-.03,0x484c51);
    }
    for(const side of [-1,1]){
      g.box(0,h-.202,side*(d/2-.10),w-.015,.348,.182,0x4b5157);
      for(const q of [0,1,2])g.cyl(0,h-.29,side*(d/2-.44-.102*q),q===0?.039:.027,w-.058,
        q===0?0x7d3931:0x7d8183,0,right);
      for(let i=0;i<4;i++)g.box((i-1.5)*w*.26,h-.339,side*(d/2-.54),.045,.02,.41,0x242931);
    }
    g.box(-w/2+.498,h-.228,0,.987,.403,d-.039,0xd5d5d0);
    g.box(0,h-.163,-d*.167,w-.018,.212,.39,0x656d72);
    g.cyl(0,h-.238,.063,.032,w-.037,0x6b6d6a,0,right);
  }
  const sections=Math.round((w-1.9)/2.16),step=(w-1.9)/sections;
  const lights=j?4:3;
  for(let k=0;k<lights;k++){
    const z=d*((k+.5)/lights-.5)*.928;
    g.box(0,railY+.008,z,w-1.88,.083,.123,exposed?0x8a9091:0xcaccca);
    for(let m=0;m<sections;m++){
      const x=step*(m-(sections-1)/2);
      g.box(x,railY-.034,z,step-.029,.023,.103,'light');
      g.cyl(x-step*.42,(h+railY)/2,z,.008,h-railY,ink);
    }
    g.cyl((w-1.9)/2-.08,(h+railY)/2,z,.008,h-railY,ink);
  }
  const ax=-w/2+.655;
  g.box(ax,railY+.045,0,.131,.117,d-.75,ivory);
  g.box(ax,railY-.015,0,.115,.012,d-.829,'light');
  for(const t of [-1,0,1])g.cyl(ax,(h+railY)/2,t*(d/2-.454),.011,h-railY,ink);
  if(!smart){
    const sz=Math.min(d-1.45,6.5)/4,x=-w/2+3.48;
    const yt=exposed?h-1.024:h-.485;
    if(exposed){
      const depth=h-.251-yt,step=depth/4,a=Math.atan2(step,.244);
      g.box(x,h-.145,sz,.403,.134,.38,0x373c40);
      for(const dir of [-1,1])for(let i=0;i<4;i++)for(const m of [-1,1])
        g.box(x,yt+.073+(i+.5)*step,sz+dir*.109,Math.hypot(.244,step)+.024,.018,.024,
          'aluminum',0,0,m*a);
    }else{
      g.box(x,h-.029,sz,.168,.058,.168,silver);
      g.cyl(x,h-.219,sz,.027,.407,steel);
    }
    g.round(x,yt,sz,.31,.143,.436,ivory);
    g.box(x,yt-.073,sz,.29,.013,.409,silver);
    g.cyl(x-.155,yt,sz,.054,.056,steel,0,right);
    g.cyl(x-.186,yt,sz,.04,.009,'light',0,right);
    for(let q=0;q<6;q++)g.box(x+.157,yt-.043+.015*q,sz+.07,.011,.008,.187,steel);
  }
  if(!exposed){
    for(const [cx,z] of [[-w*.146,-d*.163],[w*.243,d*.163],[w*.243,-d*.163]]){
      const y=h-.508;
      g.cyl(cx,h-.209,z,.018,.419,ivory);
      g.cyl(cx,h-.047,z,.081,.092,ivory);
      g.cyl(cx,y+.039,z,.151,.12,ivory);
      g.cyl(cx,y-.029,z,.115,.032,silver);
      for(let k=0;k<3;k++){
        const t=k*Math.PI*2/3+cx;
        g.box(cx+.379*Math.cos(t),y,z-.379*Math.sin(t),.531,.018,.117,ivory,t,.104);
      }
    }
  }else{
    for(const [cx,z] of [[w*.108,-d*.215],[w*.293,d*.21]]){
      g.box(cx,h-.269,z,.794,.199,.79,ink);
      g.box(cx,h-.369,z,.868,.103,.868,ivory);
      g.box(cx,h-.425,z,.739,.019,.739,steel);
      g.box(cx,h-.44,z,.594,.03,.594,silver);
      for(let q=0;q<8;q++)g.box(cx-.257+q*.074,h-.46,z,.052,.019,.613,ivory);
    }
  }
  if(v!==1){
    g.cyl(-w*.306,h-.352,-d*.26,.095,.115,0xf0efdf);
    g.cyl(-w*.306,h-.41,-d*.26,.07,.016,0xa2a494);
  }
}

function curtains(g,w,d,h,j,v){
  const z=-d/2+.145,n=Math.max(2,Math.round((w+.18)/3.72)),step=(w+.18)/n;
  const roller=j&&v!==3;
  if(roller){
    const top=h-.35;
    for(let i=0;i<n;i++){
      const x=(i+.5-n/2)*step,len=([.326,.84,.55,.22,.677][(i+v)%5]);
      const span=step-.46;
      g.cyl(x,top,z,.051,span,0xd1d2ce,0,right);
      g.box(x,top-len/2,z,span-.045,len,.017,'fabric');
      g.box(x,top-len,z,span,.035,.029,0xaeafac);
      const end=x+span/2;
      g.box(end,top+.033,z,.049,.15,.161,'metal');
      for(const offset of [-.016,.016])g.cyl(end+offset,top-.897,z,.003,1.795,0xe4e3df);
      g.box(end,top-1.799,z,.051,.047,.024,0xbcbdb9);
    }
    return;
  }
  g.cyl(0,h-.31,z,.023,w-.35,silver,0,right);
  for(let i=0;i<=n;i++){
    const x=Math.max(-w/2+.359,Math.min(w/2-.359,(i-n/2)*step));
    const bottom=j?.219:.156;
    const length=h-.328-bottom;
    g.box(x,h-.157,z,.09,.314,.09,silver);
    for(let q=-4;q<=4;q++){
      const dark=q%2===0,a=x+q*.066;
      const tone=j?(dark?0x638998:0x7ca4b8):(dark?0x9a9890:0xb9b5aa);
      const yaw=dark?.685:-.685;
      g.box(a,bottom+length*.5,z,.087,length,.033,tone,yaw);
      g.box(a,bottom+.046,z+.015,.087,.032,.014,dark?0x8f8c83:0xaba8a0,yaw);
      if(dark)g.box(a,h-.324,z,.03,.065,.023,0xa8a79f);
    }
  }
}

function backWall(g,x,d,h,v,code) {
  // Clock face, hour markers and hands, in the local YZ plane.
  const y = h-.645;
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
  for (const s of [-1,1]) {
    g.box(x-.434,.436,ac+.355*s,.017,.738,.694,ivory);
    g.box(x-.46,.645,ac+.063*s,.036,.166,.021,steel);
  }
}
