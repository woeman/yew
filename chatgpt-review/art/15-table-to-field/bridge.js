// The best belongs only to the short defence. A replay never records a win.
const recordKey='yew:study:six-volleys:best';
let personalBest=null;
try{
 const n=Number(localStorage.getItem(recordKey));
 if(n===5||n===6)personalBest=n
}catch{}
window.yewSortie=Object.freeze({
 best:()=>personalBest,
 audible:()=>sound,
 still:()=>!moving||still,
 audio(value){sound=!!value;sync()},
 record(source,n){
   if(frame?.isSortie&&source===frame.contentWindow&&(n===5||n===6)){
     personalBest=Math.min(n,personalBest??6);
     try{localStorage.setItem(recordKey,String(personalBest))}catch{}
   }
   return personalBest
 },
 exit(source,toBattle){
   if(!frame?.isSortie||source!==frame.contentWindow)return;
   if(!toBattle){
     leave('map','agincourt');
     $('sortie').focus({preventScroll:true});return
   }
   // Replace the short encounter without a title flash or a second camera descent.
   if(passage)settle();
   window.playField?.stop();frame.remove();frame=null;
   window.yewLaunch('agincourt')
 }
});
