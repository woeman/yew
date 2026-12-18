// The pavilion's three beeswax lights, hand-turned sockets and burnt linen wicks.
// Each local profile is in millimetres. The wick anchors are in scene metres.
function lights(G){
  const {tri,quad,tube,ball,mix,motion}=G;
  const {cos,sin,PI,max,min}=Math,T=PI*2;
  let seed=43785;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const brass=['#48311d','#74502a','#b78645','#573b22','#946231','#3f311e','#d0a25b'];
  const wax=['#ba8038','#dda450','#efbb69','#ffce79','#ffdf94','#f5bc56','#fff2ba'];
  // The gutter under the candle is shallow, with a returned edge.
  const socket=[[-31,19,1],[-29,23,4],[-25,24,1],[-22,25,4],[-20,29,2],[-18,29,0],[-15,32,1],
    [-11,44,2],[-9,48,4],[-7,50,0],[-5,50,4],[-3,51,6],[0,51,2],[1,49,1],[-1,47,3],[-4,46,0],[-6,36,3],[-5,25,1],[-5,0,4]];
  function one(x,y,z,top,diam,which){
    // top is the drip-pan elevation above the board. The whole arrangement
    // rests at z=.005 with the three wick heights supplied independently.
    const H=z*1000-5,R=diam*.5,s=R/30,rot=.39+which*1.85;
    const pos=(dx,dy,h)=>[x+dx*.001,y+dy*.001,.005+h*.001];
    const p=(a,r,h)=>pos(r*cos(a),r*sin(a),h);
    function drop(o,r,l,c,m=14,k=7){
      ball(o,[r*.001,r*.001,l*.001],c,m,k,4);
    }
    function strips(a,b,c,m,shade=.02){
      for(let j=0;j<a.length;j++){
        let k=(j+1)%a.length;
        quad(a[j],a[k],b[k],b[j],shade?mix(c,1+(rand()-.5)*shade):c,m);
      }
    }
    function spin(profile,count,offset=0){
      let prev;
      for(const [height,r,k,flute=0] of profile){
        const ring=Array.from({length:count},(_,j)=>{
          let a=T*j/count+rot;
          return p(a,s*r*(1+flute*cos(a*8)),offset+height);
        });
        if(prev)strips(prev,ring,brass[k],2,.093);
        prev=ring;
      }
    }
    motion(0);
    if(which===0){
      spin([[0,0,0],[0,63,1],[2,65,2],[6,65,1],[8,64,0],[11,64,4],[12,62,6],[13,60,3],[16,58,1],
        [18,57,4],[20,54,2],[23,53,1],[29,42,3,.076],[37,33,4,.12],[45,29,1,.10],[47,29,2],
        [49,33,4],[52,34,1],[54,33,2],[55,31,6],[57,23,0],[62,19,3],[65,17,2],[66,21,4],
        [70,22,1],[73,21,2],[75,16,4],[84,13,3],[91,12,1],[95,19,1],[98,25,2],[102,25,1],
        [105,24,2],[111,17,3],[114,14,1],[119,11,2],[172,10,1,.09],[180,12,3],[183,13,2],
        [185,19,4],[188,22,2],[192,22,3],[195,20,6],[199,13,1],[203,12,0],[205,16,2],[210,19,1],
        [top-31,19,3]],24);
      // Punched ribs on the bell base.
      for(let i=0;i<8;i++){
        let a=T*i/8;
        tube(p(a,52*s,23),p(a,32*s,45),.0026,.0007,brass[2],2,6,false);
        drop(p(a,54*s,21),1.9,2.2,brass[6],2,6);
      }
    } else if(which===1){
      spin([[0,0,1],[0,51,1],[2,53,2],[6,53,1],[9,52,0],[11,51,2],[12,50,6],[13,47,0],[16,45,3],
        [18,42,4],[23,34,1,.078],[27,31,2,.06],[29,30,1],[31,32,4],[33,32,2],[35,29,1],
        [38,23,4],[40,19,0],[top-31,19,1]],24);
    } else{
      spin([[0,0,0],[0,49,1],[1,51,2],[5,51,1],[7,50,4],[8,49,6],[9,45,3],[10,43,4],
        [13,42,0],[15,40,3],[18,38,4],[19,39,2],[20,43,0],[21,46,3],[23,50,4],
        [26,50,2],[27,49,6],[26,46,1],[20,41,3],[19,0,0]],24);
    }
    if(which!==2)spin(socket,24,top);
    const floor=top-4;
    // Broken lip of the candle. A thin upturned crown surrounds the molten pool.
    const crown=a=>H-1+2.8*sin(5*a+rot)+2.3*sin(3*a-rot)+1.36*cos(9*a+rot);
    const variation=a=>1.1*sin(4*a+rot)+.84*sin(7*a-rot)+.45*cos(a*13+rot);
    function bodyRing(fn){
      return Array.from({length:40},(_,j)=>fn(j*T/40));
    }
    let last;
    const rings=[
      [a=>p(a,R+4+variation(a),floor-1),0],
      [a=>p(a,R+2+variation(a),floor+7),1],
      [a=>p(a,R+variation(a),floor+.33*(H-floor)),1],
      [a=>p(a,R-1+variation(a),floor+.68*(H-floor)),2],
      [a=>p(a,R+.8*variation(a),crown(a)-13),2],
      [a=>p(a,R+1+variation(a),crown(a)-5),3],
      [a=>p(a,R+variation(a),crown(a)-1),4],
      [a=>p(a,R-4+.7*variation(a),crown(a)),6],
      [a=>p(a,R-7+.6*variation(a),crown(a)-2),4],
      [a=>p(a,R-10+.44*variation(a),H-10),5],
      [a=>p(a,R*.42,H-10.8),4],
      [a=>p(a,R*.15,H-10.8),5],
      [a=>p(a,0,H-11),1]
    ];
    for(let [fn,c] of rings){
      const ring=bodyRing(fn);
      if(last)strips(last,ring,wax[c],14,.077);
      last=ring;
    }
    // A single continuous rivulet with a bulb as it cools, curving slightly
    // as its path crosses a previous layer of wax.
    function run(a,r,h,len,w,col,tilt=0){
      let prev;
      const bend=rand()-.5;
      for(let [u,g,tint] of [[0,.44,1.09],[.06,.97,1.07],[.24,1,1.04],[.54,.66,1],[.8,.55,.98],
                              [.91,.95,.94],[.97,.73,.95],[1,0,1.02]]){
        const angle=a+bend*sin(u*3.55)*w/r;
        const radius=r+w*.21+tilt*u;
        const row=Array.from({length:7},(_,j)=>{
          const [X,Y,Z]=p(angle,radius,h-u*len);
          const q=T*j/7;
          return [X+w*.001*g*cos(q),Y+w*.001*g*sin(q),Z];
        });
        if(prev)strips(prev,row,mix(col,tint),14,.045);
        prev=row;
      }
    }
    for(let i=0;i<16;i++){
      let a=rot+T*(i+rand()*.39)/16;
      let w=2.2+rand()*3.5;
      let len=(.14+.86*rand()**1.6)*(H-floor);
      if(i%5===0)len=H-floor-5;
      let r=R+variation(a);
      run(a,r,crown(a)-1,len,w,wax[1+i%3],1.65);
      if(i%2===0){
        drop(p(a,r+.7,crown(a)-4),w*1.21,w*1.29,wax[4]);
        if(len>45)run(a+.112,r+1,crown(a)-5,len*.62,w*.52,wax[3],.6);
      }
    }
    // Low collar of spilled wax and two or three trails over the saucer edge.
    for(let j=0;j<9;j++){
      const a=j*T/9+rot;
      const l=rand()*4+4;
      ball(p(a,R+2,floor+1),[.011,.010,l*.001],wax[1+j%2],14,9,4);
    }
    const runoff=[[-1.19,.25,-2.86],[-.74,-2.11],[-1.37,-.51,2.01]][which];
    for(let a of runoff){
      const edge=(which===2?49:50)*s;
      const w=3.9+rand()*2;
      tube(p(a,R-2,floor+4),p(a,edge,top+1.2),w*.00115,w*.001,wax[2],14,8,false);
      drop(p(a,edge,top+.55),w,w,wax[3]);
      const L=which===2?top-1.4:Math.min(top-2,12+rand()*37);
      run(a,edge+.85,top+1,L,w*.86,wax[2],2);
      if(which===2){
        ball(p(a,edge+5,.98),[.011,.006,.0027],wax[1],14,9,4,a);
      }
    }
    // A charred wick against the honey-bright hollow at the base of the flame.
    tube(pos(0,0,H-12),pos(0,0,H+1.85),.0016,.0011,'#321808',0,7);
    tube(pos(0,0,H+1.85),pos(1.6,-.4,H+4),.00114,.00086,'#431f12',0,6);
    drop(pos(1.6,-.4,H+4),1.05,1.42,'#ff7530',11);
    motion(4,[x,y,z],1);
    // Slightly asymmetrical lifted flames taper into points over each wick.
    const scale=[1,.87,.79][which],bend=[4.1,-2.8,3.7][which];
    let previous;
    for(let [h,r,c] of [[1,.2,'#ec7931'],[3,3.7,'#9886ad'],[6,5.4,'#f8983c'],[10,6.1,'#fff2a4'],
                       [15,5.8,'#fffbe0'],[20,4.7,'#fff9c7'],[27,3.2,'#ffea82'],[33,1.74,'#ffbd47'],[41,0,'#ff922d']]){
      const a=h/41,spread=scale*r;
      const row=Array.from({length:12},(_,k)=>{
        const q=T*k/12;
        return pos(spread*cos(q)+bend*(a*a-.26*sin(a*4)),spread*sin(q)+.91*sin(4*a),H+h*scale);
      });
      if(previous)strips(previous,row,c,11,0);
      previous=row;
    }
    motion(0);
  }
  one(-.710,1.120,.418,256,58,0);
  one(-.555,1.160,.295,78,62,1);
  one(-.625,.957,.164,26,60,2);
}
