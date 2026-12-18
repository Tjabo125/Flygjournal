import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker/index.js";
import { openDB } from "./scripts/db.mjs";
import { loadAssets } from "./scripts/assets.mjs";
import { duration, emptyDay, phase, recordTime, towingSummary, instructorNames, offersInstructor, instructorSummary, types } from "./public/model.js";

const sample = {id:"1",pilot:"Exempel",member:"0101",plane:"SE-EXA",model:"ASK 21",type:"PROV",start:"11:54",tow:"SE-EXB"};
test("Lärartid summeras per namn, typ och flygplan fram till segelflygplanets landning",()=>{
  const flights=[
    {end:"12:20"}, {end:"12:24",instructorName:" ada  EK "}, {end:"12:10",type:"610-EK"},
    {end:"12:11",plane:"SE-EXC"}, {end:"12:05",instructorName:"Bea"},
    {end:"12:23",type:"F",instructorName:""}, {end:""}, {start:"",end:"",towEnd:""}
  ].map(data=>({...sample,instructorName:"Ada Ek",towEnd:"12:01",...data}));
  const summary=instructorSummary(flights);
  assert.equal(summary.pending,1);
  assert.equal(summary.completed,5);
  assert.equal(summary.minutes,100);
  assert.deepEqual(summary.rows,[
    {pilot:"Ada Ek",type:"610-EK",plane:"SE-EXA",count:1,minutes:16},
    {pilot:"Ada Ek",type:"PROV",plane:"SE-EXA",count:2,minutes:56},
    {pilot:"Ada Ek",type:"PROV",plane:"SE-EXC",count:1,minutes:17},
    {pilot:"Bea",type:"PROV",plane:"SE-EXA",count:1,minutes:11}
  ]);
});
test("Medlemsnummer och saknad lärare redovisas separat",()=>{
  const stats=instructorSummary([{...sample,end:"12:14"},{...sample,end:"12:15",teacher:"0010"}]);
  assert.equal(stats.unnamed,1);
  assert.deepEqual(stats.rows.map(r=>r.pilot),["Ej angiven","Medlem 0010"]);
});
test("Lärarvalet gäller båda skolningsformerna, utbildning och provlektion",()=>{
  assert.deepEqual(Object.keys(types).filter(offersInstructor),["610-EK","611-EK","610-DK","611-DK","UTBI","UTBO","PROV"]);
  assert.deepEqual(instructorNames(emptyDay()),[]);
  assert.deepEqual(instructorNames({team:{instructor:"Test Lärare"},flights:[
    {instructorName:" test  LÄRARE "},{instructorName:"Annan Lärare"},{}
  ]}),["Test Lärare","Annan Lärare"]);
});
test("Spara lärare per flygning och byt till friflygning utan att behålla namnet",async t=>{
  const send=setup(t);
  const row={...sample,instructorName:"Test Lärare",teacher:"2345",signature:"TL"};
  const response=await send({...emptyDay(),flights:[row]});
  assert.equal(response.status,200);
  const day=await (await send()).json();
  assert.deepEqual(day.flights[0],row);
  day.flights[0].type="F";
  assert.equal((await send(day)).status,422);
  day.flights[0].instructorName="";
  assert.equal((await send(day)).status,200);
  assert.deepEqual(instructorNames(await (await send()).json()),[]);
});
test("En pilot med två bogserplan och två piloter på samma plan får rätt tid per kombination",async t=>{
  const send=setup(t);
  const flights=[
    {towPilotName:"Alex Sjö",towEnd:"12:05",end:"13:00"},
    {towPilotName:" alex  sjö ",towEnd:"12:03",tow:"se-exb"},
    {towPilotName:"Alex Sjö",towEnd:"12:07",tow:"SE-EXC"},
    {towPilotName:"Bo Ek",towEnd:"12:02"},
    {towPilotName:"Bo Ek",end:"12:03"},
    {towPilotName:"Bo Ek",start:""}
  ].map((row,i)=>({...sample,...row,id:String(i)}));
  assert.equal((await send({...emptyDay(),flights})).status,200);
  const saved=await (await send()).json();
  const stats=towingSummary(saved.flights);
  assert.deepEqual(stats.rows,[
    {pilot:"Alex Sjö",plane:"SE-EXB",count:2,minutes:20},
    {pilot:"Alex Sjö",plane:"SE-EXC",count:1,minutes:13},
    {pilot:"Bo Ek",plane:"SE-EXB",count:1,minutes:8}
  ]);
  assert.equal(stats.pending,1);
  assert.equal(stats.completed,4);
  assert.equal(stats.minutes,41);
});
test("Äldre rader utan namn visas med medlemsnummer eller som ej angivna",()=>{
  const stats=towingSummary([{...sample,towEnd:"12:01"},{...sample,towEnd:"12:04",towMember:"0010"}]);
  assert.equal(stats.unnamed,1);
  assert.equal(stats.minutes,17);
  assert.deepEqual(stats.rows.map(r=>r.pilot),["Ej angiven","Medlem 0010"]);
});
test("Oförändrade pilotvyer får inget nytt innehåll, ändringar hämtas direkt vid nästa kontroll",async t=>{
  const send=setup(t), path="2026-07-14?since=";
  assert.equal((await send(null,path+"0")).status,204);
  const initial=await (await send({...emptyDay(),flights:[sample]})).json();
  assert.deepEqual(await (await send(null,path+"0")).json(),initial);
  const response=await send(null,path+initial.revision);
  assert.equal(response.status,204);
  assert.equal(await response.text(),"");
});
test("Klubbar skiljs åt medan ursprungsjournalen för SSFK finns kvar",async t=>{
  const send=setup(t),date="2026-07-14";
  const forClub=name=>date+"?club="+encodeURIComponent(name);
  const first=await (await send({...emptyDay(),flights:[sample]})).json();
  assert.deepEqual(await (await send(null,forClub("Stockholms Segelflygklubb"))).json(),first);
  assert.deepEqual(await (await send(null,forClub("Testflyg Å"))).json(),emptyDay());
  const other=await (await send({...emptyDay(),team:{leader:"Exempel"}},forClub("Testflyg Å"))).json();
  assert.deepEqual(await (await send(null,forClub("  TESTFLYG  å "))).json(),other);
  assert.deepEqual(await (await send(null,forClub("SSFK"))).json(),first);
  assert.equal((await send(null,forClub(" "))).status,400);
});
test("Startsidan visar klubbval och två roller före journalen",async()=>{
  const assets=await loadAssets();
  const html=await (await worker.fetch(new Request("http://localhost/"),{assets})).text();
  assert.match(html,/<select id="club" required>/);
  assert.match(html,/<fieldset id="roles" disabled>/);
  assert.match(html,/value="Pilot"/);
  assert.match(html,/value="Segelflygledare"/);
  assert.match(html,/id="journal" hidden/);
  assert.match(html,/id="passwordBox" hidden/);
  assert.match(html,/type="password"/);
});
function setup(t){
  const DB=openDB(":memory:");
  t.after(()=>DB.close());
  const credentials=new Map(),env={DB,local:true};
  return async(data, date="2026-07-14", origin="http://localhost")=>{
    const url=new URL("http://localhost/api/v1/journal/"+date);
    const club=url.searchParams.get("club")||"ssfk";
    if(data&&!credentials.has(club)){
      const login=await worker.fetch(new Request("http://localhost/api/v1/leader?club="+encodeURIComponent(club),
        {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({setup:true,proof:"b".repeat(64)})}),env);
      credentials.set(club,(await login.json()).token);
    }
    return worker.fetch(new Request(url,data?{
      method:"PUT",headers:{"Content-Type":"application/json",Origin:origin,"X-Journal-Editor":credentials.get(club)},body:JSON.stringify(data)
    }:{}),env);
  };
}
test("Väntande flygning sparas före val av bogserflygplan och båda landningarna sparas oberoende",async t=>{
  const send=setup(t),date="2026-07-14";
  const flight={id:"test",pilot:"Exempel",plane:"SE-EXA",type:"F",start:"",end:"",tow:"",towEnd:""};
  let day={...emptyDay(),flights:[flight]};
  async function save(){
    const r=await send(day);
    assert.equal(r.status,200);
    day=await (await send()).json();
    return day.flights[0];
  }
  let f=await save();
  assert.equal(phase(f),"waiting");
  assert.throws(()=>recordTime(f,"start",date+" 14:31:56",date),/bogserflygplan/);
  assert.throws(()=>recordTime(f,"end",date+" 14:31:56",date),/start/);
  f.tow="SE-EXB";
  f=await save();
  assert.equal(phase(f),"waiting");
  recordTime(f,"start",date+" 14:31:56",date);
  f=await save();
  assert.equal(phase(f),"flying");
  assert.equal(f.start,"14:31");
  recordTime(f,"end",date+" 14:37:09",date);
  f=await save();
  assert.equal(f.towEnd,"");
  assert.equal(phase(f),"done");
  recordTime(f,"towEnd",date+" 14:41:58",date);
  f=await save();
  assert.equal(f.towEnd,"14:41");
  assert.equal(f.end,"14:37");
  assert.throws(()=>recordTime(f,"end",date+" 14:55:31",date),/redan/);
  assert.equal(f.end,"14:37");
});
test("Bogserplanet först, inga felaktiga landningar eller tidsstämplar för fel dag",async t=>{
  const send=setup(t),date="2026-07-14", f={...sample};
  assert.throws(()=>recordTime(f,"towEnd","2026-07-15 12:00:00",date),/idag/);
  recordTime(f,"towEnd",date+" 12:01:14",date);
  assert.equal(phase(f),"flying");
  assert.equal(f.towEnd,"12:01");
  recordTime(f,"end",date+" 12:28:01",date);
  assert.equal(duration(f.start,f.end),34);
  assert.equal(duration(f.start,f.towEnd),7);
  assert.equal((await send({...emptyDay(),flights:[{...f,start:""}]})).status,422);
});
test("Registrera start, båda landningarna, redigera och ta bort", async t=>{
  const send=setup(t);
  let day=await (await send()).json();
  assert.deepEqual(day, emptyDay());
  day.team.leader="Test";
  day.flights.push({...sample});
  day=await (await send(day)).json();
  assert.equal(day.revision,1);
  day.flights[0].towEnd="12:04";
  day=await (await send(day)).json();
  assert.equal(day.revision,2);
  assert.equal(duration(day.flights[0].start,day.flights[0].towEnd),10);
  assert.equal(duration(day.flights[0].start,day.flights[0].end),null);
  Object.assign(day.flights[0],{end:"12:31",height:"750",notes:"Prov",signature:"AB"});
  day=await (await send(day)).json();
  assert.equal(duration(day.flights[0].start,day.flights[0].end),37);
  assert.deepEqual(await (await send()).json(),day);
  assert.deepEqual(await (await send(null,"2026-07-15")).json(),emptyDay());
  day.flights=[];
  assert.equal((await send(day)).status,200);
  assert.equal((await (await send()).json()).flights.length,0);
});
test("Parallella ändringar får inte skriva över varandra", async t=>{
  const send=setup(t);
  const old=emptyDay();
  const day=await (await send(old)).json();
  assert.equal((await send(old)).status,409);
  assert.equal((await send(day)).status,200);
  assert.equal((await send(day)).status,409);
});
test("Avvisa felaktigt datum, fält, klockslag och ursprung", async t=>{
  const send=setup(t);
  assert.equal((await send(null,"2026-02-29")).status,400);
  assert.equal((await send(emptyDay(),"2026-07-14","http://example.org")).status,403);
  for(const diff of [{start:"24:59"},{end:"09:00"},{towEnd:"11:00"},{type:"XYZ"},{plane:" "},{height:"-10"},{pilot:""}]){
    assert.equal((await send({...emptyDay(),flights:[{...sample,...diff}]})).status,422);
  }
  assert.deepEqual(await (await send()).json(),emptyDay());
});
test("Webbfiler, JSON och skriptens fasta fält hör ihop",async ()=>{
  const assets=await loadAssets();
  for(const [path,[mime]] of Object.entries(assets)){
    const response=await worker.fetch(new Request("http://localhost"+path),{assets});
    assert.equal(response.status,200);
    assert.ok(response.headers.get("content-type").startsWith(mime));
  }
  const html=assets["/"][1],js=assets["/app.js"][1];
  for(const [,id] of js.matchAll(/\$\("([a-zA-Z]+)"\)/g)){
    if(id!=="remove")assert.ok(html.includes('id="'+id+'"'),id);
  }
  const info=await worker.fetch(new Request("http://localhost/",{headers:{Accept:"application/json"}}),{assets});
  assert.equal((await info.json()).name,"Flygjournal");
});
