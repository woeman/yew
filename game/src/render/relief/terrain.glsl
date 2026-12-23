  if(m==19||m==20){
    vec2 uvw=P.xy;
    vec3 co=texture(dirt,uvw*.132).rgb;
    vec3 detail=texture(dirt,uvw*1.47).rgb;
    vec3 scratch=texture(dirt,uvw.yx*.426+co.rg*.012).rgb;
    float grainy=dot(vec3(.42,.23,.35),vec3(co.b,detail.b,scratch.b));
    float furrow=pow(max(0.,.5+.5*cos(uvw.x*21.5+.96*sin(uvw.y*1.81+uvw.x*.76)+scratch.b*3.)),5.);
    ivec2 cell=ivec2(clamp(floor(vec2(P.x,-P.y)),vec2(0),field.xy-1.));
    int i=cell.x+cell.y*int(field.x);
    float mud=texelFetch(joints,ivec2(i%256,254+i/256),0).r;
    float moisture=clamp(.14+.51*field.z+mud*.82,0.,1.);
    float pool=(1.-smoothstep(.29,.417,grainy))*(.11+.89*moisture);
    n=normalize(vec3((co.rg-.5)*1.48+(detail.rg-.5)*.88+(scratch.rg-.5)*1.21+n.xy,1.));
    float grass=smoothstep(-.026,.08,C.g-C.r);
    vec3 soil=mix(C,C*vec3(.47,.425,.39),.65*mud);
    soil*=.34+1.51*grainy+.15*co.b-.19*furrow*(1.-grass);
    float gleam=pow(max(0.,dot(n,H)),32.);
    c=soil*(.51+.46*max(dot(n,L),0.)+.18*detail.b);
    c+=vec3(.32,.32,.26)*gleam*moisture;
    c=mix(c,sky(reflect(-V,vec3(0.,.04,1.)))*.87,pool*(.55-.33*grass));
    if(m==20){
      float wave=.5+.5*sin(P.y*46.+scratch.g*4.+t*1.75+P.x*6.);
      c=mix(C*.57,vec3(.37,.51,.57),.17+grainy*.54);
      c+=vec3(.46,.49,.48)*pow(wave,6.)*min(1.,scratch.r);
    }
  }else{
