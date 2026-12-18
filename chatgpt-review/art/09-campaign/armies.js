/* The two hosts on the relief map. The figure patterns below use full-size
   metres. Each is cast at a little under 1:30, on an oval pewter foot. */
function armies(G){
 const {tri,quad,tube,ground,motion}=G;
 const {cos,sin,PI}=Math;
 const tin='#88847c',plate='#b4b5ad',steel='#65676a',mail='#444443',
       soot='#292626',bronze='#a87c40',gold='#dcaf5c',boot='#423127',
       strap='#593b24',yew='#ad7035',flax='#ceb88c',shade='#796250';
 const linen=['#cebb98','#b8a686','#ded0b3','#a6997e','#bfab86'];
 const cloaks=['#694430','#574336','#78503b','#514538','#6d493b'];
 const coats=['#463730','#716153','#574037','#322d2a','#625349'];
 const azure=['#233f67','#263861','#25446b','#2d4564'];
 const skin=['#ac7952','#c1956f','#b78a66','#986c4d'];
 const tau=2*PI;
 const shift=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z];
 const along=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t);

 // Set up a local frame for this one miniature. +x is its line of sight.
 function cast(x,y,angle,scale,mounted){
  const c=cos(angle),s=sin(angle),h=ground(x,y);
  const P=([u,v,w])=>[x+scale*(c*u-s*v),y+scale*(s*u+c*v),h+scale*(.089+w)];
  const rod=(a,b,r,R,col,m=3,n=5)=>tube(P(a),P(b),scale*r,scale*R,col,m,n,false);
  const face=(a,b,d,e,col,m)=>quad(P(a),P(b),P(d),P(e),col,m);
  // Join elliptical sections. A zero-radius ring closes a solid with a fan.
  function loft(rows,col,m=3,k=6,axis=2){
   let last,rad;
   for(const [a,b,d,r,t=r] of rows){
    const ring=[];
    for(let i=0;i<k;++i){
     const f=tau*(i+.5)/k,l=r*cos(f),v=t*sin(f);
     ring.push(P(axis===2?[a+l,b+v,d]:axis===0?[a,b+v,d+l]:[a+l,b,d+v]));
     if(last&&i>0)join(i-1,i);
    }
    if(last)join(k-1,0);
    function join(i,j){
     if(rad&&r)quad(last[i],last[j],ring[j],ring[i],col,m);
     else if(rad)tri(last[i],last[j],ring[i],col,m);
     else if(r)tri(last[i],ring[j],ring[i],col,m);
    }
    last=ring;rad=r;
   }
  }
  const l=mounted?1.17:.436,w=mounted?.561:.356;
  loft([[0,0,-.197,l,w],[0,0,-.048,l,w],[0,0,-.003,l-.04,w-.042],[0,0,0,0]],steel,3,12);
  loft([[0,0,-.069,l+.004,w+.004],[0,0,-.043,l+.004,w+.004]],bronze,2,12);
  return {P,rod,loft,face};
 }

 function bowman(file,row){
  const i=row*3+file,y=-.067+.032*row+.006*(file%2);
  const x=.103+.046*file+.093*y;
  const pull=file===2&&(row%3!==1)||file===1&&(row===1||row===4);
  const {rod,loft}=cast(x,y,-.308+.094*sin(i*13),.0346+.00075*sin(i*7),false);
  const coat=linen[(i*3+2)%5],cape=cloaks[i%5],face=skin[i%4];
  const lean=.025+.048*cos(i*4);
  for(const side of [-1,1]){
   const l=side*(.207+.042*cos(i*8)),y=.098*side;
   // Cuffed calf, pointed shoe and the folds at the knee.
   loft([[l+.046,y,.004,0],[l+.056,y,.031,.182,.088],[l,y,.119,.093,.077],
         [l,y,.274,.096,.087]],boot,4,5);
   loft([[l,y,.24,.082,.081],[l*.91,y,.461,.107,.084],[l*.49,y,.812,.128,.112]],cape,5,5);
   rod([l,y,.231],[l,y,.26],.098,.102,strap,4,5);
  }
  loft([[0,0,.625,0],[0,0,.654,.224,.331],[0,0,.939,.157,.208],
        [lean,0,1.244,.194,.279],[lean,0,1.389,.157,.217]],coat,5,7);
  loft([[0,0,.91,.186,.24],[0,0,.986,.173,.225]],strap,4,7);
  rod([.154,-.049,.948],[.154,.036,.948],.041,.041,bronze,2,4);
  loft([[-.079,-.201,.762,0],[-.079,-.217,.832,.111,.093],[-.079,-.208,.937,.076,.078]],boot,4,5);
  loft([[lean-.068,0,1.201,.246,.255],[lean-.024,0,1.364,.259,.346],
        [lean-.037,0,1.467,.168,.186],[lean-.047,0,1.525,.124,.139]],cape,5,7);
  loft([[lean+.066,0,1.386,0],[lean+.055,0,1.453,.122,.124],[lean+.024,0,1.643,.157,.151]],face,0,6);
  rod([lean+.153,0,1.542],[lean+.204,0,1.496],.036,.014,face,0,4);
  // Broad sloped kettle hat and a narrow rolled rim.
  loft([[lean,0,1.555,.253,.237],[lean,0,1.636,.171,.158],[lean-.021,0,1.767,.133,.134],
        [lean-.036,0,1.812,0]],i%3?tin:steel,3,9);
  loft([[lean,0,1.541,.255,.24],[lean,0,1.57,.255,.239]],plate,3,9);

  // Arrow bag on the back hip with a fan of individual fletchings.
  rod([-.173,.176,.538],[-.276,.214,1.077],.056,.123,strap,4,6);
  rod([-.267,.214,1.023],[-.281,.214,1.082],.128,.133,bronze,2,6);
  for(let f=-1;f<=1;++f){
   const tail=[-.391+f*.074,.209+f*.069,1.312+.064*cos(i+f*3)];
   const root=[-.249,.215,1.01],tip=along(root,tail,.636);
   rod(root,tip,.015,.013,yew,1,3);
   rod(tip,tail,.028,.016,flax,5,4);
  }

  const hand=pull?[.738,.096,1.432]:[.432,.203,1.087+.117*sin(i*5)];
  const hook=pull?[.117,.061,1.439]:[.179,-.094,1.053];
  for(const left of [true,false]){
   const arm=[lean,left?.244:-.241,1.305],wrist=left?hand:hook;
   const elbow=left?(pull?[.407,.209,1.337]:[.198,.303,1.03]):
     (pull?[-.275,-.218,1.422]:[-.033,-.275,1.069]);
   rod(arm,elbow,.126,.091,coat,5,6);
   rod(elbow,wrist,.101,.065,left?strap:coat,left?4:5,6);
   rod(shift(wrist,0,0,-.067),shift(wrist,0,0,.079),.076,.061,face,0,5);
  }
  // The drawn stave bends well back from the grip. A looser bow rests
  // upright, tilted differently on each cast, with the same two horn tips.
  for(const end of [-1,1]){
   let a=hand,r=.037;
   for(let k=1;k<=5;k++){
    const q=k/5,bulge=(pull?.415:.145)*q*q,
          tilt=pull?.069:.151*sin(4*i+.1);
    const b=shift(hand,-bulge+tilt*q*end,.045*q*end,end*q*(pull?.836:.95));
    rod(a,b,r,r-.0044,yew,1,4);
    a=b;r-=.0044;
   }
   rod(a,shift(a,-.015,0,.035*end),.022,.011,shade,4,4);
   rod(a,pull?hook:shift(hand,-.145),.007,.007,flax,5,3);
  }
  if(pull){
   const tip=shift(hand,.197,.018,.05);
   rod(hook,tip,.016,.012,yew,1,4);
   rod(tip,shift(tip,.071),.028,0,plate,3,4);
  }
 }

 function knight(file,row){
  const i=file*4+row;
  const y=-.057+.046*row+.012*file;
  const x=.371+.091*file+.064*y;
  const {loft,rod,face}=cast(x,y,PI+.242+.138*cos(5*i),.0313+.00081*sin(i*9),true);
  const blue=azure[(i*3+1)%4],hide=coats[i%5],light=i%3?tin:plate;
  const turn=.127*sin(i*14),nose=1.519+.103*sin(i*8);
  // Rounded croup, barrel and breast, arching poll and tapered head.
  loft([[-1.041,0,1.171,0],[-.815,0,1.244,.38,.354],[-.452,0,1.169,.448,.391],
        [.224,0,1.195,.476,.398],[.677,0,1.242,.409,.362],[.918,0,1.246,0]],hide,3,8,0);
  loft([[.43,0,1.189,.418,.359],[.599,0,1.553,.396,.263],[.804,turn*.51,1.837,.286,.176],
        [1.04,turn,2.035,.147,.142]],hide,3,8);
  loft([[1.42,turn,nose-.068,0],[1.406,turn,nose,.131,.13],[1.293,turn,nose+.156,.143,.115],
        [1.096,turn,1.952,.239,.167],[1.018,turn,2.093,.154,.137],[.981,turn,2.139,0]],hide,3,7);
  loft([[.351,0,1.562,.122,.171],[.518,turn*.22,1.823,.132,.128],[.741,turn*.6,2.001,.133,.113],
        [1.011,turn,2.105,.094,.072]],soot,3,6);
  loft([[-.802,0,1.458,.079,.089],[-1.096,.02,1.221,.129,.098],[-1.151,.024,.657,.134,.121],
        [-1.319,.138,.367,0]],soot,3,6);
  loft([[1.365,turn,nose+.052,.165,.145],[1.312,turn,nose+.122,.167,.142]],strap,4,7);
  // Chamfron, brass brow boss, ears, bit and cheek straps.
  loft([[1.431,turn,nose+.122,.068,.064],[1.278,turn,1.937,.092,.128],
        [1.097,turn,2.082,.109,.101]],light,3,5);
  rod([1.291,turn,1.944],[1.39,turn,1.967],.077,.026,gold,2,6);
  for(const s of [-1,1]){
   rod([1.018,turn+.075*s,2.044],[.964,turn+.169*s,2.297+.034*sin(i+s)],.074,0,hide,3,5);
   rod([1.355,turn+s*.123,nose+.071],[1.057,turn+s*.156,2.029],.032,.026,boot,4,4);
   rod([1.341,turn+s*.12,nose+.072],[1.341,turn+s*.174,nose+.072],.048,.046,bronze,2,6);
   rod([1.34,turn+s*.143,nose+.075],[.74,s*.277,1.519],.019,.015,strap,4,4);
   rod([.74,s*.277,1.519],[.337,s*.219,1.923],.015,.021,strap,4,4);
   for(const fore of [-1,1]){
    const x=.619*fore,y=.209*s,step=.177*cos(i*9+s*1.63+fore*.692);
    const hoof=x+step-(fore<0?.147:0),kick=s===1&&fore>0&&i%3===0?.167:0;
    const knee=x+(fore<0?-.244:.023)+kick;
    loft([[hoof,y,.106+kick,.072,.077],[knee,y,.56+kick,.087,.081],
          [x,y,.927,.154,.141],[x,y,1.249,.208,.168]],hide,3,5);
    loft([[hoof+.045,y,.009+kick,.129,.104],[hoof,y,.153+kick,.078,.082]],soot,3,6);
    rod([knee,y,.51+kick],[knee,y,.626+kick],.102,.105,steel,3,5);
   }
  }
  // Saddlecloth, horse furniture and a split front hem.
  loft([[-.526,0,1.139,.543,.473],[.247,0,1.131,.53,.468]],blue,5,8,0);
  loft([[-.565,0,.571,.565,.493],[-.531,0,1.084,.561,.474],[-.489,0,1.429,.521,.432],
        [-.417,0,1.616,.239,.25]],blue,5,9);
  loft([[-.571,0,.564,.571,.496],[-.565,0,.614,.574,.499]],gold,2,9);
  for(const s of [-1,1]){
   const hem=(q,h=0)=>[.988-.67*q*q+.039*cos(q*19),s*.442*q,.863-.324*q+h];
   const band=q=>[.971-.658*q*q,s*.428*q,1.306];
   for(let j=0;j<6;j++){
    const a=j/6,b=(j+1)/6;
    face(band(a),band(b),hem(b),hem(a),blue,5);
    face(hem(a),hem(b),hem(b,-.052),hem(a,-.052),gold,2);
   }
   rod([.899,0,1.099],[.61,s*.367,1.402],.049,.049,strap,4,5);
   rod([.61,s*.367,1.402],[.212,s*.367,1.587],.049,.051,strap,4,5);
  }
  rod([.929,0,1.104],[1.007,0,1.104],.103,.076,gold,2,7);

  // Mounted man-at-arms, articulated greaves, mail skirts and bascinet.
  const lean=.074+.077*sin(i*7);
  loft([[0,0,1.461,.282,.349],[.019,0,1.751,.187,.228],[lean,0,1.996,.231,.313],
        [lean,0,2.128,.124,.131]],steel,3,7);
  loft([[0,0,1.672,.223,.259],[lean,0,1.952,.251,.323],[lean,0,2.049,.208,.272]],light,3,7);
  loft([[.01,0,1.681,.223,.272],[.016,0,1.747,.232,.279]],strap,4,7);
  loft([[lean,0,2.043,.207,.208],[lean+.037,0,2.246,.184,.187],[lean+.01,0,2.409,.134,.141],
        [lean-.066,0,2.539,0]],plate,3,8);
  loft([[lean+.075,0,2.083,.127,.122],[lean+.194,0,2.182,.148,.158],
        [lean+.078,0,2.261,.164,.159]],tin,3,7);
  loft([[lean+.063,0,2.236,.191,.19],[lean+.064,0,2.278,.194,.191]],soot,3,8);
  for(const s of [-1,1]){
   const knee=[.278,s*.444,1.306],ankle=[.083,s*.458,.939];
   rod([0,s*.191,1.601],knee,.164,.118,mail,3,6);
   rod(knee,ankle,.111,.087,plate,3,6);
   rod([.255,s*.434,1.257],[.281,s*.436,1.397],.147,.126,light,3,6);
   rod(ankle,[.327,s*.469,.908],.106,.06,steel,3,6);
   rod([.144,s*.477,.867],[.222,s*.481,.893],.089,.09,bronze,2,5);
   const shoulder=[lean,s*.259,1.995],elbow=[.105,s*.362,1.758];
   const hand=s<0?[.321,-.395,1.918]:[.37,.214,1.906];
   rod(shoulder,elbow,.137,.092,steel,3,6);
   rod(elbow,hand,.111,.076,light,3,6);
   rod(shift(hand,0,0,-.071),shift(hand,0,0,.082),.085,.079,steel,3,6);
   loft([[lean,s*.313,1.894,.153,.137],[lean,s*.277,2.041,.141,.139],
         [lean,s*.251,2.114,0]],plate,3,6);
  }
  const hand=[.321,-.395,1.918],tip=[.712+.396*sin(i*8),-.462,3.93+.254*cos(i*4)];
  rod(along(hand,tip,-.609),hand,.051,.048,strap,1,6);
  rod(hand,tip,.052,.026,i%2?yew:boot,1,6);
  rod(along(hand,tip,.949),tip,.045,.048,bronze,2,5);
  rod(tip,along(hand,tip,1.117),.087,0,plate,3,5);
 }

 for(let f=0;f<3;f++)for(let j=0;j<6;j++)bowman(f,j);
 for(let f=0;f<2;f++)for(let j=0;j<4;j++)knight(f,j);
 for(let j=0;j<9;j++){
  const y=-.078+.023*j,x=.231+.009*sin(4*j),z=ground(x,y);
  const a=[x,y,z-.0031],b=[x+.026,y+.005*cos(7*j),z+.033+.006*sin(j*8)];
  tube(a,b,.0036,.0025,strap,1,5,false);
  tube(b,along(a,b,1.183),.0026,0,flax,1,5,false);
 }

 function standard(french){
  const x=french?.426:.171,y=french?.108:.109,z=ground(x,y),dir=french?1:-1;
  const h=z+(french?.173:.164),top=[x,y,h];
  tube([x,y,z-.003],[x,y,z+.006],.012,.008,steel,3,10);
  tube([x,y,z+.006],top,.0028,.0019,boot,1,8);
  for(const b of [h-.054,h+.001,z+.009]){
   tube([x,y,b-.002],[x,y,b+.002],.00351,.00346,bronze,2,8);
  }
  tube([x,y,h+.003],[x,y,h+.007],.00186,.0051,gold,2,6);
  tube([x,y,h+.007],[x,y,h+.016],.0051,0,gold,2,6);
  const len=french?.079:.083,depth=.052;
  function silk(u,v,offset=0){
   return [x+dir*len*u,y-.018*u+.0055*sin(9*u)*u+.0019*sin(14*u+1.3*v)*u+offset,
           h-depth*v-.0074*sin(PI*u)-.0032*u+.0028*u*sin(9*u+v)];
  }
  motion(1,top,1);
  const cols=24,stops=french?[0,.034,.247,.49,.735,.964,1]:[0,.041,.357,.643,.957,1];
  for(let i=0;i<cols;i++){
   const a=i/cols,b=(i+1)/cols;
   for(let j=0;j<stops.length-1;j++){
    const t=stops[j],v=stops[j+1];
    const red=j===2||i>=10&&i<14;
    const col=french?(j===0||j===5?bronze:'#1d406f'):(red?'#ac2e21':'#ebe1c3');
    quad(silk(a,t),silk(b,t),silk(b,v),silk(a,v),col,5);
   }
  }
  if(french){
   // Three embroidered lilies, worked on both sides of the folded silk.
   for(const [u,v] of [[.273,.276],[.718,.276],[.502,.715]])for(const side of [-1,1]){
    const at=(a,b)=>silk(u+a*.129,v+b*.204,side*.00054);
    function petal(o,points){
     for(let i=1;i<points.length;i++)tri(at(...o),at(...points[i-1]),at(...points[i]),gold,10);
    }
    petal([0,-.296],[[0,-1],[.286,-.571],[.225,-.162],[.104,.19],[-.104,.19],
                       [-.225,-.162],[-.286,-.571],[0,-1]]);
    for(const s of [-1,1]){
     petal([.524*s,-.156],[[.127*s,.166],[.276*s,-.269],[.478*s,-.454],[.799*s,-.406],
                            [.943*s,-.125],[.808*s,.209],[.653*s,.232],[.702*s,.011],
                            [.571*s,-.069],[.42*s,-.01],[.302*s,.17],[.127*s,.166]]);
     tri(at(.163*s,.267),at(.357*s,.276),at(.593*s,.674),gold,10);
    }
    quad(at(-.108,.202),at(.108,.202),at(.247,.662),at(0,.96),gold,10);
    tri(at(0,.96),at(-.247,.662),at(-.108,.202),gold,10);
    quad(at(-.478,.105),at(.478,.105),at(.478,.29),at(-.478,.29),gold,10);
   }
  }
  motion(0);
 }
 standard(false);
 standard(true);
}
