// Local editorial illustrations. Drawn from geometry and the entry's stable ID.
function paint(canvas){
 const ctx=canvas.getContext('2d'),id=canvas.dataset.art;
 const special=canvas.dataset.special||'';
 let seed=parseInt(id.slice(0,8),16);
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const pi=Math.PI,TAU=2*pi, w=960,h=600;
 canvas.width=w;canvas.height=h;
 const path=(f,n=260)=>{ctx.beginPath();for(let i=0;i<=n;i++){let [x,y]=f(i/n);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()};
 const dot=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()};
 const box=(x,y,W,H,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,W,H)};
 const colors=[['#e9dcc9','#cd5933'],['#e4e3c8','#648267'],['#e2dcea','#6b6089'],['#e5e8df','#5b777c'],['#e6cfc2','#ae5036'],['#e8e1ce','#cf8029']];
 const pick=parseInt(id.slice(2,5),16);
 if(canvas.dataset.site==='anthropic'){
  const [paper,accent]=colors[special==='lead'?0:pick%colors.length],ink='#262420';
  box(0,0,w,h,paper);
  ctx.lineWidth=1.3;ctx.strokeStyle=ink;
  const pattern=special==='lead'?0:1+(pick%4);
  if(pattern===0){
   ctx.save();ctx.translate(480,300);ctx.rotate(-.29);
   for(let i=-6;i<=6;i++){
    ctx.strokeStyle='rgba(38,36,32,.19)';ctx.lineWidth=1;
    path(t=>[i*54,t*504-252],1);path(t=>[t*712-356,i*42],1)
   }
   ctx.strokeStyle=ink;ctx.lineWidth=1.7;
   path(t=>[t*810-405,0],1);path(t=>[0,t*546-273],1);
   for(let i=0;i<29;i++){
    const dist=i*13-182;
    const k=i/28;
    const rad=65+138*Math.pow(Math.abs(Math.cos(k*pi)),2.3);
    ctx.beginPath();ctx.ellipse(dist,0,rad*.43,rad,0,0,TAU);
    ctx.fillStyle=i===0||i===28?accent:paper;ctx.fill();ctx.stroke()
    if(i===28){for(let t=-48;t<=48;t+=4){ctx.lineWidth=.8;const r=t*1.7;path(v=>[dist+r,Math.sqrt(rad*rad-(r/.43)**2)*(2*v-1)],1)}}
   }
   ctx.lineWidth=1.5;ctx.strokeStyle=ink;
   ctx.setLineDash([6,6]);path(t=>[t*696-348,0],1);ctx.setLineDash([]);
   for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,0,340,100+i*8,.54+i*.02,0,TAU);ctx.stroke()}
   dot(-272,-191,15,ink);dot(252,194,26,accent);dot(321,-38,8,ink);ctx.restore()
  }else if(pattern===1){
   box(0,0,w,h,accent);
   ctx.translate(480,300);ctx.rotate(-.31);ctx.strokeStyle=paper;
   for(let i=0;i<56;i++){
    ctx.lineWidth=1.9;
    const k=i/55;
    path(t=>[(t-.5)*820,143*Math.sin(t*6.28+k*2.5)+(k-.5)*240])
   }
   dot(48,-15,47,ink)
  }else if(pattern===2){
   dot(535,297,209,accent);
   for(let i=0;i<62;i++){
    const k=i/62;
    ctx.strokeStyle=ink;ctx.lineWidth=1.7;
    ctx.beginPath();ctx.ellipse(465,297,298-140*k,66+110*k,k*2.58,0,TAU);ctx.stroke()
   }
   dot(264,142,23,paper);dot(264,142,13,ink)
  }else if(pattern===3){
   ctx.translate(470,315);ctx.rotate(-.42);
   for(let i=0;i<9;i++){
    const x=i*58-245,y=Math.sin(i*.83)*110;ctx.strokeStyle=ink;ctx.lineWidth=2;
    box(x-56,y-115,121,212,i===5?accent:paper);ctx.strokeRect(x-56,y-115,121,212);
    for(let j=0;j<20;j++)dot(x-33+j%4*23,y-77+Math.floor(j/4)*32,3.8,ink)
   }
  }else{
   dot(428,302,197,accent);ctx.translate(495,300);ctx.rotate(.3);ctx.lineWidth=2;
   for(let i=0;i<50;i++){const f=11+i*4.7;path(t=>[f*Math.cos(TAU*t)*1.36,(f+33*Math.cos(5*TAU*t))*Math.sin(TAU*t)])}
  }
 }else{
  const palettes=[['#b5d3fe','#193cf6','#b5abe7','#fa957d'],['#edd3da','#bc80e0','#762dad','#f84432'],['#82dcd4','#026955','#b5ed61','#fbf9b9'],['#ffc885','#e54331','#ff8678','#623da6'],['#1d224c','#9089f0','#5267cc','#f8bdac'],['#ddedf3','#70accb','#35495c','#edcac6']];
  let col=palettes[special==='one'?0:special==='two'?1:special==='three'?2:pick%palettes.length];
  let g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);box(0,0,w,h,g);
  let pattern=special==='one'?0:special==='two'?1:special==='three'?2:pick%4;
  ctx.save();
  if(pattern===0){
   for(let i=0;i<75;i++){
    const f=i/74;
    g=ctx.createLinearGradient(410,70,600,620);g.addColorStop(0,col[3]);g.addColorStop(.52,col[2]);g.addColorStop(.95,col[1]);
    ctx.beginPath();ctx.ellipse(470+255*Math.sin(f*3.94-1.4),385-f*120,145+f*175,154+f*56,f*2.4,0,TAU);
    ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='rgba(245,250,255,.63)';ctx.lineWidth=1.25;ctx.stroke()
   }
  }else if(pattern===1){
   for(let i=1;i<40;i++){let r=720-17.75*i;let x=650-155*Math.sin(i/16),y=170+135*Math.sin(i/20);g=ctx.createLinearGradient(x-r*.9,y-r,x+r*.6,y+r);g.addColorStop(0,col[0]);g.addColorStop(.5,col[1]);g.addColorStop(1,col[2]);dot(x,y,r,g)}
  }else if(pattern===2){
   for(let i=0;i<1700;i++){
    let k=rnd(),x=rnd()*1100-60,y=300+157*Math.sin(x/188+k)+113*Math.cos(x/116+k*.76)+(k-.5)*200;
    dot(x,y,1.6+rnd()*5,k<.32?col[3]:k>.7?col[1]:col[2])
   }
  }else{
   for(let i=0;i<85;i++){const f=i/85;ctx.lineWidth=3;ctx.strokeStyle=f<.4?col[0]:col[3];
    path(t=>[w*t,300+Math.sin(7*t+f)*130+(f-.5)*(252+85*Math.cos(t*8))])}
  }
  ctx.restore()
 }
 ctx.setTransform(1,0,0,1,0,0);
 const pixels=ctx.getImageData(0,0,w,h),v=pixels.data;
 for(let i=0;i<v.length;i+=4){let r=16*(rnd()-.5);v[i]+=r;v[i+1]+=r;v[i+2]+=r}
 ctx.putImageData(pixels,0,0)
}
const painter=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){painter.unobserve(e.target);paint(e.target)}},{rootMargin:'240px'});
function renderArt(){document.querySelectorAll('canvas[data-art]:not([data-drawn])').forEach(c=>{c.dataset.drawn='true';painter.observe(c)})}
