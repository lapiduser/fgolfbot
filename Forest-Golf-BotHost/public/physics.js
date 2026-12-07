import {courses,playoff,ground,partAt,bunkerBlend,spawn,rail} from './courses.js';
export {courses,playoff,ground,spawn};
export const radius=.125,step=1/240,limit=10;
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const rise=(c,x,z)=>ground(c,x,z)??-.18;
const fairway=[1.35,.42,.42,1],sand=[6.5,2.4,0,.65],wood=[.82,.31,.36,1],stone=[.95,.36,.48,1],ice=[.26,.19,.53,1];
const surface=(c,x,z)=>{
 if(bunkerBlend(c,x,z)>.26)return sand;
 const kind=partAt(c,x,z)?.kind;
 return kind==='wood'?wood:kind==='stone'?stone:kind==='ice'?ice:fairway;
};
export const surfaceModifier=(c,x,z)=>surface(c,x,z)[3];
export const surfaceName=(c,x,z)=>surface(c,x,z)===sand?'sand':surface(c,x,z)===wood?'wood':surface(c,x,z)===stone?'stone':'grass';
export const shotSpeed=()=>16.5;
export function pistonAt(s,t){
 const wave=t*s.rate+s.phase;
 return {cx:s.center+Math.sin(wave)*s.amplitude,cz:s.z,vx:Math.cos(wave)*s.amplitude*s.rate,vz:0};
}
export function armAt(s,t,i){
 const angle=t*s.rate+i*Math.PI/2,cos=Math.cos(angle),sin=Math.sin(angle);
 return {cx:s.x+cos*s.length*.57,cz:s.z+sin*s.length*.57,angle,cos,sin,
  vx:-sin*s.length*.57*s.rate,vz:cos*s.length*.57*s.rate};
}
export function obstacleNear(c,b,t){
 for(const p of c.pistons??[]){
  const pose=pistonAt(p,t);
  if(Math.abs(b.x-pose.cx)<p.w*.5+radius+.035&&Math.abs(b.z-pose.cz)<p.h*.5+radius+.035)return true;
 }
 const wheel=c.spinner;
 return !!wheel&&Math.hypot(b.x-wheel.x,b.z-wheel.z)<wheel.length*1.10+radius;
}
for(const c of [...courses,playoff]){
 c.staticRails=c.rails.map(r=>({...r,base:(x,z)=>Math.max(ground(c,x,z)??-90,ground(c,x+.17,z)??-90,
  ground(c,x-.17,z)??-90,ground(c,x,z+.17)??-90,ground(c,x,z-.17)??-90)}));
 for(const p of c.ramps){
  const walls=[rail(p.x0,p.z0,p.x0,p.z1,.008),rail(p.x1,p.z0,p.x1,p.z1,.008),
   rail(p.x0,p.z1,p.x1,p.z1,.008)];
  c.staticRails.push(...walls.map(r=>({...r,base:()=>p.y(p.x0,p.z0)-.66,
   top:(x,z)=>p.y(x,clamp(z,p.z0,p.z1)),rampSide:true})));
 }
 c.holeY=ground(c,...c.hole);
}
function profile(c,r,x,z){
 if(r.top)return r.top(x,z);
 return (r.base?r.base(x,z):ground(c,x,z)??-90)+r.height;
}
const rotated=(x,z,r)=>[x*r.cos+z*r.sin,-x*r.sin+z*r.cos];

function hitRail(c,b,dx,dz,r,best,preview){
 if(Math.hypot(b.x-r.cx,b.z-r.cz)>r.len*.5+r.width+radius+Math.hypot(dx,dz))return;
 const [x,z]=rotated(b.x-r.cx,b.z-r.cz,r);
 const [lx,lz]=rotated(dx,dz,r);
 const hw=r.len*.5,hh=r.width*.5;
 const nearX=clamp(x,-hw,hw),nearZ=clamp(z,-hh,hh);
 const ox=x-nearX,oz=z-nearZ,d=Math.hypot(ox,oz);
 if(d<radius-.00001){
  if(d>.00001){accept(0,ox/d,oz/d,radius-d);return;}
  const a=[x+hw,hw-x,z+hh,hh-z],gap=Math.min(...a),edge=a.indexOf(gap);
  accept(0,[-1,1,0,0][edge],[0,0,-1,1][edge],gap+radius);return;
 }
 if(lx!==0){
  const nx=-Math.sign(lx),t=((nx<0?-hw-radius:hw+radius)-x)/lx,along=z+lz*t;
  if(along>=-hh&&along<=hh)accept(t,nx,0);
 }
 if(lz!==0){
  const nz=-Math.sign(lz),t=((nz<0?-hh-radius:hh+radius)-z)/lz,along=x+lx*t;
  if(along>=-hw&&along<=hw)accept(t,0,nz);
 }
 const lengthSq=lx*lx+lz*lz;
 if(lengthSq===0)return;
 for(let i=0;i<4;i++){
  const sx=i%2===0?-1:1,sz=i<2?-1:1,fx=x-sx*hw,fz=z-sz*hh;
  const projection=fx*lx+fz*lz,det=projection*projection-lengthSq*(fx*fx+fz*fz-radius*radius);
  if(det<0)continue;
  const t=(-projection-Math.sqrt(det))/lengthSq,nx=(fx+lx*t)/radius,nz=(fz+lz*t)/radius;
  if(nx*sx>=0&&nz*sz>=0)accept(t,nx,nz);
 }
 function accept(t,nx,nz,push=0){
  if(t<0||t>=best.t||t>1||(!push&&nx*lx+nz*lz>=0))return;
  const wx=b.x+dx*t,wz=b.z+dz*t,top=profile(c,r,wx,wz);
  const floor=r.base?r.base(wx,wz):top-r.height;
  const approachTop=r.rampSide?.027:.01;
  if(b.y-radius>=top-approachTop||(preview?b.y:b.y+radius)<floor-.015)return;
  best.t=t;best.nx=nx*r.cos-nz*r.sin;best.nz=nx*r.sin+nz*r.cos;
  best.vx=r.vx??0;best.vz=r.vz??0;best.push=push;best.stone=r.stone;
 }
}

function hitPost(c,b,dx,dz,r,best){
 const x=b.x-r.x,z=b.z-r.z,d=Math.hypot(x,z),reach=r.r+radius;
 if(d>reach+Math.hypot(dx,dz)||b.y-radius>(ground(c,r.x,r.z)??0)+.73)return;
 const dot=x*dx+z*dz,aa=dx*dx+dz*dz,det=dot*dot-aa*(d*d-reach*reach);
 if(d>=reach&&(aa===0||det<0))return;
 const t=d<reach?0:(-dot-Math.sqrt(det))/aa;
 if(t<0||t>1||t>=best.t)return;
 const nx=x+dx*t,nz=z+dz*t,n=Math.hypot(nx,nz)||1;
 Object.assign(best,{t,nx:nx/n|| (n===1?1:0),nz:nz/n,vx:0,vz:0,push:Math.max(0,reach-d),stone:r.stone});
}

function advance(c,b,delta,time,preview=false){
 const hit={};let collisions=0;
 for(;collisions<3&&delta>1e-6;collisions++){
  const dx=b.vx*delta,dz=b.vz*delta;
  hit.t=1.00001;
  for(const wall of c.staticRails)hitRail(c,b,dx,dz,wall,hit,preview);
  for(const post of c.posts)hitPost(c,b,dx,dz,post,hit);
  for(const p of c.pistons??[]){
   const state=pistonAt(p,time);
   hitRail(c,b,dx-state.vx*delta,dz,{...state,len:p.w,width:p.h,height:.39,cos:1,sin:0},hit,preview);
  }
  if(c.spinner)for(let i=0;i<4;i++){
   const arm=armAt(c.spinner,time,i);
   hitRail(c,b,dx-arm.vx*delta,dz-arm.vz*delta,{...arm,len:c.spinner.length,width:.19,height:.31},hit,preview);
  }
  if(hit.t>1){b.x+=dx;b.z+=dz;break;}
  const {t,nx,nz,push}=hit;
  b.x+=dx*t+nx*(push+.00028);b.z+=dz*t+nz*(push+.00028);
  const vn=b.vx*nx+b.vz*nz,obstacle=hit.vx*nx+hit.vz*nz;
  if(vn<-.002||obstacle>.02){
   const restitution=preview?1:hit.stone?.86:.80,tangent=preview?1:.97;
   const rebound=-vn*restitution+obstacle*1.45;
   b.vx=(b.vx-vn*nx)*tangent+rebound*nx;b.vz=(b.vz-vn*nz)*tangent+rebound*nz;
   if(b.track&&!preview){
    b.impact=Math.max(b.impact,Math.abs(vn)+Math.abs(obstacle));
    b.impactKind=Math.abs(obstacle)>.02?'piston':hit.stone?'stone':'wood';
    b.nx=nx;b.nz=nz;b.bounces=(b.bounces??0)+1;
   }
   if(preview)b.nodes?.push([b.x,b.z]);
  }
  delta*=1-t;
 }
 return collisions;
}
function slope(c,x,z,y,horizontal){
 const a=ground(c,x-(horizontal?.034:0),z-(horizontal?0:.034));
 const b=ground(c,x+(horizontal?.034:0),z+(horizontal?0:.034));
 return a!==null&&b!==null&&Math.abs(a-y)<.11&&Math.abs(b-y)<.11?clamp((b-a)/.068,-.62,.62):0;
}
function motion(c,b,t,dt,accuracy){
 const bx=b.x,bz=b.z,part=partAt(c,bx,bz),base=part?part.y(bx,bz)-.07*bunkerBlend(c,bx,bz):null;
 const grounded=base!==null&&b.y<=base+radius+.008&&b.y>=base+radius-.055&&b.vy<=.13;
 const hx=c.hole[0]-bx,hz=c.hole[1]-bz,d2=hx*hx+hz*hz;
 let v=Math.hypot(b.vx,b.vz);
 const sinkSpeed=3.6+(accuracy-4)*.26;
 if(grounded&&d2<.415**2&&v<=sinkSpeed){
  const len=Math.max(.001,Math.sqrt(d2));b.vx+=hx/len*18*dt;b.vz+=hz/len*18*dt;
  if(d2<.175**2){b.x=c.hole[0];b.z=c.hole[1];b.sink=true;return 'roll';}
 }
 if(d2>=.30**2)b.rim=false;
 if(grounded&&!b.rim&&v>sinkSpeed&&d2>.14**2&&d2<.29**2&&(hx*b.vx+hz*b.vz)>0){
  const cross=b.vx*hz-b.vz*hx;
  if(Math.abs(cross)/Math.max(v,.01)>.135){
   const angle=-Math.sign(cross)*(.31+clamp((v-sinkSpeed)*.06,0,.24)),vx=b.vx;
   b.vx=.92*(vx*Math.cos(angle)-b.vz*Math.sin(angle));
   b.vz=.92*(vx*Math.sin(angle)+b.vz*Math.cos(angle));b.rim=true;b.rimHit=true;
  }
 }
 const sx=grounded?slope(c,bx,bz,base,true):0,sz=grounded?slope(c,bx,bz,base,false):0;
 if(grounded){
  if(part.kind==='boost'&&!b.boosted&&b.vz>1.3){b.vz=Math.min(16.5,b.vz+3.8);b.boosted=true;}
  if(part.kind!=='boost')b.boosted=false;
  const scale=22*dt/(1+sx*sx+sz*sz);
  b.vx-=scale*sx;b.vz-=scale*sz;
 }
 advance(c,b,dt,t);
 if(Math.abs(b.x)>13||b.z< -4||b.z>c.maxZ+7||b.y< -1.65)return 'void';
 const nextGround=ground(c,b.x,b.z),[friction,damping,restitution]=surface(c,b.x,b.z);
 let onGround=false;
 if(grounded&&part.kind==='ramp'&&b.z>part.z1&&b.vz>0&&
   (nextGround===null||nextGround<base-.008)){
  b.vy=b.vz*part.tangent;b.y+=b.vy*dt;
 }else if(grounded&&nextGround!==null&&Math.abs(nextGround-base)<=.037){
  b.y=nextGround+radius;b.vy=0;onGround=true;
 }else{
  const prevY=b.y;b.vy-=22*dt;b.vx*=1-.05*dt;b.vz*=1-.05*dt;b.y+=b.vy*dt;
  if(nextGround!==null&&b.y<=nextGround+radius&&prevY>=nextGround+radius-.036){
   b.y=nextGround+radius;
   b.landing=Math.max(b.landing,Math.abs(b.vy)>1.2?Math.abs(b.vy):0);
   b.vy=b.vy<-.9?-b.vy*restitution:0;onGround=Math.abs(b.vy)<.12;
  }
 }
 const inWater=c.water&&(!c.pool||(b.x>=c.pool.x&&b.x<=c.pool.x+c.pool.w&&b.z>=c.pool.z&&b.z<=c.pool.z+c.pool.h));
 if(inWater&&nextGround===null&&b.y<=-.18+radius)return 'water';
 if(!onGround){b.sleep=0;return 'roll';}
 v=Math.hypot(b.vx,b.vz);
 const speed=Math.max(0,v*Math.exp(-damping*dt)-friction*dt);
 if(speed<.075){
  b.vx=b.vz=b.vy=0;b.sleep=(b.sleep??0)+dt;
  return b.sleep>=.15?'stop':'roll';
 }
 b.sleep=0;const decay=speed/v;b.vx*=decay;b.vz*=decay;return 'roll';
}
export function roll(c,b,t=0,accuracy=4){
 b.impact=0;b.landing=0;b.rimHit=false;
 if(b.sink){b.y-=step*1.35;b.vx=b.vz=b.vy=0;return b.y<c.holeY-.18?'holed':'roll';}
 // The rail test is swept; split faster moves near elevation changes before support/landing is sampled.
 const nearRamp=c.ramps.some(p=>b.x>=p.x0-.22&&b.x<=p.x1+.22&&b.z>=p.z0-.22&&b.z<=p.z1+.22);
 const sub=Math.max(nearRamp?2:1,Math.ceil(Math.hypot(b.vx,b.vy,b.vz)*step/(radius*.25)));
 for(let i=0;i<sub;i++){
  const status=motion(c,b,t+i*step/sub,step/sub,accuracy);
  if(status!=='roll'||b.sink)return status;
 }
 return 'roll';
}

export function guide(c,x,z,dx,dz,time,maxLength){
 const p={x,z,y:rise(c,x,z)+radius,vx:dx,vz:dz,nodes:[]};
 const points=[];let bounces=0;
 for(let i=1;i<=Math.floor(maxLength/.03);i++){
  bounces+=advance(c,p,.03,time,true);
  const y=ground(c,p.x,p.z);
  if(bounces>2||y===null)break;
  p.y=y+radius;
  if(i%7===0)points.push([p.x,p.z]);
 }
 return {points,nodes:p.nodes.slice(0,2)};
}

const nx=40,nz=72;
const at=(x,z)=>clamp(Math.floor((x+10)*2),0,nx-1)+nx*clamp(Math.floor(z*2),0,nz-1);
const center=i=>[(i%nx+.5)*.5-10,(Math.floor(i/nx)+.5)*.5];
function blocked(c,x,z){
 return c.rails.some(r=>{
  if(Math.hypot(x-r.cx,z-r.cz)>r.len*.5+.50)return false;
  const [xx,zz]=rotated(x-r.cx,z-r.cz,r);
  return Math.abs(xx)<r.len*.5&&Math.abs(zz)<r.width*.5+.13;
 })||c.posts.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.14);
}
for(const c of [...courses,playoff]){
 const d=c.dist=new Int16Array(nx*nz).fill(-1);
 const origin=at(...c.hole),queue=[origin];d[origin]=0;
 const from=c.leap?at(...c.leap.from):-1,to=c.leap?at(...c.leap.to):-1;
 for(let j=0;j<queue.length;j++){
  const i=queue[j], x=i%nx,y=Math.floor(i/nx);
  const neighbours=[x>0?i-1:-1,x<nx-1?i+1:-1,y>0?i-nx:-1,y<nz-1?i+nx:-1];
  if(i===to)neighbours.push(from);
  for(const n of neighbours){
   if(n<0||d[n]>=0)continue;
   const [px,pz]=center(n),[prevX,prevZ]=center(i),g=ground(c,px,pz);
   if(g===null||blocked(c,px,pz)||(i!==to||n!==from)&&Math.abs(g-(ground(c,prevX,prevZ)??0))>.35)continue;
   d[n]=d[i]+1;queue.push(n);
  }
 }
}
export function shotFor(course,b,bot,time){
 const direct=Math.atan2(course.hole[1]-b.z,course.hole[0]-b.x);
 const waypoint=course.marks.map(([x,z])=>({angle:Math.atan2(z-b.z,x-b.x),dist:Math.hypot(x-b.x,z-b.z),grid:course.dist[at(x,z)]}))
  .filter(w=>w.dist>.24&&w.grid>=0&&w.dist<13);
 const aimed=[direct,direct+.035,direct-.035,...waypoint.flatMap(w=>[w.angle,w.angle+.065,w.angle-.065])];
 for(let a=0;a<12;a++)aimed.push((a+bot*.39+b.strokes*.31)*2*Math.PI/12);
 let best=Infinity, answer=[Math.cos(direct)*2,Math.sin(direct)*2];
 const p={}, maximum=shotSpeed()*surfaceModifier(course,b.x,b.z);
 for(let a=0;a<aimed.length;a++){
  const angle=aimed[a],x=Math.cos(angle),z=Math.sin(angle);
  for(const power of [.13,.24,.37,.49,.63,.77,.89,1]){
   const speed=maximum*power,vx=x*speed,vz=z*speed;
   Object.assign(p,{x:b.x,z:b.z,y:b.y,vx,vz,vy:0,sink:false,rim:false,sleep:0,boosted:false});
   let status='roll';
   for(let j=0;j<920&&status==='roll';j++) status=roll(course,p,time+j*step,4);
   if(status==='holed')return [vx,vz];
   if(status!=='stop')continue;
   const i=at(p.x,p.z),[cx,cz]=center(i);
   const remaining=course.dist[i]<0?100+Math.hypot(p.x-course.hole[0],p.z-course.hole[1]):
    course.dist[i]*.5+Math.hypot(p.x-cx,p.z-cz)*.42;
   const score=remaining+speed*.006+Math.sin(a*1.35+bot*1.7)*.09;
   if(score<best){best=score;answer=[vx,vz];}
  }
 }
 return answer;
}
