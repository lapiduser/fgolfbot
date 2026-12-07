export function startTelegramBot(token,webAppUrl){
 if(!token&&!webAppUrl)return;
 if(!token||!webAppUrl){console.error('Telegram bot needs BOT_TOKEN and MINI_APP_URL');return;}
 const url=new URL(webAppUrl);
 if(url.protocol!=='https:'||url.username||url.password)throw Error('MINI_APP_URL must be an HTTPS URL');
 const endpoint='https://api.telegram.org/bot'+token+'/';
 async function api(method,body,timeout=39000){
  const res=await fetch(endpoint+method,{method:'POST',headers:{'content-type':'application/json'},
   body:JSON.stringify(body),signal:AbortSignal.timeout(timeout)});
  const reply=await res.json();
  if(!reply.ok)throw Error('Telegram '+method+' HTTP '+res.status+' ('+reply.error_code+')');
  return reply.result;
 }
 void (async()=>{
  let offset=0;
  try{
   await api('setChatMenuButton',{menu_button:{type:'web_app',text:'Играть',web_app:{url:url.href}}});
   await api('setMyCommands',{commands:[{command:'start',description:'Открыть Forest Golf'},{command:'play',description:'Играть'}]});
  }catch{console.error('Telegram menu setup failed');}
  while(true){
   try{
    const updates=await api('getUpdates',{offset,timeout:25,allowed_updates:['message']});
    for(const update of updates){
     offset=update.update_id+1;
     const m=update.message;
     if(m?.chat?.type!=='private'||!/^\/(?:start|play)(?:@\w+)?(?:\s|$)/i.test(m.text??''))continue;
     try{
      await api('sendMessage',{chat_id:m.chat.id,text:'Forest Golf. Играй с ботами или создай комнату для друзей.',
       reply_markup:{inline_keyboard:[[{text:'⛳ Играть',web_app:{url:url.href}}]]}});
     }catch{console.error('Telegram could not answer the command');}
    }
   }catch(error){
    // Avoid logging the request URL, which contains the bot token.
    console.error(error.message.startsWith('Telegram ')?error.message:'Telegram polling unavailable');
    await new Promise(resolve=>setTimeout(resolve,3000));
   }
  }
 })();
}
