// Both the relief and the painted map use the same two touch targets.
function twinOrders(c,hits,center,rideY,sideW,H,scale,state){
 const gap=Math.max(6,Math.min(16,9*scale)),width=Math.min(sideW*.944,416*scale);
 const W=(width-gap)/2,unit=Math.min(H/53,W/148);
 function plate(id,label,cx,red){
  const x=cx-W/2,y=rideY-H/2;
  hits[id]=[x,y,W,H];
  c.save(); c.translate(cx,rideY+(state.pressed===id?1.5:0));
  if(state.pressed===id)c.scale(.973,.973);
  function edge(inset){
   const a=W/2-inset,b=H/2-inset,q=Math.max(2,Math.min(10,9*unit)-inset*.4);
   c.beginPath();c.moveTo(-a+q,-b);c.lineTo(a-q,-b);c.lineTo(a,-b+q);c.lineTo(a,b-q);
   c.lineTo(a-q,b);c.lineTo(-a+q,b);c.lineTo(-a,b-q);c.lineTo(-a,-b+q);c.closePath()
  }
  function fill(g,...values){
   values.forEach((v,i)=>g.addColorStop(i/(values.length-1),v));c.fillStyle=g;c.fill()
  }
  c.shadowColor='#0b0505';c.shadowBlur=6;c.shadowOffsetY=3;
  edge(0);fill(c.createLinearGradient(-W*.5,-12,W*.5,9),'#855531','#ffde9f','#a06331','#dfb06a','#fff0bd','#885330');
  c.shadowBlur=c.shadowOffsetY=0;
  edge(2);fill(c.createLinearGradient(0,-H/2,0,H/2),...(red?['#3c0d08','#983326','#6f180e','#320e09']:['#181e20','#383c38','#25261f','#0d100d']));
  c.lineWidth=1;c.strokeStyle='#1b1007';c.stroke();
  edge(4);c.strokeStyle=red?'#ffcd7a88':'#eac67660';c.stroke();
  if(state.focus===id){edge(-1);c.lineWidth=2;c.strokeStyle='#fff1ce';c.stroke()}
  c.textAlign='center';c.textBaseline='middle';
  c.shadowColor='#110604';c.shadowBlur=3;c.shadowOffsetY=1;c.fillStyle='#ffedc4';
  const two=W<111,sz=two?Math.min(17,H*.345):Math.min(27,H*.401,W/7.65);
  c.font=sz+'px Fell, Georgia, serif';
  const rows=two?label.split(' '):[label];
  rows.forEach((row,j)=>c.fillText(row,0,1.2+(j-(rows.length-1)*.5)*sz*1.04,W-17));
  if(W>=157){
   for(const d of [-1,1]){
    c.save();c.translate(d*(W*.5-12),0);c.rotate(Math.PI/4);c.fillStyle='#dec088';c.fillRect(-2,-2,4,4);c.restore()
   }
  }
  c.restore()
 }
 plate('ride','Tower defence',center-(W+gap)/2,false);
 plate('sortie','Six volleys',center+(W+gap)/2,true)
}
