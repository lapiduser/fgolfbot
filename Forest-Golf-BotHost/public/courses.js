import {growLibrary} from './course-library.js';

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const smooth=(u)=>{const t=clamp(u,0,1);return t*t*(3-2*t);};
export const rect=(x,z,w,h)=>[[x,z],[x+w,z],[x+w,z+h],[x,z+h]];
export const patch=(poly,height=0,kind='turf',parts={})=>{
 const [xx,zz]=[poly.map(p=>p[0]),poly.map(p=>p[1])];
 return {poly,y:typeof height==='function'?height:()=>height,kind,x0:Math.min(...xx),x1:Math.max(...xx),
  z0:Math.min(...zz),z1:Math.max(...zz),...parts};
};
const strip=(x,z,w,h,y,kind,parts)=>patch(rect(x,z,w,h),y,kind,parts);
export const ramp=(x,z,w,length,base,angle)=>{
 const tangent=Math.tan(angle*Math.PI/180),blend=.4;
 return strip(x,z,w,length,(_x,z2)=>{
  const progress=clamp(z2-z,0,length);
  return base+tangent*(progress<blend?progress*progress/(2*blend):progress-blend/2);
 },'ramp',{tangent});
};
export const rail=(x1,z1,x2,z2,width=.25,height=.25,stone=false)=>{
 const len=Math.hypot(x2-x1,z2-z1),cx=(x1+x2)/2,cz=(z1+z2)/2,angle=Math.atan2(z2-z1,x2-x1);
 return {cx,cz,len,angle,cos:Math.cos(angle),sin:Math.sin(angle),width,height,stone,x1,z1,x2,z2};
};
const rails=(points,width=.25,height=.27,stone=false)=>points.slice(1).map((p,i)=>rail(...points[i],...p,width,height,stone));
const oct=(x,z,w,h,c)=>[[x+c,z],[x+w-c,z],[x+w,z+c],[x+w,z+h-c],[x+w-c,z+h],[x+c,z+h],[x,z+h-c],[x,z+c]];
const bunker=(x,z,rx,rz)=>({x,z,rx,rz});
const elevation=(z,a,b,from,to)=>from+(to-from)*smooth((z-a)/(b-a));
const forestRamp=ramp(-1.75,9.3,2.52,4.05,0,22);
const canyonRamp=ramp(1.0,19.5,2.75,3.54,1.8,25);
const templeBowl=(x,z)=>.045+smooth((z-21.65)/1.78)*(.030+Math.max(0,Math.hypot((x-.3)*.86,z-25.75)-.45)**2*.031);
export const courses=[
 {name:'Изумрудный серпантин',route:'Рискни на трамплине или выбери мост.',key:'emerald',theme:'forest',par:3,time:45,
  accent:0xffe086,start:[-5,1.85],heading:0,hole:[.65,23.0],water:true,
  parts:[
   patch([[-7,0],[-3,0],[-3,5.75],[-2.15,6.40],[6.75,6.40],[7.25,8.0],[6.20,10.05],[-5.95,10.05],[-7,8.85]]),
   forestRamp,
   patch([[4.30,9.8],[6.78,9.8],[7.15,12.0],[4.92,12.0]],(x,z)=>elevation(z,10,19,0,1.2),'wood'),
   patch([[4.92,12],[7.15,12],[6.65,15.2],[4.42,15.2]],(x,z)=>elevation(z,10,19,0,1.2),'wood'),
   patch([[4.42,15.2],[6.65,15.2],[6.12,18.55],[4.06,18.9]],(x,z)=>elevation(z,10,19,0,1.2),'wood'),
   patch([[4.06,18.9],[6.12,18.55],[6.82,20.56],[4.58,21.0]],(x,z)=>elevation(z,10,19,0,1.2),'wood'),
   patch(oct(-3.8,17.16,10.7,9.3,1.07),1.2)
  ],
  rails:[
   ...rails([[-3,5.64],[-3,0],[-7,0],[-7,8.85],[-5.95,10.05],[-1.75,10.05]]),
   ...rails([[-3,5.65],[-2.15,6.4],[6.75,6.4],[7.25,8.0],[6.80,9.15]]),
   ...rails([[-3.79,18.75],[-3.79,25.39],[-2.72,26.46],[5.83,26.46],[6.90,25.39],[6.90,21.35]])
  ],
  posts:[{x:-5.85,z:4.05,r:.35},{x:-4.24,z:4.83,r:.35}],
  sand:[bunker(.92,19.36,1.20,.60)],marks:[[-5.0,7.7],[-.51,8.1],[-.51,11.5],[5.45,8.65],[5.70,13.3],[5.02,17.1],[4.96,21.5]],
  leap:{from:[-.5,12.8],to:[-.5,17.72]},title:'Два маршрута',difficulty:1
 },
 {name:'Каньон ветров',route:'Пройди поршни, вертушку и прыгни на остров.',key:'canyon',theme:'canyon',par:4,time:55,
  accent:0xffbc70,start:[4.35,1.55],heading:0,hole:[2.45,30.23],water:false,
  parts:[
   patch(oct(.65,0,7.0,10.85,.54),(x,z)=>elevation(z,0,9,.53,0)),
   patch([[-7.85,9.1],[-6.9,8.8],[1.2,8.8],[1.75,10.41],[.75,13.55],[-7.85,13.55]],
     (x,z)=>1.8*smooth((1.1-x)/7.0)),
   patch([[-7.85,13.55],[-2.76,13.55],[-2.10,16.0],[-2.8,17.45],[-7.85,17.45]],
     (x,z)=>elevation(z,13.55,16.95,1.8*smooth((1.1-x)/7.0),1.8)),
   patch([[-7.85,17.45],[-2.8,17.45],[-1.6,16.1],[3.95,16.1],[4.4,18.6],[3.92,20.0],[-7.85,20.0]],1.8),
   canyonRamp,
   patch(oct(-.75,27.54,6.75,5.95,.90),(x,z)=>1.95+.13*Math.exp(-((x-2.45)**2+(z-29.1)**2)/.55))
  ],
  rails:[
   ...rails([[.65,8.95],[.65,.55],[1.20,0],[7.12,0],[7.65,.55],[7.65,10.30],[7.1,10.85],[1.52,10.85]]),
   ...rails([[.7,8.83],[-6.95,8.83],[-7.86,9.15],[-7.86,19.98],[-5.9,19.98],[.98,19.98]]),
   ...rails([[.75,13.55],[-2.75,13.55],[-2.17,16.03],[3.95,16.10],[4.42,18.58],[3.92,19.98]]),
   ...rails([[-.75,29.3],[.17,32.58],[.72,33.48],[5.12,33.48],[6.0,32.58],[6.0,29.35]],.40,.43,true),
   ...rails([[.16,28.44],[1.03,29.9]],.28,.39,true),...rails([[5.0,28.4],[4.01,30]],.28,.39,true)
  ],
  posts:[],sand:[bunker(2.0,4.0,.62,1.48),bunker(6.6,6.3,.57,1.45)],
  pistons:[{z:3.85,center:4.10,w:1.10,h:.32,amplitude:1.74,rate:1.35,phase:0},
   {z:7.08,center:4.35,w:1.12,h:.32,amplitude:1.77,rate:1.35,phase:Math.PI}],
  spinner:{x:-.32,z:18.08,length:1.18,rate:.80},marks:[[4.54,9.85],[-.40,11.33],[-5.95,11.5],[-5.95,17.87],
   [2.41,18.68],[2.37,21.64],[2.38,28.4]],
  leap:{from:[2.37,22.72],to:[2.38,28.0]},title:'Прыжки и тайминг',difficulty:2
 },
 {name:'Затерянный храм',route:'Пройди арки и выбери сторону бассейна.',key:'temple',theme:'jungle',par:4,time:50,
  accent:0x9fe5ce,start:[0,1.72],heading:0,hole:[.30,25.75],water:true,
  parts:[
   patch(oct(-5.3,0,10.6,9.65,1.0)),
   patch([[-3.5,8.7],[3.5,8.7],[2.05,10.0],[2.05,14.1],[-2.05,14.1],[-2.05,10.0]],
     (x,z)=>elevation(z,9.4,14.1,0,-.16),'stone'),
   patch([[-2.05,14.1],[2.05,14.1],[5.73,15.3],[5.73,16.25],[-5.42,16.25],[-5.42,15.3]],
     (x,z)=>elevation(z,14.1,16.25,-.16,.045),'stone'),
   strip(-5.42,16.22,1.65,6.12,.045,'stone'),strip(2.35,16.22,3.38,6.12,.045,'stone'),
   patch(oct(-5.42,21.65,11.15,8.65,1.05),templeBowl)
  ],
  rails:[
   ...rails([[-5.28,8.69],[-5.28,1],[-4.3,0],[4.3,0],[5.28,1],[5.28,8.65],[4.25,9.65],[2.8,9.65]],.30,.38,true),
   ...rails([[-5.28,8.69],[-4.3,9.65],[-2.8,9.65]],.30,.38,true),
   ...rails([[-2.05,10],[-2.05,14.1],[-5.42,15.3],[-5.42,27.98],[-4.32,30.3],[4.68,30.3],[5.73,29.25],[5.73,15.3],[2.05,14.1],[2.05,10]],.25,.25,true),
   ...rails([[0,4.74],[-1.18,5.9],[-1.18,6.8],[1.18,6.8],[1.18,5.9],[0,4.74]],.37,.66,true),
   ...rails([[4.51,16.56],[5.62,17.39]],.31,.41,true),
   ...rails([[2.38,18.28],[2.93,19.01]],.29,.40,true),
   ...rails([[4.85,20.73],[5.73,21.4]],.30,.40,true)
  ],
  pool:{x:-3.77,z:16.24,w:6.12,h:5.41},
  posts:[{x:-3.95,z:3.74,r:.33,stone:true},{x:3.90,z:3.65,r:.33,stone:true}],
  sand:[],arches:[10.4,11.45,12.5,13.60],
  marks:[[-3.09,6.2],[3.0,6.9],[0,9.4],[0,13.7],[-4.64,15.6],[3.99,15.65],[-4.62,19.2],[3.97,19.1],
   [-4.62,22],[3.70,22.55],[.30,24.35]],
  title:'Рикошеты и развилки',difficulty:3
 }
];
export const playoff={name:'Решающая поляна',route:'Один удар. Побеждает мяч ближе к флажку.',
 key:'playoff',theme:'forest',accent:0xffd77b,start:[0,1.75],heading:0,hole:[0,14.5],time:15,
 parts:[patch(oct(-7,0,14,21,.65))],sand:[bunker(4.5,13,1.1,2.6)],posts:[],marks:[],
 rails:rails([[-7,20.35],[-7,.65],[-6.35,0],[6.35,0],[7,.65],[7,20.35],[6.35,21],[-6.35,21],[-7,20.35]])};

export function inside(p,x,z){
 if(x<p.x0-1e-5||x>p.x1+1e-5||z<p.z0-1e-5||z>p.z1+1e-5)return false;
 const a=p.poly;
 let inPoly=false;
 for(let i=0,j=a.length-1;i<a.length;j=i++){
  const [ax,az]=a[i],[bx,bz]=a[j],cross=(bx-ax)*(z-az)-(bz-az)*(x-ax);
  if(Math.abs(cross)<1e-6&&x>=Math.min(ax,bx)-1e-6&&x<=Math.max(ax,bx)+1e-6
   &&z>=Math.min(az,bz)-1e-6&&z<=Math.max(az,bz)+1e-6)return true;
  if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inPoly=!inPoly;
 }
 return inPoly;
}
export function bunkerBlend(c,x,z){
 let blend=0;
 for(const s of c.sand){
  const u=Math.hypot((x-s.x)/s.rx,(z-s.z)/s.rz);
  if(u<1)blend=Math.max(blend,smooth((1-u)*Math.min(s.rx,s.rz)/.25));
 }
 return blend;
}
export function partAt(c,x,z){
 let best=null,level=-Infinity;
 for(const p of c.parts)if(inside(p,x,z)){
  const y=p.y(x,z);
  if(y>level){level=y;best=p;}
 }
 return best;
}
export function ground(c,x,z){
 const p=partAt(c,x,z);
 return p?p.y(x,z)-.07*bunkerBlend(c,x,z):null;
}
export function spawn(c,index){
 const [x,z]=c.start;
 if(index===0)return {x,z};
 const column=(index-1)%5-2,row=Math.floor((index-1)/5);
 return {x:x+column*.40,z:z-.39-row*.21};
}
courses.push(...growLibrary());
for(const c of [...courses,playoff]){
 if(c!==playoff)c.time=45;
 c.wallHeight=Math.max(.48,...c.rails.map(r=>r.height));
 c.maxZ=Math.max(...c.parts.map(p=>p.z1));
 c.ramps=c.parts.filter(p=>p.kind==='ramp');
}
