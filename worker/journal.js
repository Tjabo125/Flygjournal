import { validate, emptyDay, clubKey, closingBlocker } from "../public/model.js";
import { allowedToEdit } from "./access.js";

export async function journal(request,env,date) {
  const db=env?.DB;
  const reply = (data,status=200,extra={}) => Response.json(data,{status,headers:{"Cache-Control":"no-store",...extra}});
  const error = (message,status) => reply({error:message},status);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0,10)!==date) return error("Ogiltigt datum.",400);
  if (!db) return error("Databasen saknas.",503);
  const club=clubKey(new URL(request.url).searchParams.get("club")??"ssfk");
  if(!club) return error("Ogiltig flygklubb.",400);
  // Keep the original SSFK day keys so existing records remain available.
  const key=club==="ssfk" ? date : club+"|"+date;
  if (request.method === "GET") {
    const since=new URL(request.url).searchParams.get("since");
    if(since!==null){
      const current=await db.prepare("SELECT revision FROM journals WHERE day=?").bind(key).first();
      if(since===String(current?.revision??0))return new Response(null,{status:204,headers:{"Cache-Control":"no-store"}});
    }
    const row = await db.prepare("SELECT revision,data FROM journals WHERE day=?").bind(key).first();
    return reply(row ? {...JSON.parse(row.data),revision:row.revision} : emptyDay());
  }
  if (!["PUT","POST"].includes(request.method)) return reply({error:"Metoden stöds inte."},405,{Allow:"GET, PUT, POST"});
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return error("Fel ursprung.",403);
  if(!await allowedToEdit(request,env,club)) return error("Logga in som segelflygledare för att spara.",403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return error("JSON krävs.",415);
  if (Number(request.headers.get("content-length")) > 1500000) return error("Journalen är för stor.",413);
  let body;
  try { body = await request.json(); } catch { return error("Ogiltig JSON.",400); }
  const stored=await db.prepare("SELECT revision,data FROM journals WHERE day=?").bind(key).first();
  const current=stored?JSON.parse(stored.data):emptyDay();
  if(current.closedAt)return error("Dagen är avslutad och låst. Ladda om journalen.",423);
  if(request.method==="POST"){
    if(body?.action!=="close")return error("Okänd åtgärd.",400);
    if(!stored||body.revision!==stored.revision)return error("Journalen har ändrats. Ladda om och kontrollera dagen.",409);
    const reason=closingBlocker(current);
    if(reason)return error(reason,422);
    const closedAt=new Date().toISOString();
    const result=await db.prepare("UPDATE journals SET data=json_set(data,'$.closedAt',?),revision=revision+1 WHERE day=? AND revision=? AND json_extract(data,'$.closedAt') IS NULL RETURNING revision")
      .bind(closedAt,key,stored.revision).first();
    return result?reply({...current,closedAt,revision:result.revision}):error("Journalen har ändrats. Ladda om sidan.",409);
  }
  const reason = validate(body);
  if (reason) return error(reason,422);
  const {revision,team,flights} = body;
  const data = JSON.stringify({team,flights});
  if (new TextEncoder().encode(data).length>1500000) return error("Journalen är för stor.",413);
  const result = revision === 0
    ? await db.prepare("INSERT INTO journals(day,revision,data) VALUES(?,1,?) ON CONFLICT(day) DO NOTHING RETURNING revision").bind(key,data).first()
    : await db.prepare("UPDATE journals SET data=?,revision=revision+1 WHERE day=? AND revision=? AND json_extract(data,'$.closedAt') IS NULL RETURNING revision").bind(data,key,revision).first();
  return result ? reply({team,flights,revision:result.revision}) : error("Journalen har ändrats i en annan flik. Ladda om sidan innan du fortsätter.",409);
}
