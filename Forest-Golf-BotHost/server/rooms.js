import {EventEmitter} from 'node:events';
import {randomInt,randomBytes} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import {courses,limit,radius,rise,roll,shotSpeed,step,surfaceModifier,spawn,obstacleNear} from '../public/physics.js';
import {checkedStyle} from '../public/cosmetics.js';

const ROOM_TTL=45*60*1000,MAX_ROOMS=100,MAX_PLAYERS=16;
const STROKE_MAX=10,ROUND_SECONDS=45,ROUND_PAUSE=3,RESULT_PAUSE=12;
const hypot=Math.hypot;
function send(ws,message){
 if(ws?.readyState===WebSocket.OPEN&&ws.bufferedAmount<384*1024)ws.send(JSON.stringify(message));
}
function chooseCourses(){
 const candidates=Array.from(courses.keys()),selected=[];
 for(let i=0;i<5;i++)selected.push(candidates.splice(randomInt(candidates.length),1)[0]);
 return selected;
}
function playerView(p){
 return {id:p.profile.id,name:p.profile.name,style:p.style,connected:p.ws?.readyState===WebSocket.OPEN,
  x:p.x,y:p.y,z:p.z,vx:p.vx,vz:p.vz,strokes:p.strokes,finished:p.finished,
  total:p.total,totalTime:p.totalTime,moving:p.moving,reset:p.reset>0,sink:p.sink,penalty:p.penalty,seq:p.seq,aim:p.aim,aimTime:p.aimTime,finishTime:p.finishTime};
}
function roomState(r){
 return {type:'state',code:r.code,host:r.host,phase:r.phase,course:r.selection[r.round],round:r.round,
  count:5,time:r.time,remaining:Math.max(0,ROUND_SECONDS-r.time),stageLeft:r.stageLeft,
  serial:r.serial,selection:r.selection,players:r.players.map(playerView),winner:r.winner};
}
function tellRoom(r){
 const message=roomState(r);
 for(const p of r.players)send(p.ws,message);
}
function tally(p){
 p.total+=p.finished?p.strokes:STROKE_MAX;
 p.totalTime+=p.finished?p.finishTime:ROUND_SECONDS;
}
function beginRound(r){
 const c=courses[r.selection[r.round]];
 r.phase='play';r.time=0;r.serial++;
 r.players.forEach((p,i)=>{
  const {x,z}=spawn(c,i),y=rise(c,x,z)+radius;
  Object.assign(p,{x,z,y,vx:0,vz:0,vy:0,strokes:0,finished:false,finishTime:null,penalty:0,seq:0,
   moving:false,reset:0,sink:false,holed:false,rim:false,aim:null,aimTime:-10,sleep:0,boosted:false,
   safeX:x,safeY:y,safeZ:z});
 });
 tellRoom(r);
}
function finishRound(r,profiles){
 r.players.forEach(tally);
 if(r.round<4){r.phase='break';r.stageLeft=ROUND_PAUSE;tellRoom(r);return;}
 const ranking=[...r.players].sort((a,b)=>a.total-b.total||a.totalTime-b.totalTime||a.profile.id.localeCompare(b.profile.id));
 r.winner=ranking[0].profile.id;
 if(ranking.some(p=>p.finished||p.total<STROKE_MAX*5))void profiles.win(ranking[0].profile);
 r.phase='results';r.stageLeft=RESULT_PAUSE;tellRoom(r);
}
function lobby(r){
 r.phase='lobby';r.time=0;r.stageLeft=0;r.round=0;r.selection=[];r.winner=null;
 r.players=r.players.filter(p=>p.ws?.readyState===WebSocket.OPEN||Date.now()-p.seen<25000);
 if(r.players.length&&!r.players.some(p=>p.profile.id===r.host&&p.ws?.readyState===WebSocket.OPEN))
  r.host=(r.players.find(p=>p.ws?.readyState===WebSocket.OPEN)??r.players[0]).profile.id;
 for(const p of r.players){p.total=0;p.totalTime=0;p.finished=false;p.strokes=0;}
 tellRoom(r);
}
function playStep(r,profiles){
 if(r.phase==='break'||r.phase==='results'){
  r.stageLeft-=step;
  if(r.stageLeft<=0){
   if(r.phase==='results')lobby(r);else{r.round++;beginRound(r);}
  }
  return;
 }
 if(r.phase!=='play')return;
 r.time+=step;
 const c=courses[r.selection[r.round]];
 for(const p of r.players){
  if(p.finished)continue;
  if(p.reset){
   p.reset=Math.max(0,p.reset-step);p.y-=step*.81;
   if(!p.reset)recover(p);
   continue;
  }
  if(!p.moving){
   if(p.strokes>=STROKE_MAX||!obstacleNear(c,p,r.time))continue;
   p.vy=0;
   const o=roll(c,p,r.time);
   if(o==='roll'&&hypot(p.vx,p.vz)>.09)p.moving=true;
   continue;
  }
  const outcome=roll(c,p,r.time);
  if(outcome==='roll')continue;
  p.moving=false;p.vx=p.vy=p.vz=0;
  if(outcome==='holed'){p.finished=true;p.finishTime=r.time;p.seq++;}
  else if(outcome==='water'||outcome==='void'){p.reset=.85;p.penalty++;p.seq++;}
  else {p.safeX=p.x;p.safeY=p.y;p.safeZ=p.z;}
 }
 if(r.time>=ROUND_SECONDS||r.players.every(p=>p.finished||(!p.moving&&!p.reset&&p.strokes>=STROKE_MAX)))
  finishRound(r,profiles);
}
function recover(p){
 p.x=p.safeX;p.z=p.safeZ;p.y=p.safeY;p.vx=p.vy=p.vz=0;p.moving=false;p.reset=0;
 p.strokes=Math.min(STROKE_MAX,p.strokes+1);p.seq++;
}
export function attachRooms(server,profiles,allowedOrigins){
 const rooms=new Map(),pollers=new Map();
 const wss=new WebSocketServer({noServer:true,maxPayload:3072,perMessageDeflate:false});
 const roomCode=()=>{
  let code;
  do{code=String(randomInt(10000)).padStart(4,'0');}while(rooms.has(code));
  return code;
 };
 function error(ws,text){send(ws,{type:'error',message:text});}
 function disconnect(ws){
  if(ws.player?.ws!==ws)return;
  ws.player.ws=null;ws.player.seen=Date.now();
  const r=ws.room;
  if(r.phase==='lobby'&&r.host===ws.player.profile.id){
   const next=r.players.find(p=>p.ws?.readyState===WebSocket.OPEN);if(next)r.host=next.profile.id;
  }
  tellRoom(r);
 }
 function place(ws,r,profile,look){
  let p=r.players.find(item=>item.profile.id===profile.id);
  if(!p){
   r.players=r.players.filter(item=>item.ws||Date.now()-item.seen<25000);
   if(r.phase!=='lobby'||r.players.length>=MAX_PLAYERS)return error(ws,'Комната уже играет или заполнена.');
   p={profile,ws,style:checkedStyle(look),total:0,totalTime:0,finished:false,strokes:0};
   r.players.push(p);
  }else if(p.ws&&p.ws!==ws){p.ws.close(4001,'New connection');}
  p.ws=ws;p.seen=Date.now();p.style=checkedStyle(look);
  r.expires=Date.now()+ROOM_TTL;ws.room=r;ws.player=p;
  if(!r.players.some(p=>p.profile.id===r.host&&p.ws?.readyState===WebSocket.OPEN))r.host=profile.id;
  tellRoom(r);
 }
 server.on('upgrade',(req,socket,head)=>{
  const url=new URL(req.url,'http://local');
  let sameOrigin=false;
  try{sameOrigin=new URL(req.headers.origin).host===req.headers.host;}catch{}
  if(url.pathname!=='/ws'||(req.headers.origin&&!sameOrigin&&!allowedOrigins.has(req.headers.origin))){
   socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;
  }
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws));
 });
 wss.on('connection',ws=>{
  let tokens=36,lastRefill=Date.now();
  const deadline=setTimeout(()=>{if(!ws.profile)ws.close(4003,'Authentication required');},5000);
  ws.on('error',()=>{});
  ws.on('close',()=>{clearTimeout(deadline);disconnect(ws);});
  ws.on('message',raw=>{
   const now=Date.now();tokens=Math.min(36,tokens+(now-lastRefill)*.013);lastRefill=now;
   if(tokens--<0){ws.close(4008,'Rate limit');return;}
   let m;try{m=JSON.parse(raw.toString());}catch{return;}
   if(!m||typeof m!=='object')return;
   if(m.type==='auth'){
    if(ws.profile)return;
    const profile=profiles.get(m.token);
    if(!profile){ws.close(4003,'Authentication required');return;}
    ws.profile=profile;clearTimeout(deadline);send(ws,{type:'ready',id:profile.id});
    if(typeof m.code==='string'&&rooms.has(m.code)&&rooms.get(m.code).players.some(p=>p.profile.id===profile.id))
     place(ws,rooms.get(m.code),profile,m.style);
    return;
   }
   const profile=ws.profile;
   if(!profile)return;
   if(m.type==='create'||m.type==='join'){
    if(ws.room)return error(ws,'Ты уже в комнате.');
    if(m.type==='create'){
     if(rooms.size>=MAX_ROOMS)return error(ws,'Слишком много комнат. Повтори позже.');
     const code=roomCode(),r={code,host:profile.id,phase:'lobby',round:0,stageLeft:0,time:0,serial:0,
      selection:[],players:[],expires:now+ROOM_TTL};
     rooms.set(code,r);place(ws,r,profile,m.style);return;
    }
    const r=typeof m.code==='string'&&/^\d{4}$/.test(m.code)?rooms.get(m.code):null;
    if(!r||r.expires<now)return error(ws,'Комната с таким кодом не найдена.');
    place(ws,r,profile,m.style);return;
   }
   const r=ws.room,p=ws.player;
   if(!r||p?.ws!==ws)return;
   if(m.type==='leave'){
    if(r.phase==='lobby'){
     r.players=r.players.filter(v=>v!==p);
     if(r.host===profile.id)r.host=r.players.find(v=>v.ws)?.profile.id??null;
     tellRoom(r);
    }else disconnect(ws);
    ws.room=ws.player=null;send(ws,{type:'left'});return;
   }
   if(m.type==='style'){p.style=checkedStyle(m.style);return;}
   if(m.type==='start'){
    if(r.host!==profile.id||r.phase!=='lobby'||r.players.filter(p=>p.ws?.readyState===WebSocket.OPEN).length<2)
     return error(ws,'Только ведущий может начать матч с двумя игроками.');
    r.players=r.players.filter(p=>p.ws?.readyState===WebSocket.OPEN);
    r.selection=chooseCourses();r.round=0;r.expires=now+ROOM_TTL;r.winner=null;
    for(const v of r.players){v.total=0;v.totalTime=0;}
    beginRound(r);return;
   }
   if(m.type==='lobby'&&r.phase==='results'&&r.host===profile.id){lobby(r);return;}
   if(r.phase!=='play'||r.serial!==m.serial||p.finished)return;
   if(m.type==='aim'){
    const good=Number.isFinite(m.angle)&&Number.isFinite(m.power);
    if(r.time-p.aimTime>=.40||m.power===0){
     p.aim=good&&m.power>0&&!p.moving?[m.angle,Math.min(1,m.power)]:null;p.aimTime=r.time;
    }
    return;
   }
   if(m.type==='reset'&&p.strokes<limit){p.reset=0;p.penalty++;recover(p);return;}
   if(m.type!=='shot')return;
   const len=hypot(m.dx,m.dz);
   if(p.moving||p.reset||p.strokes>=limit||!Number.isFinite(len)||len<.5||
    typeof m.power!=='number'||!(m.power>0&&m.power<=1))return error(ws,'Этот удар недоступен.');
   const c=courses[r.selection[r.round]],velocity=m.power**1.18*shotSpeed()*surfaceModifier(c,p.x,p.z);
   Object.assign(p,{vx:m.dx/len*velocity,vz:m.dz/len*velocity,vy:0,strokes:p.strokes+1,
    moving:true,sleep:0,rim:false,boosted:false,seq:p.seq+1,aim:null});
   send(ws,{type:'shot-ack',seq:p.seq,serial:r.serial});
  });
 });
 let previous=performance.now(),acc=0,next=0;
 const timer=setInterval(()=>{
  const now=performance.now();acc+=Math.min(.10,(now-previous)/1000);previous=now;
  let frames=Math.floor(acc/step);acc-=frames*step;
  while(frames-- > 0)for(const r of rooms.values())playStep(r,profiles);
  if(now<next)return;
  for(const [key,p] of pollers)if(Date.now()-p.seen>15000)p.close();next=now+1000/15;
  for(const [code,r] of rooms){
   if(Date.now()>r.expires){for(const p of r.players)p.ws?.close(4004,'Room expired');rooms.delete(code);continue;}
   if(r.phase==='lobby'&&now-(r.lastLobbyAt??0)<950)continue;
   r.lastLobbyAt=now;tellRoom(r);
  }
 },8);
 timer.unref();
 return async(req,res,url,bodyOf,json)=>{
  const action=url.pathname.split('/').at(-1);
  if(!['open','poll','close'].includes(action))return false;
  if(req.method!=='POST'){json(res,405,{error:'Метод не поддерживается.'});return true;}
  let body;
  try{body=await bodyOf(req);}catch{json(res,400,{error:'Некорректный запрос.'});return true;}
  if(action==='open'){
   if(!profiles.get(body.token)){json(res,401,{error:'Гостевой вход истёк.'});return true;}
   if(pollers.size>=256){json(res,503,{error:'Сервер занят.'});return true;}
   const key=randomBytes(24).toString('base64url'),p=new EventEmitter();
   Object.assign(p,{readyState:WebSocket.OPEN,bufferedAmount:0,seen:Date.now(),queue:[],
    send(raw){if(this.queue.length===32)this.queue.shift();this.queue.push(JSON.parse(raw));},
    close(){this.readyState=WebSocket.CLOSED;pollers.delete(key);this.emit('close');}});
   pollers.set(key,p);wss.emit('connection',p);
   p.emit('message',JSON.stringify({type:'auth',token:body.token,code:body.code,style:body.style}));
   json(res,200,{key,messages:p.queue.splice(0)});return true;
  }
  const p=pollers.get(body.key);
  if(!p){json(res,410,{error:'Соединение с комнатой истекло.'});return true;}
  if(action==='close'){p.close();json(res,200,{});return true;}
  p.seen=Date.now();
  if(Array.isArray(body.commands))for(const cmd of body.commands.slice(0,8))
   if(cmd&&typeof cmd==='object'&&cmd.type!=='auth')p.emit('message',JSON.stringify(cmd));
  json(res,200,{messages:p.queue.splice(0)});return true;
 };
}
