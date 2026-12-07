import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {courses,ground,spawn,radius,roll,step} from '../public/physics.js';
import {skinInfo,trailInfo,sinkInfo} from '../public/cosmetics.js';
import {makeProfiles} from '../server/profiles.js';

assert.equal(courses.length,50);
assert.equal(new Set(courses.map(c=>c.key)).size,50);
assert.equal(new Set(courses.map(c=>c.name)).size,50);
assert.equal(new Set(courses.map(c=>c.theme)).size,5);
for(const c of courses){
 assert.equal(c.time,45);
 assert(Number.isFinite(c.holeY)&&c.par>=2&&c.par<=5,c.key);
 for(let i=0;i<16;i++){
  const p=spawn(c,i);
  assert.notEqual(ground(c,p.x,p.z),null,c.key+' spawn '+i);
  const index=Math.floor((p.x+10)*2)+40*Math.floor(p.z*2);
  assert(c.dist[index]>=0,c.key+' disconnected spawn '+i);
 }
}
assert.deepEqual([skinInfo.length,trailInfo.length,sinkInfo.length],[25,10,10]);
assert.equal(step,1/240);
const c=courses[0],r=c.ramps[0],rear={x:-.5,z:r.z1+.16,y:radius+.74,vx:0,vz:-16.5,vy:0,track:true};
roll(c,rear,0);roll(c,rear,step);assert(rear.vz>10);
for(const i of [0,1]){
 const b={x:i?r.x1+.16:r.x0-.16,z:r.z0+2.7,y:.32,vx:i?-16.5:16.5,vz:0,vy:0,track:true};
 for(let j=0;j<3;j++)roll(c,b,j*step);
 assert.equal(Math.sign(b.vx),i?1:-1);
}
const temp=await mkdtemp(join(tmpdir(),'forest-test-'));
try{
 const path=join(temp,'db.json'),db=await makeProfiles(path);
 const one=await db.register(null,'Рысь'),two=await db.register(null,'Сойка');
 assert.notEqual(one.profile.id,two.profile.id);
 await db.rename(db.get(one.token),'Клён');await db.win(db.get(one.token));
 const reboot=await makeProfiles(path);
 assert.equal(reboot.get(one.token).name,'Клён');
 assert.equal(reboot.leaders()[0].wins,1);
}finally{await rm(temp,{recursive:true,force:true});}
console.log('50 unique configs and 800 connected starts; ramp sides and back; 45 cosmetics; profile reload and win persistence.');
