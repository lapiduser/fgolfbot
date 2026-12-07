import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {resolve,sep,extname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {makeProfiles} from './profiles.js';
import {attachRooms} from './rooms.js';
import {startTelegramBot} from './telegram.js';

const root=fileURLToPath(new URL('../public/',import.meta.url)).replace(/\/$/,'');
const profileFile=process.env.FOREST_PROFILE_FILE||(process.env.DATA_DIR?join(process.env.DATA_DIR,'forest-golf.json'):null)||fileURLToPath(new URL('./data/db.json',import.meta.url));
const port=Number(process.env.PORT??8080);
const profiles=await makeProfiles(profileFile);
const allowedOrigins=new Set([...(process.env.FOREST_ALLOWED_ORIGINS??'').split(','),process.env.MINI_APP_URL].flatMap(value=>{
 try{return [new URL(value.trim()).origin];}catch{return [];}
 }));
let roomHttp;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
 '.jpg':'image/jpeg','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
const json=(response,status,value)=>{
 response.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
 response.end(JSON.stringify(value));
};
async function bodyOf(req){
 let result='';
 for await(const part of req){
  result+=part;
  if(result.length>2048)throw Error('Too large');
 }
 const value=JSON.parse(result||'{}');
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Expected object');
 return value;
}
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://local');
  const origin=req.headers.origin;
  const external=origin&&origin!==`https://${req.headers.host}`&&origin!==`http://${req.headers.host}`;
  if(external&&allowedOrigins.has(origin)){
   res.setHeader('Access-Control-Allow-Origin',origin);
   res.setHeader('Vary','Origin');
  }else if(external&&url.pathname.startsWith('/api/'))return json(res,403,{error:'Origin not allowed'});
  if(req.method==='OPTIONS'&&url.pathname.startsWith('/api/')){
   res.writeHead(204,{'Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type,Authorization'});res.end();return;
  }
  if(url.pathname.startsWith('/api/room-transport/')&&await roomHttp(req,res,url,bodyOf,json))return;
  if(url.pathname==='/api/leaderboard'&&req.method==='GET')return json(res,200,{players:profiles.leaders(),persistent:profiles.persistent});
  if(url.pathname==='/api/profile'&&req.method==='POST'){
   let body;
   try{body=await bodyOf(req);}catch{return json(res,400,{error:'Неверные данные профиля.'});}
   return json(res,200,await profiles.register(body.token,body.name));
  }
  if(url.pathname==='/api/nickname'&&req.method==='POST'){
   const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1],profile=profiles.get(token);
   if(!profile)return json(res,401,{error:'Войди как гость.'});
   let body;
   try{body=await bodyOf(req);}catch{return json(res,400,{error:'Неверное имя.'});}
   return json(res,200,{profile:await profiles.rename(profile,body.name)});
  }
  if(url.pathname==='/health')return json(res,200,{ok:true,storage:profiles.persistent});
  if(url.pathname.startsWith('/api/'))return json(res,404,{error:'Маршрут недоступен.'});
  if(url.pathname==='/download-project.zip'&&process.env.FOREST_RELEASE_ZIP&&(req.method==='GET'||req.method==='HEAD')){
   const release=process.env.FOREST_RELEASE_ZIP,file=await stat(release).catch(()=>null);
   if(!file?.isFile()){res.writeHead(404);res.end();return;}
   res.writeHead(200,{'Content-Type':'application/zip','Content-Length':file.size,
    'Content-Disposition':'attachment; filename="Forest-Golf-Wasmer.zip"','Cache-Control':'private, no-store'});
   if(req.method==='HEAD'){res.end();return;}
   createReadStream(release).on('error',()=>res.destroy()).pipe(res);return;
  }
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
  const path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
  const contentType=types[extname(path)];
  if(!path.startsWith(root+sep)||!contentType){res.writeHead(404);res.end();return;}
  const file=await stat(path).catch(()=>null);
  if(!file?.isFile()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':contentType,'Content-Length':file.size,
   'Cache-Control':url.pathname.startsWith('/vendor/')?'public, max-age=86400':'no-cache',
   'X-Content-Type-Options':'nosniff'});
  if(req.method==='HEAD'){res.end();return;}
  createReadStream(path).on('error',()=>res.destroy()).pipe(res);
 }catch{if(!res.headersSent)res.writeHead(500);res.end();}
});
roomHttp=attachRooms(server,profiles,allowedOrigins);
startTelegramBot(process.env.BOT_TOKEN,process.env.MINI_APP_URL);
server.listen(port,'0.0.0.0',()=>console.log('Forest Golf listening on '+port));
