/* A few separate beads slide over the bowl, collect at the rolled edge,
   then leave the helmet. The rest profile is the same one used in head.py.
   Vertex 5 is the head bone in the 85-matrix palette. */
function makeDrops(tri){
  const phi=2.39996323;
  for(let j=0;j<28;j++){
    const a=(.396+phi*j)%6.2831853;
    const phase=(.14+.7548776662*j)%1;
    const rate=(3+j%4)/20;
    const seed=(.3+.569840296*j)%1;
    const v=[a,rate,phase];
    const A=[-1,-1,seed],B=[1,-1,seed],C=[1,1,seed],D=[-1,1,seed];
    tri(A,B,C,0xd4e3f5,0,[v,v,v]);
    tri(C,D,A,0xd4e3f5,0,[v,v,v]);
  }
}
const dropsVertex=`
  // The phases cycle an integer number of times in each twenty second take.
  float u=fract(pair.z+t*pair.y), seed=pos.z;
  float lng=pair.x;
  float crawl=smoothstep(.06,.53,u);
  crawl=clamp(crawl+.013*sin(crawl*23.+seed*19.)*sin(crawl*3.14159),0.,1.);
  float a=lng+.013*sin(17.*crawl+seed*53.)*sin(crawl*3.14159);
  float x=cos(a);
  // Piecewise interpolation along the actual iron shell. Radius and
  // crown elevation are in millimetres before attachment to the head.
  float s=mix(seed*2.5,8.,crawl);
  vec2 wh=vec2(23.,114.);
  wh=mix(wh,vec2(46.,105.),clamp(s,0.,1.));
  wh=mix(wh,vec2(68.,90.),clamp(s-1.,0.,1.));
  wh=mix(wh,vec2(85.,68.),clamp(s-2.,0.,1.));
  wh=mix(wh,vec2(94.,45.),clamp(s-3.,0.,1.));
  wh=mix(wh,vec2(99.,20.),clamp(s-4.,0.,1.));
  wh=mix(wh,vec2(101.,2.),clamp(s-5.,0.,1.));
  wh=mix(wh,vec2(112.,.4),clamp(s-6.,0.,1.));
  wh=mix(wh,vec2(150.,0.),clamp(s-7.,0.,1.));
  float w=wh.x;
  float z=211.+wh.y+.17*w*x+.05*w*pow(max(0.,x),4.)+(.49*x-.62)*max(0.,w-97.);
  float swell=smoothstep(.48,.605,u);
  float seconds=max(0.,(u-.61)/pair.y);
  float alive=smoothstep(.0,.078,u)*(1.-smoothstep(.09,.175,seconds));
  // Adhere to the surface until the bead passes the rim.
  w+=mix(1.4,2.5,swell);
  z+=1.7-8.*swell;
  vec3 local=vec3(w*sin(a),5.-1.12*w*x,z+1500.)*.001;
  vec3 center=(uBones[5]*vec4(local,1.)).xyz;
  center+=vec3(.081*seconds,0.,-seconds*(.019+4.905*seconds));
  float size=(.00175+.00145*seed)*(.72+.28*swell);
  float elong=1.28+.66*sin(3.14159*crawl)+1.55*swell+16.*seconds;
  p=center+size*(uRight*pos.x+uUp*pos.y*elong);
  C=vec4(pos.xy,alive,seed);
  n=-uDir;
`;
const dropsFragment=`
  vec2 st=C.xy;
  float d=dot(st,st);
  if(d>=1. || C.z<.002)discard;
  float edge=1.-smoothstep(.46,1.,d);
  float spec=1.-smoothstep(.01,.37,dot(st-vec2(-.23,.32),st-vec2(-.23,.32)));
  float gleam=.76+.21*cos(C.w*40.+6.2831853*.9*uTime+st.y*1.6);
  float water=.14+.32*smoothstep(.17,.9,d)+spec*.69+.18*smoothstep(.34,.83,-st.y);
  outColor=vec4(mix(vec3(.43,.51,.56),vec3(.95,.97,1.),spec+.25*edge),
                C.z*edge*water*gleam);
  return;
`;
