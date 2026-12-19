// Move from the exact campaign pose to the selected miniature.
// Positive azimuth points the viewer towards the right bank.
const approaches={
 agincourt:[.284,.012,.119,.685,-.294,.304,'Agincourt','25 October 1415','The English line'],
 crecy:[-.206,-.231,.155,.473,.486,.354,'Crécy','26 August 1346','The ridge'],
 harfleur:[-.372,-.768,.121,.714,.304,.382,'Harfleur','August–September 1415','The French garrison'],
 march:[.260,-.566,.081,.648,-.606,.389,'The Somme','October 1415','The march to Calais']
};
const flightTime=2.85;
function approachView(w,h,clock,id,p){
 const [x,y,z,d,a,el]=approaches[id],wide=w>=h||h<470;
 const {sin,cos,min,max,PI}=Math,clamp=v=>min(1,max(0,v)),smooth=v=>clamp(v)**2*(3-2*clamp(v));
 const r=smooth(p/.97),tr=smooth(p/.8),s=smooth((p-.08)/.91);
 const lerp=(a,b,k)=>a+(b-a)*k;
 const yaw=lerp(0,a,r)-sin(PI*r)*.098,tilt=lerp(wide?1.025:.965,el,s);
 const dir=[sin(yaw)*cos(tilt),cos(yaw)*cos(tilt),-sin(tilt)];
 const up=[sin(yaw)*sin(tilt),cos(yaw)*sin(tilt),cos(tilt)],right=[cos(yaw),-sin(yaw),0];
 const distance=3.11*Math.pow(d/3.11,.85*r+.15*p);
 const eye=[lerp(.015,x,tr),lerp(-.05,y,tr),lerp(.04,z,tr)].map((v,i)=>v-dir[i]*distance);
 const c=pavilionCamera(w,h,clock,1,true,-1);
 const fy=lerp(c.lens[1],min(2.64,3.38*w/h),r);
 return {eye,dir,right,up,lens:[fy*h/w,fy,c.lens[2]*(1-tr),lerp(c.lens[3],.082,tr)],screen:[w,h],clock:[clock],orders:[id==='agincourt'?p:-1,id==='march'?p:-1],march:[id==='march'?1-smooth(p/.61):-1]}
}
// A short illuminated heading on the moving view. All text stays screen-aligned.
function locationInk(c,w,h,id,p,safe=0){
 const [, , , , , ,place,date,side]=approaches[id];
 const clamp=t=>Math.min(1,Math.max(0,t)),glide=t=>.5-.5*Math.cos(Math.PI*clamp(t));
 const a=glide((p-.18)*4),s=Math.min(w/385,h/685,1.5),mid=w*.5,base=h-safe-116*s-30;
 if(a<=0)return;
 c.save();c.globalAlpha=a;
 const shade=c.createLinearGradient(0,h,0,base-110*s);
 shade.addColorStop(0,'#090705fe');shade.addColorStop(.4,'#120e0aec');shade.addColorStop(.68,'#14100cae');shade.addColorStop(1,'#19120a00');
 c.fillStyle=shade;c.fillRect(0,0,w,h);
 c.translate(mid,base+14*(1-a)*s);c.scale(s,s);
 c.textAlign='center';c.textBaseline='middle';c.shadowColor='#000';c.shadowBlur=7;
 function glyph(t,y,font,colour){c.font=font;c.fillStyle=colour;c.fillText(t,0,y,338)}
 glyph(date.toUpperCase(),-21,'600 15px Cinzel, Georgia, serif','#e1bd7b');
 glyph(place,20,'46px Fell, Georgia, serif','#fff1ce');
 glyph(side,75,'italic 22px Fell, Georgia, serif','#efd7ab');
 c.shadowBlur=0;
 c.fillStyle='#e2bd76';
 for(let i of [-1,1]){c.save();c.scale(i,1);c.beginPath();c.moveTo(9,51);c.lineTo(120*a,52);c.lineTo(9,53);c.fill();c.restore()}
 c.translate(0,52);c.rotate(Math.PI*.25);c.fillRect(-3,-3,6,6);
 c.restore()
}
