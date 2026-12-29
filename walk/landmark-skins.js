// Local procedural surface studies. No photographs or website assets embedded.
export const randomStream=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);

// Four freehand characters in local 100-unit squares, with changing nib width.
// These are an interpretation of the inscription, independent of OS fonts.
const script=[
  [
    [14,18,5, 16,26,8, 13,57,7, 11,83,8, 12,92,1],
    [17,20,4, 47,14,5, 76,10,7, 85,13,10, 81,30,7, 80,77,8, 77,93,10, 60,79,1],
    [26,36,3, 51,30,6, 68,30,7, 60,32,2],
    [29,48,5, 33,54,7, 34,73,5, 36,76,1],
    [34,51,4, 55,45,5, 64,47,7, 55,65,6],
    [34,69,4, 49,65,5, 61,65,7]
  ],[
    [14,11,3, 26,17,9, 20,23,2],
    [7,37,2, 20,40,8, 12,45,1],
    [12,71,4, 16,81,10, 21,66,6, 29,49,1],
    [48,6,2, 59,11,9, 56,18,3],
    [33,26,3, 44,26,6, 76,19,6, 88,21,8, 76,22,1],
    [70,25,6, 59,38,8, 42,51,4, 26,57,1],
    [39,32,2, 60,43,6, 83,51,9, 97,50,1],
    [46,53,6, 48,61,8, 42,81,5, 30,95,1],
    [64,49,4, 69,54,8, 65,83,8, 66,96,1]
  ],[
    [12,45,3, 24,45,7, 67,33,8, 84,33,10, 74,36,1],
    [48,8,3, 56,14,11, 51,35,8, 45,56,8, 32,77,5, 9,94,1],
    [52,44,2, 64,63,7, 80,82,11, 96,87,1]
  ],[
    [20,15,2, 31,23,8, 29,30,2],
    [41,9,2, 51,18,9, 49,24,2],
    [74,6,4, 77,12,10, 62,29,3, 54,35,1],
    [17,31,2, 13,42,10, 9,48,1],
    [18,37,3, 48,31,5, 81,28,7, 92,32,9, 77,44,1],
    [31,49,3, 51,44,5, 69,43,8, 50,57,4],
    [45,54,2, 52,59,6, 53,78,9, 48,94,9, 33,82,1],
    [13,70,3, 20,70,7, 53,63,7, 83,59,7, 93,62,9, 82,64,2]
  ]
];
function strokes(g,lines) {
  for(const v of lines){
    for(let i=0;i<v.length-3;i+=3){
      const n=Math.ceil(Math.hypot(v[i+3]-v[i],v[i+4]-v[i+1])*1.6);
      g.beginPath();
      for(let j=0;j<=n;j++){
        const f=j/n;
        const value=k=>v[i+k]*(1-f)+v[i+k+3]*f;
        const x=value(0),y=value(1),r=value(2)/2;
        g.moveTo(x+r,y);g.ellipse(x,y,r,r*.86,-.35,0,Math.PI*2);
      }
      g.fill();
    }
  }
}
export function inscription(cut){
  return (g,w,h)=>{
    const step=w/4,unit=Math.min(h*.94,step*.94)/100;
    const layers=cut?[[2,3,'#fff1c5'],[-1,-1,'#432714'],[0,0,'#5d3523']]:
      [[2,4,'#635f5b'],[1,2,'#85827b'],[0,0,'#fffef5']];
    for(const [dx,dy,col] of layers)for(let i=0;i<4;i++){
      g.save();
      g.translate((i+.5)*step,h/2);
      g.scale(unit,unit);
      g.transform(1,-.05,-.085,1,dx-45,dy-48);
      g.fillStyle=col;
      strokes(g,script[i]);
      g.restore();
    }
  };
}

// A low-relief rowing motif for the two short frieze panels.
export function frieze(g,w,h){
  g.scale(w/400,h/150);
  g.fillStyle='#bdb7ae';g.fillRect(0,0,400,150);
  for(const [offset,col] of [[4,'#8f877d'],[-2,'#efebe0'],[0,'#cfc8bb']]){
    g.save();g.translate(offset/2,offset);
    g.lineJoin=g.lineCap='round';g.strokeStyle=col;g.fillStyle=col;
    for(let i=0;i<4;i++){
      const y=89+i*14;
      g.beginPath();g.moveTo(3,y);g.lineWidth=5;
      for(let j=0;j<8;j++)g.quadraticCurveTo(j*50+30,y+(-1)**j*20,j*50+50,y);
      g.stroke();
    }
    g.beginPath();g.moveTo(50,73);g.quadraticCurveTo(197,106,360,53);
    g.lineTo(324,95);g.quadraticCurveTo(225,115,90,104);g.closePath();g.fill();
    for(let i=0;i<5;i++){
      const x=85+i*48,y=41-Math.abs(2-i)*4;
      g.beginPath();g.arc(x,y,11,0,Math.PI*2);g.fill();
      g.lineWidth=17;g.beginPath();g.moveTo(x+4,y+16);g.lineTo(x+24,y+41);g.stroke();
      g.lineWidth=7;g.beginPath();g.moveTo(x-15,y+23);g.lineTo(x+21,y+13);
      g.lineTo(x+32,y+24);g.moveTo(x-20,y+17);g.lineTo(x+48,y+75);g.stroke();
    }
    g.restore();
  }
}

// Recessed window infill. Exterior fins, lintels and surrounds remain geometric.
export function glazing(cols,rows,kind){
  const dark=kind==='jiading',pale=kind==='siping';
  return (g,w,h)=>{
    const r=randomStream(4907+cols*121+rows),cw=w/cols,ch=h/rows;
    const sky=g.createLinearGradient(0,0,w*.24,h);
    sky.addColorStop(0,dark?'#526487':'#abc2ca');
    sky.addColorStop(.63,dark?'#303f5e':'#617785');
    sky.addColorStop(1,dark?'#212c41':'#23343a');
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      g.save();g.translate(cw*i,ch*j);g.scale(cw/100,ch/100);
      g.fillStyle=r()>.5?'rgba(20,25,38,.19)':'rgba(159,191,200,.12)';
      g.fillRect(0,0,100,100);
      g.fillStyle='rgba(12,24,31,.33)';g.fillRect(0,0,100,12);g.fillRect(0,0,8,100);
      if(r()<.4){
        g.fillStyle=dark?'rgba(170,188,190,.11)':'rgba(220,219,199,.29)';
        g.fillRect(5,5,90,16+r()*62);
      }
      if(r()<.39){
        g.fillStyle='rgba(254,242,202,.53)';g.fillRect(12,21,30,2);g.fillRect(57,21,29,2);
      }
      g.fillStyle='rgba(7,18,31,.20)';
      for(let t=0;t<6;t++)g.fillRect(3+t*16,94-r()*24,14,5+r()*5);
      g.fillStyle=dark?'#1b2b45':'#21353f';g.fillRect(0,0,100,4);
      g.fillRect(0,95,100,5);g.fillRect(0,0,4,100);g.fillRect(96,0,4,100);
      g.fillRect(0,pale?31:69,100,2.3);
      g.fillStyle=dark?'#6f849f':'#a6b6b8';g.fillRect(2,0,2,100);
      g.fillRect(0,pale?32:70,100,1.1);
      g.restore();
    }
  };
}
