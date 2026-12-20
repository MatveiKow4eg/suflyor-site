// Связь ноутбука и телефона через открытые MQTT-серверы. Сообщения зашифрованы ключом из ссылки пульта (AES-GCM),
// серверы видят только шифр. Серверов три, хватает любого одного; последний — через обычный порт 443, если сеть закрывает остальные.
const PULT_SERVERS=globalThis.PULT_SERVERS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt'];
const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const newPultKey=()=>b64(crypto.getRandomValues(new Uint8Array(16)));
// side: 'n' — ноутбук, 't' — телефон. onMsg(объект), onNet(есть ли связь с сервером)
async function pultLink(key,side,onMsg,onNet){
  const raw=unb64(key),k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
  const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('suflyor-room:'+key)));
  const room='suflyor/'+b64(h.slice(0,15))+'/',inn=room+(side==='n'?'t':'n'),out=room+side,seen=new Set();
  const cs=PULT_SERVERS.map(url=>{
    const c=mqtt.connect(url,{reconnectPeriod:2000,connectTimeout:8000,keepalive:20,clean:true,queueQoSZero:false});
    const net=()=>onNet(cs.some(x=>x.connected));
    c.on('connect',()=>{c.subscribe(inn);net()});c.on('close',net);c.on('error',()=>{});
    c.on('message',async(t,buf)=>{try{
      const d=new Uint8Array(buf),m=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12),additionalData:new TextEncoder().encode(inn)},k,d.slice(12))));
      if(seen.has(m.id))return;seen.add(m.id);if(seen.size>500)seen.delete(seen.values().next().value);
      onMsg(m)}catch(e){}});
    return c});
  return{
    async send(m){m.id=b64(crypto.getRandomValues(new Uint8Array(9)));
      const iv=crypto.getRandomValues(new Uint8Array(12)),e=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(out)},k,new TextEncoder().encode(JSON.stringify(m))));
      const p=new Uint8Array(12+e.length);p.set(iv);p.set(e,12);
      for(const c of cs)if(c.connected)c.publish(out,p)},
    close(){cs.forEach(c=>c.end(true))}};
}
