// Shared artwork keeps collection previews and the garden's cup in sync.
export function drawTeaCup(ctx,id,x,y,scale=1,{steam=true}={}){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 const oval=(x,y,rx,ry,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();};
 const body=(width,base,top,bottom,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-width,top);ctx.quadraticCurveTo(-base,bottom+10,0,bottom);ctx.quadraticCurveTo(base,bottom+10,width,top);ctx.closePath();ctx.fill();};
 oval(0,34,47,6,'#546b4425');
 if(id==='cup2'){
  oval(0,30,23,5,'#518c79');body(38,25,-6,27,'#83b9a5');
  oval(0,-6,38,9,'#b7d9bd');oval(0,-9,33,7,'#619d87');
  body(30,21,-10,-21,'#91c5ad');oval(0,-11,31,5,'#b5d9bf');
  oval(0,-23,8,5,'#538e78');oval(-2,-24,4,2,'#cee5c8');
  ctx.strokeStyle='#d4e8ce';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-25,1);ctx.quadraticCurveTo(-21,17,-13,19);ctx.stroke();
 }else if(id==='cup1'){
  oval(0,29,21,5,'#bd7c66');body(43,24,-10,26,'#e9a58c');
  oval(0,-10,43,10,'#f8d6ba');oval(0,-10,35,6,'#a1a968');
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;oval(9+Math.cos(a)*5,10+Math.sin(a)*5,4,4,'#fff1da');}oval(9,10,2.5,2.5,'#bf8756');
  ctx.strokeStyle='#f7c5a9';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-28,1);ctx.quadraticCurveTo(-23,14,-17,16);ctx.stroke();
 }else{
  ctx.strokeStyle='#dfd6b7';ctx.lineWidth=9;ctx.beginPath();ctx.arc(32,5,15,-Math.PI*.5,Math.PI*.5);ctx.stroke();
  body(31,27,-13,28,'#fff8e4');oval(0,-13,31,8,'#e4ddbd');oval(0,-12,25,5,'#a5ad75');
  ctx.fillStyle='#88a57a';ctx.beginPath();ctx.ellipse(-2,9,5,11,-.7,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(7,14,4,8,.6,0,Math.PI*2);ctx.fill();
 }
 if(steam){ctx.strokeStyle='#fffdf0bb';ctx.lineWidth=2;for(let i=0;i<3;i++){const x=-13+i*13;ctx.beginPath();ctx.moveTo(x,-32);ctx.bezierCurveTo(x-8,-42,x+8,-50,x,-60);ctx.stroke();}}
 ctx.restore();
}
