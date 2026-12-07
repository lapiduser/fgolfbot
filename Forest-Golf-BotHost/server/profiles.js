import {createHash,randomBytes,randomInt} from 'node:crypto';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';

const digest=token=>createHash('sha256').update(token).digest('hex');
export const nickname=value=>typeof value==='string'?value.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu,'').trim().slice(0,20):'';

export async function makeProfiles(path){
 const profiles=new Map(),tokens=new Map();
 let storage=true,queue=Promise.resolve();
 try{
  const file=JSON.parse(await readFile(path,'utf8'));
  for(const p of file.players??[]){profiles.set(p.id,p);tokens.set(p.hash,p);}
 }catch(error){
  if(error.code!=='ENOENT'){
   storage=false;
   console.error('Existing profile storage is unavailable; using memory.',error.message);
  }
 }
 const save=()=>{
  if(!storage)return Promise.resolve();
  const data=JSON.stringify({players:Array.from(profiles.values())});
  queue=queue.then(async()=>{
   await mkdir(dirname(path),{recursive:true});
   const temp=path+'.pending';
   await writeFile(temp,data,{mode:0o600});
   await rename(temp,path);
  }).catch(error=>{storage=false;console.error('Profile writes are unavailable; using memory.',error.message);});
  return queue;
 };
 const get=token=>typeof token==='string'&&/^[\w-]{43}$/.test(token)?tokens.get(digest(token)):null;
 const view=p=>({id:p.id,name:p.name,wins:p.wins});
 return {
  get,view,
  async register(token,requested){
   const existing=get(token);
   if(existing)return {token,profile:view(existing)};
   const secret=randomBytes(32).toString('base64url');
   let id;
   do{id=String(randomInt(100000,1000000));}while(profiles.has(id));
   const p={id,name:nickname(requested)||'Гольфист',hash:digest(secret),wins:0};
   profiles.set(id,p);tokens.set(p.hash,p);await save();return {token:secret,profile:view(p)};
  },
  async rename(p,value){const name=nickname(value);if(!name)return view(p);p.name=name;await save();return view(p);},
  async win(p){p.wins++;await save();},
  leaders(){return Array.from(profiles.values()).filter(p=>p.wins>0).sort((a,b)=>b.wins-a.wins||a.id.localeCompare(b.id)).slice(0,3).map(view);},
  get persistent(){return storage;}
 };
}
