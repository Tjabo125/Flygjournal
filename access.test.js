import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker/index.js";
import { openDB } from "./scripts/db.mjs";
import { deriveLeaderProof,emptyDay } from "./public/model.js";

export function fixture(t,app=worker){
  const DB=openDB(":memory:");
  t.after(()=>DB.close());
  const env={DB,JOURNAL_OWNER_EMAIL:"owner@example.invalid"};
  return async (path,method="GET",body=null,token="",owner=true)=>{
    const headers={"Content-Type":"application/json","oai-authenticated-user-id":owner?"owner":"member",
      "oai-authenticated-user-email":owner?env.JOURNAL_OWNER_EMAIL:"member@example.invalid"};
    if(token)headers["X-Journal-Editor"]=token;
    return app.fetch(new Request("https://test.invalid/api/v1/"+path,{method,headers,body:body?JSON.stringify(body):undefined}),env);
  };
}
const login="leader?club=ssfk",journal="journal/2026-12-17?club=ssfk";
test("Endast ledaren kan låsa en färdig dag. Ingen kan därefter redigera den.",async t=>{
  const send=fixture(t);
  const {token}=await (await send(login,"POST",{proof:"a".repeat(64),setup:true})).json();
  const close=(revision,credential=token)=>send(journal,"POST",{action:"close",revision},credential);
  const save=data=>send(journal,"PUT",data,token);
  const flight={id:"test",pilot:"Exempel",plane:"SE-EXA",type:"F",tow:"SE-EXB"};
  let day=await (await save({...emptyDay(),flights:[flight]})).json();
  assert.equal((await close(day.revision)).status,422);
  Object.assign(day.flights[0],{start:"11:00",end:"11:30"});
  day=await (await save(day)).json();
  assert.equal((await close(day.revision)).status,422);
  day.flights[0].towEnd="11:10";
  day.flights[0].end="";
  day=await (await save(day)).json();
  assert.equal((await close(day.revision)).status,422);
  day.flights[0].end="11:30";
  day=await (await save(day)).json();
  assert.equal((await close(day.revision,"")).status,403);
  assert.equal((await close(day.revision-1)).status,409);
  const locked=await (await close(day.revision)).json();
  assert.ok(locked.closedAt);
  assert.equal((await save(day)).status,423);
  assert.equal((await save({...emptyDay(),revision:locked.revision})).status,423);
  assert.equal((await close(locked.revision)).status,423);
  assert.deepEqual(await (await send(journal)).json(),locked);
  assert.deepEqual(locked.flights,day.flights);
  assert.equal((await send("journal/2026-12-18?club=ssfk","PUT",emptyDay(),token)).status,200);
});
test("Pilot får läsa, enbart inloggad ledare får skriva och byte av roll återkallar åtkomst", async t=>{
  const send=fixture(t);
  const proof=await deriveLeaderProof(crypto.randomUUID(),"ssfk");
  const setup={proof,setup:true};
  assert.equal((await send(journal,"GET",null,"",false)).status,200);
  assert.equal((await send(journal,"PUT",emptyDay())).status,403);
  assert.equal((await send(login,"POST",setup,"",false)).status,403);
  assert.deepEqual(await (await send(login)).json(),{setup:true});
  const first=await (await send(login,"POST",setup)).json();
  assert.ok(first.token);
  assert.equal((await send(login,"POST",setup)).status,409);
  assert.deepEqual(await (await send(login)).json(),{setup:false});
  assert.equal((await send(journal,"PUT",emptyDay(),first.token,false)).status,403);
  assert.equal((await send("journal/2026-12-17?club=test","PUT",emptyDay(),first.token)).status,403);
  assert.equal((await send(journal,"PUT",emptyDay(),first.token)).status,200);
  await send(login,"DELETE",null,first.token);
  assert.equal((await send(journal,"PUT",emptyDay(),first.token)).status,403);
  assert.equal((await send(login,"POST",{setup:false,proof:"0".repeat(64)})).status,403);
  const second=await send(login,"POST",{setup:false,proof},"",false);
  assert.equal(second.status,200);
  const next=await (await send(journal)).json();
  assert.equal((await send(journal,"PUT",next,(await second.json()).token,false)).status,200);
});
test("Upprepade felaktiga försök begränsas",async t=>{
  const send=fixture(t);
  await send(login,"POST",{proof:"a".repeat(64),setup:true});
  for(let i=0;i<8;i++)assert.equal((await send(login,"POST",{proof:"b".repeat(64),setup:false})).status,403);
  assert.equal((await send(login,"POST",{proof:"b".repeat(64),setup:false})).status,429);
});
