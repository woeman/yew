// A separate close-up camera. It never alters the projected controls used by the game.
const studies=[
 ['The King’s Pavilion',.017,.289,.195,2.795,-.173,.291],
 ['The Channel',-.507,.352,.112,.631,.442,.294],
 ['Calais',.114,.599,.124,.811,.583,.422],
 ['The English line',.285,.011,.122,.816,-.239,.346],
 ['Crécy',-.209,-.233,.144,.472,.37,.32],
 ['The Somme',.264,-.566,.079,.645,-.59,.46],
 ['Harfleur',-.372,-.768,.125,.706,.364,.44],
 ['The dispatch',.76,1.100,.117,1.365,-.394,.379],
 ['By candlelight',-.632,1.08,.231,1.029,.356,.18]
];
function studyView(w,h,t,pose){
 const [x,y,z,d,angle,pitch]=pose;
 const {sin,cos,min}=Math;
 const dir=[sin(angle)*cos(pitch),cos(angle)*cos(pitch),-sin(pitch)];
 const right=[cos(angle),-sin(angle),0],up=[sin(angle)*sin(pitch),cos(angle)*sin(pitch),cos(pitch)];
 const eye=[x,y,z].map((v,i)=>v-dir[i]*d);
 const fy=min(2.62,3.138*w/h);
 return {eye,dir,right,up,lens:[fy*h/w,fy,0,.012],screen:[w,h],march:[-1],clock:[t]}
}
