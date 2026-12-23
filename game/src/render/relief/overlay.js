// Ground-space selection stays in the renderer. Status strokes keep a physical
// minimum width so a player can distinguish depleted quivers on a small screen.
export function marks16(c,g,p,ui,t){
 const {s,sy,k,ox,oy}=p, lift=Math.sqrt(1-k*k)*s;
 const ink='#180f0bec',gold='#ffd780', clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const X=x=>ox+s*x, Y=y=>oy+sy*y, vis=(x,y)=>x>-s&&x<p.w+s&&y>-2*s&&y<p.h+2*s;
 const bar=(x,y,v,color)=>{
  const w=clamp(s*.69,11,38);
  c.fillStyle=ink;c.fillRect(x-w/2-1,y-1,w+2,4);
  c.fillStyle=color;c.fillRect(x-w/2,y,w*clamp(v,0,1),2)
 };
 function glint(x,y,f){
  if(!(f>0))return;
  c.save();c.translate(x,y);c.rotate(t*2);c.globalAlpha=Math.min(1,8*f);
  const r=clamp(.16*s,4,13);
  c.strokeStyle='#ffe9a4';c.lineWidth=1.3;
  for(let i=0;i<6;i++){c.rotate(1.047);c.beginPath();c.moveTo(0,-2);c.lineTo(0,-r*(.7+.22*(i%3)));c.stroke()}
  c.restore()
 }
 c.save();
 c.beginPath();c.rect(ox,oy,g.W*s,g.H*sy);c.clip();
 c.strokeStyle='#c19c636e';c.lineWidth=1.5;c.strokeRect(ox,oy,g.W*s,g.H*sy);
 for(const st of g.structs){
  const x=X(st.x),y=Y(st.y);if(st.dead||!vis(x,y))continue;
  const top=y-sy*.31-lift*.48,base=y+.42*sy;
  if(st.hp<st.s.hp-.01)bar(x,top-6,st.hp/st.s.hp,st.ai?'#80aec8':'#e2b753');
  if(st.quiver!=null&&!st.ai){
   const q=st.quiver/Math.max(1,(st.s.men||1)*g.D.RULES.quiver.perMan*(st.s.quiverMul||1));
   if(q<.999||ui.select===st)bar(x,top-1,q,q<.25?'#ff8836':'#f6edd7')
  }
  const levels=Object.values(st.upgrades||{}).reduce((a,b)=>a+b,0)+(st.drill||0)+(st.form?1:0);
  if(levels||st.rank){
   const n=Math.min(6,levels+(st.rank||0)),d=clamp(.12*s,3,7);
   c.save();c.translate(x-(n-1)*d/2,base);
   for(let j=0;j<n;j++){
    c.save();c.rotate(.7854);c.fillStyle=j<levels?gold:'#eee7dc';c.strokeStyle=ink;c.lineWidth=1.2;
    c.fillRect(-d*.32,-d*.32,.64*d,.64*d);c.strokeRect(-d*.32,-d*.32,.64*d,.64*d);c.restore();c.translate(d,0)
   }c.restore()
  }
  if(st.arrow==='fire'||st.arrow==='bodkin'||g.hero?.retinue?.includes(st.id)){
   c.fillStyle=st.arrow==='fire'?'#ff7c28':st.arrow==='bodkin'?'#dae2e8':gold;
   c.strokeStyle=ink;c.lineWidth=1;c.beginPath();c.arc(x+.36*s,base,2.6,0,7);c.fill();c.stroke()
  }
  if(st.flanked){c.strokeStyle='#de4639';c.lineWidth=2;c.strokeRect(x-.48*s,y-.48*sy,.96*s,.96*sy)}
  if(st.dry||(st.state&&st.state!=='steady')){
   const msg=st.dry?'No arrows':st.state==='broken'?'×':'!';
   c.textAlign='center';c.font='bold '+(st.dry?11:16)+'px Georgia';c.lineWidth=3;c.strokeStyle=ink;c.fillStyle='#ffbc78';
   c.strokeText(msg,x,top-7);c.fillText(msg,x,top-7)
  }
  glint(x,y-.29*lift,st.hitFlash)
 }
 const h=g.hero;
 if(h&&h.down<=0){
  const x=X(h.x),y=Y(h.y),r=s*(ui.heroSel?.56:.42);
  c.beginPath();c.ellipse(x,y,r,r*k*.67,0,0,Math.PI);c.strokeStyle=ink;c.lineWidth=3;c.stroke();c.strokeStyle=gold;c.lineWidth=1.25;c.stroke();
  if(h.hp<h.maxHp)bar(x,y-lift*.98-5,h.hp/h.maxHp,gold);
  glint(x,y-.61*lift,h.hitFlash)
 }
 for(const e of g.enemies){
  const x=X(e.x),y=Y(e.y);if(e.dead||!vis(x,y))continue;
  const h=(e.def.move==='horse'?1.15:.66)*lift;
  if(e.hp<e.maxHp-.01)bar(x,y-h-5,e.hp/e.maxHp,'#d6694c');
  if(e.burn){const r=s*.35;const a=c.createRadialGradient(x,y-h*.5,0,x,y-h*.5,r);a.addColorStop(0,'#ff8b35ad');a.addColorStop(1,'#dd300000');c.fillStyle=a;c.fillRect(x-r,y-h*.5-r,r*2,r*2)}
  glint(x,y-.51*h,e.hitFlash)
 }
 for(const a of g.shots){
  if(a.t<0||a.done||!a.T)continue;
  const u=Math.min(1,a.t/a.T),du=Math.min(u,.038/a.T),v=u-du;
  const x=X(a.x),y=Y(a.y)-lift*(a.h+.68*(1-u)+.15);
  const x0=x-(a.tx-a.x0)*s*du,y0=y-(a.ty-a.y0)*sy*du+lift*(a.h-4*a.peak*v*(1-v)-.68*du);
  if(!vis(x,y)||!Number.isFinite(y0))continue;
  c.beginPath();c.moveTo(x0,y0);c.lineTo(x,y);c.strokeStyle=a.a.burn?'#ffbe4cb0':'#fff1c689';c.lineWidth=clamp(s*.013,.78,1.3);c.stroke()
 }
 c.restore()
}
