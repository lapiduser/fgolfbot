import {patch,rail,smooth} from './courses.js';

const layouts=[
 {label:'Излучина',x:[0,0,-3.4,-3.7,1.3,1.3],w:[4.4,4.0,4.2,3.8,4.6,6.1],kit:'posts',hint:'Рикошет от двух диагональных бортов.'},
 {label:'Встречный вираж',x:[-2.9,-1.8,2.7,3.4,-1.1,-1.8],w:[5,4.8,4.5,4.7,4.7,6],kit:'piston',hint:'Подожди, пока боковой поршень освободит дугу.'},
 {label:'Зелёный карман',x:[2.6,2.5,1.4,-3.1,-2.8,-1.4],w:[4.4,4.7,4.6,5.6,4.0,6.3],kit:'sand',hint:'Срезай по борту и обойди песчаный карман.'},
 {label:'Переправа',x:[0,-1.2,-2.6,-2.5,0,1.5],w:[4.8,4.7,3.5,4.0,4.0,5.9],kit:'bridge',hint:'Узкий мост короче, широкая дуга даёт запас.'},
 {label:'Тихий амфитеатр',x:[2,1.5,-.4,-.7,-.35,.8],w:[4.8,4,3.9,5.6,6.4,7.2],kit:'bowl',hint:'Склон финальной площадки помогает поймать флажок.'},
 {label:'Двойная тропа',x:[0,1.3,2.5,2.5,0,-1.3],w:[4.7,4.3,3.8,3.7,4.7,5.85],kit:'fork',hint:'Выбирай прямую дорожку или петлю по внешней дуге.'},
 {label:'Скоростная дуга',x:[-2.2,-2.1,1.6,3.9,3.3,2.0],w:[4.7,4.1,4.7,5.8,4.6,6.3],kit:'boost',hint:'Зелёная дорожка прибавит скорости, оставь место для торможения.'},
 {label:'Ворота',x:[0,-2.3,-1.8,2.4,2.8,0],w:[4.5,5.3,4.7,5.0,4.7,6.1],kit:'gate',hint:'У двух каменных ворот оставлен свободный проход.'},
 {label:'Верхний обход',x:[0,-1.4,-2.4,-1.4,1.4,0],w:[4.8,4.6,4.2,5.1,4.3,6.6],kit:'ramp',hint:'Можно подкатить по дуге или перепрыгнуть часть подъёма.'},
 {label:'Дальний флажок',x:[2.7,3.2,-.8,-3.2,-2.8,.4],w:[4.8,5.1,4.45,4.7,5.6,6.7],kit:'spinner',hint:'Смотри на вертушку и планируй заключительный удар.'}
];

const families=[
 {theme:'forest',tag:'бор',accent:0xbce578,sequence:[0,1,2,3,4,5,6,7,9]},
 {theme:'canyon',tag:'каньон',accent:0xffbb72,sequence:[0,1,2,3,4,5,6,8,9]},
 {theme:'snow',tag:'снег',accent:0xbff5ff,sequence:[0,1,2,3,4,5,6,7,8,9]},
 {theme:'jungle',tag:'храм',accent:0xa8e9ca,sequence:[0,1,2,3,4,5,7,8,9]},
 {theme:'wind',tag:'скалы',accent:0xe9f9a0,sequence:[0,1,2,3,4,5,6,7,8,9]}
];
function variant(family,themeIndex,layoutIndex){
 const template=layouts[layoutIndex],mirror=(themeIndex+layoutIndex)%2?-1:1;
 const shear=[.04,-.065,.095,-.025,.075][themeIndex];
 const x=template.x.map((p,i)=>p*mirror*(1+themeIndex*.042)+(i-2)*shear);
 const z=[0,5.0+(layoutIndex%3)*.65,10.15+(themeIndex%2)*.7,15.2+(layoutIndex%2)*1.1,21.1+(themeIndex%3)*.85,27.0+(layoutIndex%4)*1.22];
 const width=template.w.map((w,i)=>w+(themeIndex-2)*.10+((i+layoutIndex)%3-1)*.21);
 const drift=[0,.18,.33,.13,.48][themeIndex];
 const surface=(k,xx,zz)=>{
  const t=(zz-z[k])/(z[k+1]-z[k]);
  const hill=drift*Math.sin(k*.67+t*.67);
  const cx=x[k]+(x[k+1]-x[k])*t;
  return template.kit==='bowl'&&k===4?hill+.028*((xx-cx)**2+(zz-(z[5]-1.32))**2)*smooth(t):hill;
 };
 const parts=[],rails=[],posts=[],sand=[];
 const stone=family.theme==='jungle'||family.theme==='wind',railWidth=stone?.30:.23;
 const railOn=(a,b)=>rails.push(rail(a[0],a[1],b[0],b[1],railWidth,stone?.30:.245,stone));
 const left=i=>[x[i]-width[i]*.5,z[i]],right=i=>[x[i]+width[i]*.5,z[i]];
 railOn(left(0),right(0));railOn(left(5),right(5));
 for(let k=0;k<5;k++){
  const w=(xx,zz)=>surface(k,xx,zz);
  const material=family.theme==='snow'&&k===2?'ice':template.kit==='boost'&&k===2?'boost':
   template.kit==='bridge'&&k===2?'wood':stone&&k===1?'stone':'turf';
  parts.push(patch([left(k),right(k),right(k+1),left(k+1)],w,material));
  if(!((template.kit==='fork'||template.kit==='bridge'||template.kit==='ramp')&&(k===1||k===2||k===3))){
   railOn(left(k),left(k+1));railOn(right(k),right(k+1));continue;
  }
  const direction=mirror;
  if(direction>0)railOn(left(k),left(k+1));
  else railOn(right(k),right(k+1));
 }
 if(['bridge','fork','ramp'].includes(template.kit)){
  const side=mirror,anchor=i=>x[i]+side*(width[i]*.50-.35);
  const far=(i,s)=>anchor(i)+side*s;
  const length=template.kit==='ramp'?1.60:2.40;
  const branch=[
   [[anchor(1),z[1]+.5],[far(2,length+1.1),z[2]],[far(2,length+2.55),z[2]],[far(1,.82),z[1]+.6]],
   [[far(2,length+1.1),z[2]],[far(3,length+1.2),z[3]],[far(3,length+2.7),z[3]],[far(2,length+2.55),z[2]]],
   [[far(3,length+1.2),z[3]],[anchor(4),z[4]-.14],[far(4,.98),z[4]-.30],[far(3,length+2.7),z[3]]]
  ];
  for(let k=0;k<branch.length;k++){
   const h=(xx,zz)=>surface(k+1,xx,zz);
   parts.push(patch(branch[k],h,template.kit==='bridge'?'wood':stone?'stone':'turf'));
  }
 }
 if(template.kit==='posts'||template.kit==='gate'){
  const center=(x[1]+x[2])*.5,mid=(z[1]+z[2])*.5;
  posts.push({x:center-1.10,z:mid-.60,r:.32,stone},{x:center+1.16,z:mid+.54,r:.33,stone});
 }
 if(template.kit==='sand'||family.theme==='canyon'){
  const middle=(x[2]+x[3])*.5;
  sand.push({x:middle+mirror*1.35,z:(z[2]+z[3])*.5,rx:.62,rz:1.04});
 }
 const pistons=template.kit==='piston'?[{z:z[2]+.55,center:x[2]-.20,w:.78,h:.28,amplitude:1.05,rate:1.1+themeIndex*.11,phase:themeIndex*.7}]:undefined;
 const spinner=template.kit==='spinner'?{x:x[3]+mirror*.85,z:z[3]+1.0,length:.77,rate:.73+themeIndex*.07}:undefined;
 const name=template.label+' · '+family.tag;
 return {name,key:family.theme+'-'+layoutIndex,title:template.label,route:template.hint,theme:family.theme,
  par:layoutIndex===0?2:layoutIndex<6?3:layoutIndex<9?4:5,difficulty:layoutIndex<3?1:layoutIndex<7?2:3,time:45,
  accent:family.accent,water:family.theme==='forest'||family.theme==='jungle',
  start:[x[0],1.45],heading:0,hole:[x[5]*.88,z[5]-1.28],parts,rails,posts,sand,pistons,spinner,
  marks:x.slice(1).map((p,i)=>[p,z[i+1]-(i===4?1.52:0)])};
}
export function growLibrary(){
 return families.flatMap((f,i)=>f.sequence.map(k=>variant(f,i,k)));
}
