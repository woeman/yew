// Small fittings on the board. The shaft follows the tangent to its trajectory.
function shafts(G){
 for(let i=0;i<18;i++){
  const f=i%3,row=Math.floor(i/3),y=-.067+.032*row+.006*(f%2),x=.119+.046*f+.093*y;
  const P=[x,y,.094],at=k=>[x+k,y,P[2]];
  G.motion(9,P,i+1);
  G.tube(at(-.018),at(.015),.00098,.00083,'#eac783',1,5,false);
  G.tube(at(.015),at(.020),.00185,0,'#b9cacc',3,5);
  G.tube(at(-.017),at(-.010),.00208,.0012,'#fff4db',5,4)
 }
 G.motion(0)
}
function orderBuilders(src){
 const replace=(a,b)=>{
   if(src.split(a).length!==2)throw Error('Scene revision changed '+a);
   src=src.replace(a,()=>b);
 };
 replace('const vertices=G.finish()', 'shafts(G);const vertices=G.finish()');
 replace('box([x,y,z],[.044,.027,.014]', 'motion(i===0?10:0,[x,y,z]);box([x,y,z],[.044,.027,.014]');
 replace('// The windmill above Crécy.', 'motion(0); // The windmill above Crécy.');
 replace('uniform vec3 eye,right,up,dir;', 'uniform vec3 eye,right,up,dir;uniform vec2 orders;');
 replace('P=p;vec3 v=p-eye;',`
 if(mode==9.){
  float i=floor(gain+.5);
  float r=(orders.x-.575-.048*sin(i*1.91)-.018*cos(i*7.1))/.279;
  if(r<0.||r>1.){gl_Position=vec4(2.,2.,2.,1.);P=p;return;}
  vec3 delta=vec3(.338+.094*fract(.719*i),base.y-.032+.056*fract(.415*i),.066)-base;
  float arc=.278+.124*fract(.297*i);
  vec3 mid=base+delta*r+vec3(0.,0.,arc*r*(1.-r));
  vec3 axis=normalize(delta+vec3(0.,0.,arc*(1.-2.*r)));
  vec3 side=normalize(vec3(-axis.y,axis.x,0.));
  mat3 turn=mat3(axis,side,cross(axis,side));
  p=mid+turn*local;N=turn*N;
 }else if(mode==10.){
  float r=smoothstep(.13,.97,orders.y);
  float y=-.093+.193*r;
  float a=1.570796-.58;
  vec3 longitudinal=normalize(vec3(0.,1.,-4.833*y));
  vec3 lateral=vec3(-1.,0.,0.);
  vec3 q=vec3(cos(.58)*local.x+sin(.58)*local.y,-sin(.58)*local.x+cos(.58)*local.y,local.z);
  vec3 deck=vec3(.211,-.544669+y,.102-2.4167*y*y)+mat3(longitudinal,lateral,cross(longitudinal,lateral))*q;
  p=deck;N.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*N.xy;
 }
 P=p;vec3 v=p-eye;`);
 return src
}
