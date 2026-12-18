import { clubKey } from "../public/model.js";

const bytes=s=>new TextEncoder().encode(s);
const hex=data=>Array.from(new Uint8Array(data),b=>b.toString(16).padStart(2,"0")).join("");
const randomKey=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const digest=async s=>hex(await crypto.subtle.digest("SHA-256",bytes(s)));
const actorId=(req,env)=>env.local?"local":req.headers.get("oai-authenticated-user-id")||"";
function owner(req,env){
  const email=req.headers.get("oai-authenticated-user-email");
  return env.local || Boolean(email && env.JOURNAL_OWNER_EMAIL &&
    email.trim().toLowerCase()===env.JOURNAL_OWNER_EMAIL.trim().toLowerCase());
}
async function verifier(password,salt){
  const key=await crypto.subtle.importKey("raw",bytes(password),"PBKDF2",false,["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:bytes(salt),iterations:100000},key,256));
}
function sameVerifier(a,b){
  if(a.length!==b.length)return false;
  let diff=0;
  for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
async function fingerprint(request){
  const token=request.headers.get("X-Journal-Editor");
  return token && /^[a-f0-9]{64}$/.test(token)?digest(token):"";
}
export async function allowedToEdit(request,env,club){
  const id=await fingerprint(request);
  const actor=actorId(request,env);
  if(!id||!actor||!env.DB)return false;
  return Boolean(await env.DB.prepare("SELECT 1 FROM editors WHERE fingerprint=? AND club=? AND actor=? AND expires>?")
    .bind(id,club,actor,Date.now()).first());
}

export async function access(request,env){
  const db=env.DB;
  const reply=(value,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"no-store"}});
  const fail=(error,status)=>reply({error},status);
  const url=new URL(request.url);
  const club=clubKey(url.searchParams.get("club")||"");
  const actor=actorId(request,env);
  if(!club||!db)return fail("Välj en flygklubb.",400);
  if(!actor)return fail("Logga in på den privata webbplatsen först.",403);
  const origin=request.headers.get("origin");
  if(origin&&origin!==url.origin)return fail("Fel ursprung.",403);
  if(request.method==="DELETE"){
    const fp=await fingerprint(request);
    if(fp)await db.prepare("DELETE FROM editors WHERE fingerprint=? AND actor=? AND club=? RETURNING expires").bind(fp,actor,club).first();
    return reply({closed:true});
  }
  if(!["GET","POST"].includes(request.method))return fail("Metoden stöds inte.",405);
  const row=await db.prepare("SELECT salt,verifier FROM leaders WHERE club=?").bind(club).first();
  if(!row&&!owner(request,env))return fail("Webbplatsägaren behöver först skapa ett lösenord för klubben.",403);
  if(request.method==="GET")return reply({setup:!row});
  if(request.headers.get("content-type")?.split(";")[0]!=="application/json")return fail("JSON krävs.",415);
  if(Number(request.headers.get("content-length"))>2048)return fail("Ogiltig inloggning.",400);
  const body=await request.json().catch(()=>null);
  if(!body||typeof body.proof!=="string"||!/^[a-f0-9]{64}$/.test(body.proof))
    return fail("Ogiltig inloggning.",400);
  const now=Date.now();
  if(!row){
    if(body.setup!==true)return fail("Öppna rollvalet på nytt.",409);
    const salt=randomKey(), hash=await verifier(body.proof,salt);
    const made=await db.prepare("INSERT INTO leaders(club,salt,verifier) VALUES(?,?,?) ON CONFLICT(club) DO NOTHING RETURNING club")
      .bind(club,salt,hash).first();
    if(!made)return fail("Lösenordet är redan valt. Öppna rollvalet igen.",409);
  }else{
    if(body.setup!==false)return fail("Klubben har redan ett lösenord. Öppna rollvalet på nytt.",409);
    const start=now-300000;
    const slot=await db.prepare(`UPDATE leaders SET
      attempts=CASE WHEN window_start<=? THEN 1 ELSE attempts+1 END,
      window_start=CASE WHEN window_start<=? THEN ? ELSE window_start END
      WHERE club=? AND (window_start<=? OR attempts<8) RETURNING attempts`)
      .bind(start,start,now,club,start).first();
    if(!slot)return fail("För många försök. Vänta fem minuter.",429);
    if(!sameVerifier(await verifier(body.proof,row.salt),row.verifier))return fail("Fel lösenord. Försök igen.",403);
    await db.prepare("UPDATE leaders SET attempts=0,window_start=0 WHERE club=? RETURNING club").bind(club).first();
  }
  const token=randomKey();
  await db.prepare("DELETE FROM editors WHERE expires<=? RETURNING expires").bind(now).first();
  await db.prepare("INSERT INTO editors(fingerprint,club,actor,expires) VALUES(?,?,?,?) RETURNING expires")
    .bind(await digest(token),club,actor,now+12*60*60*1000).first();
  return reply({token});
}
