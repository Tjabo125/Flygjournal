import {types,fields,staff,emptyDay,duration,validate,clubKey,phase,recordTime,towingSummary,offersInstructor,instructorNames,instructorSummary,deriveLeaderProof,closingBlocker} from "./model.js";
const $=id=>document.getElementById(id);
const paths={
  list:"M4 5h1M9 5h11M4 12h1m4 0h11M4 19h1m4 0h11",
  check:"M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M7.5 12l3 3 6-6",
  cap:"M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v8",
  sun:"M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",
  moon:"M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
  plus:"M12 5v14M5 12h14",close:"M6 6l12 12M6 18L18 6",left:"M15 6l-6 6 6 6",right:"M9 6l6 6-6 6",down:"M6 9l6 6 6-6",
  calendar:"M4 5h16v16H4zM4 10h16M8 3v4m8-4v4",clock:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2",
  plane:"M3 16l7-7L5 3l2-1 8 4 4-4q4-1 3 3l-4 4 4 8-1 2-6-5-7 7-5-5Z",
  air:"M2 20h20M3 12l1 3 16-6q4-2 0-4l-6 2-8-4-2 1 6 5-5 2-3-1z",
  tow:"M10 14l4-4M7 11 4 14a4 4 0 0 0 6 6l3-3M11 7l3-3a4 4 0 0 1 6 6l-3 3",
  people:"M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21v-2q0-4 5-4h5q5 0 5 4v2M17 4q6 4 0 8m2 3q3 1 3 5",
  download:"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  edit:"M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4",eye:"M2 12Q12-4 22 12 12 28 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  book:"M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
document.querySelectorAll("[data-i],[data-icon]").forEach(el=>el.insertAdjacentHTML("afterbegin",icon(el.dataset.i||el.dataset.icon)));
const esc=x=>String(x??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const now=()=>new Date().toLocaleString("sv-SE",{timeZone:"Europe/Stockholm"});
const today=()=>now().slice(0,10), clock=()=>now().slice(11,16);
const themeButtons=document.querySelectorAll("[data-theme-switch]");
function setTheme(sun){
  document.documentElement.classList.toggle("sunlight",sun);
  for(const button of themeButtons){
    button.innerHTML=icon(sun?"moon":"sun")+(sun?"Mörkt läge":"Solläge");
    button.title=sun?"Byt till mörkt läge":"Byt till hög kontrast i solljus";
  }
}
let preferSun=false;
try{preferSun=localStorage.getItem("journal.theme")==="sun"}catch{}
setTheme(preferSun);
for(const button of themeButtons)button.onclick=()=>{
  const sun=!document.documentElement.classList.contains("sunlight");
  setTheme(sun);
  try{localStorage.setItem("journal.theme",sun?"sun":"dark")}catch{}
};
let minuteTimer,pilotTimer;
const wideScreen=matchMedia("(min-width:1051px)");
function tick(){
  clearTimeout(minuteTimer);
  if(document.hidden||$("journal").hidden||!wideScreen.matches)return;
  $("clock").textContent=clock();
  minuteTimer=setTimeout(tick,60030-Date.now()%60000);
}
wideScreen.addEventListener("change",tick);
const samples=new Map();
const sampleDay=emptyDay();
sampleDay.flights=[
["Alva Berg","SE-EXA","ASK 21","611-DK","10:04","10:13","10:36"],
["Olle Lind","SE-EXB","LS4","F","10:24","10:35","11:18"],
["Nora Strand","SE-EXA","ASK 21","PROV","10:48","10:57","11:09"],
["Kim Holm","SE-EXC","Discus","F","11:13","11:24",""],
["Elin Gran","SE-EXA","ASK 21","610-EK","11:36","",""]
].map(([pilot,plane,model,type,start,towEnd,end],i)=>({id:String(i),pilot,member:String(1001+i),plane,model,type,start,towEnd,end,tow:"SE-DEMO",height:towEnd?"650":""}));
for(const [i,f] of sampleDay.flights.entries()){
  if(offersInstructor(f.type))f.instructorName=i===2?"Ida Lund":"Sam Alm";
  f.tow=i===2||i===3?"SE-TOW":"SE-DEMO";
  f.towPilotName=i===1||i===3?"Bo Ek":"Alex Sjö";
  if(!f.end && f.start>clock()){ f.start=clock();f.towEnd=""; }
}
sampleDay.flights.push({id:"queue",pilot:"Elliot Vik",plane:"SE-EXD",type:"F",start:"",tow:"",end:"",towEnd:""});
samples.set(today(),sampleDay);
let demo=new URLSearchParams(location.search).has("demo"), date=today(),day=emptyDay(),filter="all",busy=false,ready=false,task,notice;
const displayDate=()=>new Date(date+"T12:00:00Z").toLocaleDateString("sv-SE",{day:"numeric",month:"long",year:"numeric",timeZone:"Europe/Stockholm"});
let currentClub="",editor="",refreshing=false;
const url=()=>"/api/v1/journal/"+date+"?club="+encodeURIComponent(currentClub);
function toast(message){
  clearTimeout(notice);$("toast").hidden=false;$("toast").textContent=message;
  notice=setTimeout(()=>$("toast").hidden=true,2900);
}
function lock(value){
  busy=value;
  $("finishDay").disabled=value||!canChange()||Boolean(closingBlocker(day));
  for(const id of ["prev","date","next","today","demo","change","save","close","cancel","emptyAction"])$(id).disabled=value;
  for(const id of ["staff","export","add","summaryCSV"])$(id).disabled=value||!ready;
}
async function load(newDate){
  if(busy||!newDate||newDate<"1900-01-01"||newDate>"2099-12-31")return;
  date=newDate;ready=false;lock(true);
  $("date").value=date;$("dateText").textContent=displayDate();
  $("demo").innerHTML=icon("eye")+(demo?"Till journalen":"Prova med exempel");
  $("sample").hidden=!demo;$("alert").hidden=true;
  $("mode").textContent=demo?"Exempeldata":editor?"Segelflygledare":"Läsvy · Uppdateras automatiskt";
  $("search").value="";filter="all";day=emptyDay();render();
  try{
    if(demo)day=structuredClone(samples.get(date)||emptyDay());
    else{
      const response=await fetch(url());
      if(!response.ok)throw Error();
      day=await response.json();
    }
    ready=true;
  }catch{
    $("alert").textContent="Journalen kunde inte hämtas. Kontrollera att servern körs.";
    $("alert").hidden=false;
  }finally{lock(false);render();tick();schedulePilot()}
}
async function persist(next){
  if(!canChange())throw Error("Journalen är skrivskyddad.");
  const reason=validate(next);
  if(reason)throw Error(reason);
  if(demo){samples.set(date,structuredClone(next));day=next;return}
  const response=await fetch(url(),{method:"PUT",headers:{"Content-Type":"application/json","X-Journal-Editor":editor},body:JSON.stringify(next)});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||"Kunde inte spara.");
  day=data;
}
function step(n){
  const d=new Date(date+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);load(d.toISOString().slice(0,10));
}
$("date").onchange=e=>{if(e.target.validity.valid&&e.target.value)load(e.target.value);else e.target.value=date};
$("prev").onclick=()=>step(-1);$("next").onclick=()=>step(1);$("today").onclick=()=>load(today());
$("demo").onclick=()=>{demo=!demo;history.replaceState(null,"",demo?"/?demo":"/");load(today())};
const tabs=[...document.querySelectorAll("[data-tab]")];
tabs.forEach(b=>b.onclick=()=>{filter=b.dataset.tab;render()});
$("search").oninput=render;
const fmt=m=>Math.floor(m/60)+" h "+String(m%60).padStart(2,"0")+" min";
const sum=k=>day.flights.reduce((a,f)=>a+(duration(f.start,f[k])||0),0);
const compare=(a,b)=>(a.start||"99:99").localeCompare(b.start||"99:99");
const labels={waiting:"Väntar",flying:"I luften",done:"Landad"};
const stateIcons={waiting:"clock",flying:"air",done:"check"};
function startCell(f){
  const tow=f.tow?`<small>Bogsering · ${esc(f.tow)}</small>`:"";
  if(f.start)return `<b>${f.start}</b>${tow}`;
  if(!editor)return "Väntar"+tow;
  return f.tow
    ? `<button class="primary" data-act="start">Registrera start</button>${tow}`
    : '<button class="land" data-act="tow">Välj bogserflygplan</button>';
}
function landingCell(f,key){
  const tow=key==="towEnd";
  if(!f.start || (tow&&!f.tow))return "–";
  if(f[key]) return `<b>${f[key]}</b>`+(tow?`<small>${duration(f.start,f[key])} min</small>`:"");
  if(!editor)return "I luften";
  const name=tow?"bogserflygplan "+f.tow:"segelflygplan "+f.plane;
  return `<button class="land" data-act="${key}" aria-label="Registrera landning för ${esc(name)}">Registrera landning</button>`;
}
function renderTowing(){
  const stats=towingSummary(day.flights);
  $("towInfo").textContent=stats.completed+" avslutade · "+fmt(stats.minutes);
  $("towDescription").textContent=displayDate()+" · Hela dagens bogsertid per pilot och flygplan, från start till bogserflygplanets landning.";
  $("towTable").hidden=!stats.completed;
  $("towCSV").disabled=!stats.completed;
  $("towRows").innerHTML=stats.rows.map(row=>`<tr>
    <td data-label="Bogserpilot"><b>${esc(row.pilot)}</b></td>
    <td data-label="Bogserflygplan">${esc(row.plane)}</td>
    <td data-label="Bogseringar">${row.count}</td>
    <td data-label="Sammanlagd tid">${fmt(row.minutes)}</td>
  </tr>`).join("");
  const note=[];
  if(!stats.completed)note.push("Inga avslutade bogseringar.");
  if(stats.pending)note.push(`Pågående bogseringar som inte räknats med: ${stats.pending}.`);
  if(stats.unnamed)note.push(`Utan angiven bogserpilot: ${stats.unnamed}. Komplettera via pilotens namn i flyglistan.`);
  $("towNote").textContent=note.join(" ");
}
function renderLessons(){
  const stats=instructorSummary(day.flights);
  $("lessonInfo").textContent=stats.completed+" avslutade · "+fmt(stats.minutes);
  $("lessonDescription").textContent=displayDate()+" · Flygtid från start till segelflygplanets landning. EK-skolning räknas till ansvarig lärare även när eleven flyger ensam.";
  $("lessonTable").hidden=!stats.completed;
  $("lessonCSV").disabled=!stats.completed;
  const people=new Map();
  for(const row of stats.rows){
    const key=row.pilot.toLocaleLowerCase("sv-SE");
    if(!people.has(key))people.set(key,[]);
    people.get(key).push(row);
  }
  const lines=[];
  for(const rows of people.values()){
    const name=esc(rows[0].pilot);
    for(const row of rows){
      lines.push(`<tr>
        <td data-label="Lärare"><b>${name}</b></td>
        <td data-label="Typ av flygning">${esc(row.type)}<small>${esc(types[row.type])}</small></td>
        <td data-label="Flygplan">${esc(row.plane)}</td>
        <td data-label="Flygningar">${row.count}</td>
        <td data-label="Flygtid">${fmt(row.minutes)}</td>
      </tr>`);
    }
    if(rows.length>1){
      const count=rows.reduce((n,r)=>n+r.count,0);
      const time=rows.reduce((n,r)=>n+r.minutes,0);
      lines.push(`<tr class="subtotal"><td colspan="3" data-label="Lärare">${name} totalt</td>
        <td data-label="Flygningar">${count}</td><td data-label="Flygtid">${fmt(time)}</td></tr>`);
    }
  }
  $("lessonRows").innerHTML=lines.join("");
  const note=[];
  if(!stats.completed)note.push("Inga avslutade lärarflygningar.");
  if(stats.pending)note.push(`Pågående flygningar utanför summeringen: ${stats.pending}.`);
  if(stats.unnamed)note.push(`Utan angiven lärare: ${stats.unnamed}. Komplettera via pilotens namn i flyglistan.`);
  $("lessonNote").textContent=note.join(" ");
}
function canChange(){return Boolean(editor&&ready&&!day.closedAt)}
function renderClosure(){
  const closed=Boolean(day.closedAt);
  $("closedNotice").hidden=!closed;
  $("closedNotice").textContent=closed?"Dagen är avslutad och låst · "+new Date(day.closedAt).toLocaleString("sv-SE",{timeZone:"Europe/Stockholm",dateStyle:"medium",timeStyle:"short"})+" · Journalen kan läsas och exporteras.":"";
  $("staff").hidden=$("add").hidden=$("save").hidden=!canChange();
  $("cancel").textContent=canChange()?"Avbryt":"Stäng";
  $("journal").classList.toggle("viewer",!canChange());
  $("dayControls").hidden=!canChange()||!day.flights.length;
  const blocker=closingBlocker(day);
  $("dayHint").textContent=blocker||"Alla flygplan har landat. Kontrollera journalen innan du låser dagen.";
  $("finishDay").disabled=busy||!canChange()||!!blocker;
}
$("finishDay").onclick=()=>{
  if(!canChange()||busy||closingBlocker(day))return;
  const scope=demo?"Exempelläge · ":"";
  modal("Avsluta dag?",`<p class="wide"><b>${scope}${esc($("activeClub").textContent)} · ${displayDate()}</b></p>
  <p class="wide">${day.flights.length} flygningar · ${fmt(sum("end"))} flygtid · ${fmt(sum("towEnd"))} bogsertid</p>
  <p class="wide">Alla flygningar och funktionärer för dagen låses. Du kan fortfarande läsa och exportera journalen. ${demo?"Detta gäller bara exemplet.":"Låsningen går inte att ångra."}</p>`,
  "Avsluta och lås dagen",closeDay);
};
async function closeDay(){
  if(demo){
    day={...day,closedAt:new Date().toISOString()};
    samples.set(date,structuredClone(day));
  }else{
    const response=await fetch(url(),{method:"POST",headers:{"Content-Type":"application/json","X-Journal-Editor":editor},body:JSON.stringify({action:"close",revision:day.revision})});
    const result=await response.json();
    if(!response.ok||!result.closedAt)throw Error(result.error||"Kunde inte låsa dagen. Ladda om sidan.");
    day=result;
  }
  $("dialog").close();
  $("alert").hidden=true;
  render();
  $("closedNotice").scrollIntoView({block:"center"});
}
function render(){
  renderClosure();
  renderTowing();
  renderLessons();
  const q=$("search").value.trim().toLowerCase();
  const flights=day.flights.filter(f=>(filter==="all"||filter===phase(f))&&
    [f.pilot,f.member,f.plane,f.tow,f.model].join(" ").toLowerCase().includes(q)).sort((a,b)=>compare(b,a));
  tabs.forEach(b=>b.setAttribute("aria-pressed",b.dataset.tab===filter));
  $("count").textContent=day.flights.length;
  $("air").textContent=day.flights.filter(f=>phase(f)==="flying").length;
  $("total").textContent=fmt(sum("end"));$("towTotal").textContent=fmt(sum("towEnd"));
  $("result").textContent=`Visar ${flights.length} av ${day.flights.length} flygningar`;
  $("team").innerHTML=Object.entries(day.team).filter(([,v])=>v).map(([k,v])=>`<span><b>${staff[k]}</b> ${esc(v)}</span>`).join("");
  $("team").hidden=!$("team").childElementCount;
  $("rows").innerHTML=flights.map(f=>{
    const state=phase(f);
    return `<tr data-id="${esc(f.id)}">
      <td><button class="name" data-act="edit">${esc(f.pilot)}</button>${f.member?`<small>Medlem ${esc(f.member)}</small>`:""}</td>
      <td data-label="Flygplan"><b>${esc(f.plane)}</b><small>${esc(f.model)}</small></td>
      <td data-label="Flygning" title="${types[f.type]}"><span class="flightCode ${offersInstructor(f.type)?"training":""}">${esc(f.type)}</span></td>
      <td data-label="Start">${startCell(f)}</td>
      <td data-label="Landning bogserflygplan">${landingCell(f,"towEnd")}</td>
      <td data-label="Landning segelflygplan">${landingCell(f,"end")}</td>
      <td data-label="Flygtid">${f.end?duration(f.start,f.end)+" min":"–"}</td>
      <td><span class="status ${state==="flying"?"live":state}">${icon(stateIcons[state])}${labels[state]}</span></td>
      <td><div><button class="edit" aria-label="Redigera ${esc(f.pilot)}" data-act="edit">${icon("edit")}</button></div></td>
    </tr>`;
  }).join("");
  $("empty").hidden=flights.length>0;
  const none=!day.flights.length;
  $("empty").querySelector("h3").textContent=!ready?"Journalen är inte inläst":none?"Inga flygningar registrerade":"Inga matchande flygningar";
  $("empty").querySelector("p").textContent=!ready?"":none?"Registrera en flygning och välj bogserflygplan inför start.":"Prova ett annat sökord eller visa alla flygningar.";
  $("emptyAction").innerHTML=!ready?"Försök igen":none?icon("plus")+"Registrera flygning":"Rensa filter";
  $("emptyAction").hidden=ready&&none&&!editor;
  if(!editor&&ready&&none)$("empty").querySelector("p").textContent="Här visas dagens flygningar när de registreras.";
  if(!canChange())$("rows").querySelectorAll(".edit").forEach(button=>button.remove());
  $("emptyAction").onclick=()=>{if(!ready)load(date);else if(none)edit();else{$("search").value="";filter="all";render()}};
}

function field(k,data={},opts={}){
  const value=esc(data[k]),label=fields[k]||staff[k],required=opts.required?" required":"";
  const attrs=`name="${k}" maxlength="100" value="${value}"`+required;
  let input=`<input ${attrs} placeholder="${opts.hint||""}">`;
  if(opts.time) input=`<span class="time"><input type="time" ${attrs}><button type="button" data-now="${k}">Nu</button></span>`;
  if(k==="height")input=`<input type="number" step="1" min="0" max="99999" ${attrs}>`;
  if(k==="notes")input=`<textarea maxlength="1000" name="notes" placeholder="Exempelvis annan befälhavare, kvitto eller motivering">${value}</textarea>`;
  if(k==="type")input=`<span class="pick"><select name="type" required>${Object.entries(types).map(([v,t])=>`<option value="${v}" ${data.type===v?"selected":""}>${v} · ${t}</option>`).join("")}</select><i>${icon("down")}</i></span>`;
  return `<label class="${opts.wide?"wide":""} ${opts.time?"timefield":""}">${label}${required?" *":""}${input}</label>`;
}
function instructorField(f={}){
  const names=instructorNames(day);
  const selected=(f.instructorName||"").trim().replace(/\s+/gu," ").toLocaleLowerCase("sv-SE");
  const options=names.map(name=>`<option value="${esc(name)}" ${name.toLocaleLowerCase("sv-SE")===selected?"selected":""}>${esc(name)}</option>`).join("");
  return `<div class="wide" data-instructor hidden>
    <label ${names.length?"":"hidden"}>Lärare (valfritt)
      <span class="pick"><select data-teacher-choice>
        <option value="">Välj lärare</option>${options}<option value=":new">Ange annan lärare</option>
      </select><i>${icon("down")}</i></span>
    </label>
    <label data-teacher-entry hidden>${names.length?"Lärarens namn":"Lärare (valfritt)"}
      <input maxlength="100" placeholder="För- och efternamn" autocomplete="off">
    </label>
  </div>`;
}
function setupInstructor(){
  const section=$("inputs").querySelector("[data-instructor]");
  if(!section)return;
  const type=$("form").elements.namedItem("type");
  const choice=section.querySelector("select");
  const entry=section.querySelector("input");
  function sync(){
    const visible=offersInstructor(type.value);
    const manual=choice.options.length===2||choice.selectedIndex===choice.options.length-1;
    section.hidden=!visible;
    entry.closest("label").hidden=!manual;
    choice.disabled=!visible||choice.options.length===2;
    entry.disabled=!visible||!manual;
    choice.name=manual?"":"instructorName";
    entry.name=manual?"instructorName":"";
  }
  type.onchange=sync;
  choice.onchange=()=>{sync();if(!entry.disabled)entry.focus()};
  sync();
}
function modal(title,html,button,handler){
  $("modalHeading").textContent=title;
  $("inputs").innerHTML=html;
  setupInstructor();
  $("error").textContent="";$("save").textContent=button;
  task=handler;
  if(!$("dialog").open)$("dialog").showModal();
  $("dialog").scrollTop=0;
  $("inputs").querySelector("input")?.focus({preventScroll:true});
}
$("close").onclick=$("cancel").onclick=()=>{if(!busy)$("dialog").close()};
$("dialog").oncancel=e=>{if(busy)e.preventDefault()};
$("inputs").onclick=e=>{
  const k=e.target.dataset.now;
  if(k)$("form").elements.namedItem(k).value=clock();
};
$("form").onsubmit=async e=>{
  e.preventDefault();if(busy||!canChange())return;
  const data=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]));
  const next=structuredClone(day);
  
  $("error").textContent="";lock(true);
  try{
    if(task===closeDay){await closeDay();return}
    const title=task(next,data);
    await persist(next);
    $("alert").hidden=true;
    $("dialog").close();filter="all";$("search").value="";render();toast(title);
  }catch(err){
    $("error").textContent=err instanceof TypeError?"Ingen kontakt med servern. Uppgifterna har inte sparats.":err.message;
  }finally{lock(false)}
};
$("staff").onclick=()=>modal("Dagens funktionärer",`<p class="wide">${displayDate()}</p>`+Object.keys(staff).map(k=>field(k,day.team)).join(""),"Spara",(next,data)=>{next.team=data;return "Funktionärerna har sparats"});
function edit(f){
  if(!f){
    const req={wide:true,required:true};
    modal("Registrera flygning",field("pilot",{},req)+field("plane",{},{...req,hint:"SE-…"})+field("type",{},req)+instructorField(),
      "Registrera flygning",(next,data)=>{
        next.flights.push({id:crypto.randomUUID(),...data,plane:data.plane.toUpperCase(),start:"",tow:"",towEnd:"",end:""});
        return "Flygningen är registrerad och väntar på start";
      });
    return;
  }
  const row=f;
  const input=(key,opts)=>field(key,row,opts);
  modal("Redigera flygning",`<p class="wide">${displayDate()} · Svensk tid · * Obligatoriskt</p>
  ${input("pilot",{required:true})}${input("member")}
  ${input("plane",{required:true,hint:"SE-…"})}${input("model",{hint:"T.ex. ASK 21"})}
  ${input("type",{required:true})}${input("start",{time:true})}${instructorField(f)}
  <h3>Bogsering</h3>${input("tow",{hint:"SE-…"})}${input("towMember")}${towPilotField(f)}
  ${input("towEnd",{time:true})}${input("height")}
  <h3>Landning och övrigt</h3>${input("end",{time:true,wide:true})}
  ${input("teacher")}${input("signature")}${input("notes",{wide:true})}
  ${f?'<button type="button" class="danger" id="remove">Ta bort flygning</button>':""}`,
  "Spara ändringar",(next,data)=>{
    if(!offersInstructor(data.type))data.instructorName="";
    for(const k of ["plane","tow"])data[k]=data[k].toUpperCase();
    Object.assign(next.flights.find(x=>x.id===f.id),data);
    return "Flygningen har sparats";
  });
  $("remove").onclick=()=>modal("Ta bort flygning?",`<p class="wide">${esc(f.pilot)} · ${esc(f.plane)} · ${f.start||"Väntar"}. Flygningen tas bort ur journalen för ${displayDate()}.</p>`,
    "Ta bort",(next)=>{next.flights=next.flights.filter(x=>x.id!==f.id);return "Flygningen har tagits bort"});
}
function towPilotField(f){
  const names=[...new Set(day.flights.map(row=>row.towPilotName).filter(Boolean))];
  const options=names.map(name=>`<option value="${esc(name)}"></option>`).join("");
  return `<label class="wide">Bogserpilotens namn (valfritt)
    <input name="towPilotName" list="towPilots" autocomplete="off" maxlength="100" value="${esc(f.towPilotName)}" placeholder="För- och efternamn">
    </label><datalist id="towPilots">${options}</datalist>`;
}
function chooseTow(f){
  const choices=[...new Set(day.flights.map(row=>row.tow).filter(Boolean))];
  const options=choices.map(v=>`<option value="${esc(v)}"></option>`).join("");
  modal("Välj bogserflygplan",
    `<p class="wide">${esc(f.pilot)} · ${esc(f.plane)}</p>
    <label class="wide">Bogserflygplanets registrering
    <input required name="tow" autocomplete="off" maxlength="100" placeholder="SE-…" list="aircraft"></label>
    <datalist id="aircraft">${options}</datalist>${towPilotField(f)}`,
    "Välj bogserflygplan",(next,data)=>{
      if(!data.tow)throw Error("Ange en registrering.");
      Object.assign(next.flights.find(x=>x.id===f.id),{tow:data.tow.toUpperCase(),towPilotName:data.towPilotName});
      return "Bogserflygplan valt. Redo att registrera start.";
    });
}
async function stampFlight(f,key,stamp,button){
  const next=structuredClone(day);
  const target=next.flights.find(x=>x.id===f.id);
  const message={start:"Start",towEnd:"Bogserflygplan landat",end:"Segelflygplan landat"}[key];
  lock(true);button.disabled=true;
  try{
    const time=recordTime(target,key,stamp,date);
    await persist(next);
    $("alert").hidden=true;
    render();
    toast(`${message} · ${key==="towEnd"?f.tow:f.plane} · ${time}`);
  }catch(err){
    const reason=err instanceof TypeError?"Ingen kontakt med servern. Kontrollera journalen innan du försöker igen.":err.message;
    $("alert").textContent=reason;
    $("alert").hidden=false;
    toast(reason);
  }finally{lock(false);button.disabled=false}
}
$("add").onclick=()=>edit();
$("rows").onclick=e=>{
  const stamp=now();
  const b=e.target.closest("button");if(!b||busy||!ready)return;
  const f=day.flights.find(x=>x.id===b.closest("tr").dataset.id);
  if(!f)return;
  if(!canChange())return inspectFlight(f);
  if(b.dataset.act==="edit")edit(f);
  else if(b.dataset.act==="tow")chooseTow(f);
  else stampFlight(f,b.dataset.act,stamp,b);
};
function inspectFlight(f){
  const info={...f};
  info.type=f.type+" · "+types[f.type];
  const lines=Object.entries(fields).filter(([k])=>info[k]).map(([k,label])=>
    `<div class="detail"><strong>${esc(label)}</strong><span>${esc(info[k])}</span></div>`).join("");
  modal("Flygning · "+f.plane,lines,"",null);
}
$("summaryCSV").onclick=()=>{
  const header=[$("activeClub").textContent,date];
  const rows=[["Flygklubb","Datum","Flygningar","Väntar","I luften","Landade","Flygtid (min)","Bogsertid (min)"],
    [...header,day.flights.length,...["waiting","flying","done"].map(p=>day.flights.filter(f=>phase(f)===p).length),sum("end"),sum("towEnd")]];
  rows.push([],["Bogserpilot","Bogserflygplan","Antal","Bogsertid (min)"]);
  for(const r of towingSummary(day.flights).rows)rows.push([r.pilot,r.plane,r.count,r.minutes]);
  rows.push([],["Lärare","Typ","Flygplan","Antal","Flygtid (min)"]);
  for(const r of instructorSummary(day.flights).rows)rows.push([r.pilot,r.type,r.plane,r.count,r.minutes]);
  downloadCSV(rows,"Dagssummering");
};
$("export").onclick=()=>{
  if(!editor)return;
  const keys=Object.keys(fields),roles=Object.keys(staff);
  const rows=[["Flygklubb","Datum",...Object.values(fields),"Bogsertid (min)","Flygtid (min)",...Object.values(staff)]];
  for(const f of [...day.flights].sort(compare))rows.push([$("activeClub").textContent,date,...keys.map(k=>f[k]),duration(f.start,f.towEnd),duration(f.start,f.end),...roles.map(k=>day.team[k])]);
  downloadCSV(rows,"Flygjournal");
};
$("towCSV").onclick=()=>{
  const stats=towingSummary(day.flights);
  const rows=[["Flygklubb","Datum","Bogserpilot","Bogserflygplan","Antal bogseringar","Bogsertid (min)"]];
  for(const row of stats.rows)rows.push([$("activeClub").textContent,date,row.pilot,row.plane,row.count,row.minutes]);
  downloadCSV(rows,"Bogseringar");
};
$("lessonCSV").onclick=()=>{
  const stats=instructorSummary(day.flights);
  const rows=[["Flygklubb","Datum","Lärare","Kod","Typ av flygning","Flygplan","Antal flygningar","Flygtid (min)"]];
  for(const row of stats.rows)rows.push([$("activeClub").textContent,date,row.pilot,row.type,types[row.type],row.plane,row.count,row.minutes]);
  downloadCSV(rows,"Lärarflygningar");
};
function downloadCSV(rows,title){
  const cell=v=>{
    let s=String(v??"");if(/^[\s]*[=+@-]/.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  const csv="\uFEFF"+rows.map(r=>r.map(cell).join(";")).join("\r\n");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  a.download=(demo?"Exempel-":"")+title+"-"+date+".csv";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
const club=$("club"), customName=$("clubName"), enter=$("enter");
const known=new Map([["ssfk","Stockholms Segelflygklubb"]]);
function addChoice(name){
  if(typeof name!=="string")return;
  const key=clubKey(name);
  if(!key||known.has(key))return;
  known.set(key,name);
  club.add(new Option(name,"club:"+key),club.options.length-1);
}
try{
  const saved=JSON.parse(localStorage.getItem("journal.clubs")||"[]");
  if(Array.isArray(saved))saved.forEach(addChoice);
}catch{}
let requestNumber=0,setupPassword=false,loggingIn=false;
const leaderURL=key=>"/api/v1/leader?club="+encodeURIComponent(key);
const chosenRole=()=>enter.querySelector("input[name=role]:checked")?.value;
function selection(){
  const custom=club.value==="new";
  $("custom").hidden=!custom;
  customName.disabled=!custom;
  customName.required=custom;
  const name=custom?customName.value.trim().replace(/\s+/gu," "):club.value?club.selectedOptions[0].text:"";
  const key=clubKey(name);
  $("roles").disabled=!key||loggingIn;
  $("continue").disabled=!key||!chosenRole()||loggingIn;
  $("continue").textContent=demo?"Öppna exempeljournalen":"Öppna flygjournalen";
  return {key,name};
}
function resetAccess(){
  requestNumber++;
  $("password").value=$("repeat").value="";
  $("password").disabled=$("repeat").disabled=true;
  $("passwordBox").hidden=$("repeatBox").hidden=$("entryError").hidden=true;
  $("roleHint").textContent="Piloter kan läsa journalen. Segelflygledare kan även göra ändringar.";
  setupPassword=false;
}
function resetClub(){
  resetAccess();
  enter.querySelectorAll("input[name=role]").forEach(r=>r.checked=false);
  selection();
}
club.onchange=()=>{resetClub();if(club.value==="new")customName.focus()};
customName.oninput=resetClub;
function entryError(message){
  $("entryError").textContent=message;
  $("entryError").hidden=false;
}
async function authResponse(response){
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(payload.error||"Kunde inte kontrollera behörigheten.");
  return payload;
}
$("roles").onchange=async()=>{
  resetAccess();
  const {key}=selection();
  if(chosenRole()!=="Segelflygledare"){
    $("roleHint").textContent="Du kan läsa journalen och ladda ner dagens summering.";
    return;
  }
  const seq=requestNumber;
  $("passwordBox").hidden=false;
  $("passwordLabel").textContent="Lösenord för segelflygledare";
  $("continue").disabled=true;
  $("roleHint").textContent="Kontrollerar klubbens inställningar…";
  try{
    const result=await authResponse(await fetch(leaderURL(key)));
    if(seq!==requestNumber)return;
    if(typeof result.setup!=="boolean")throw Error("Kunde inte läsa klubbens inställningar.");
    setupPassword=result.setup;
    const pass=$("password");
    $("passwordLabel").textContent=setupPassword?"Skapa lösenord för segelflygledare":"Lösenord för segelflygledare";
    pass.autocomplete=setupPassword?"new-password":"current-password";
    pass.minLength=setupPassword?12:1;
    pass.disabled=false;pass.required=true;
    $("repeatBox").hidden=$("repeat").disabled=!setupPassword;
    $("repeat").required=setupPassword;
    $("roleHint").textContent=setupPassword?"Du är först som segelflygledare här. Välj ett unikt lösenord för klubben med minst 12 tecken.":"Du får tillgång till hela journalen och kan redigera flygningarna.";
    $("continue").disabled=false;
    $("continue").textContent=setupPassword?"Skapa lösenord och öppna":"Öppna flygjournalen";
    pass.focus();
  }catch(err){
    if(seq!==requestNumber)return;
    $("roleHint").textContent="Du kan fortfarande välja Pilot för att läsa journalen.";
    entryError(err.message);
  }
};
async function unlock(key){
  const pass=$("password").value;
  if(setupPassword&&pass.trim().length<12)throw Error("Välj minst 12 tecken.");
  if(setupPassword&&pass!==$("repeat").value)throw Error("Lösenorden stämmer inte överens.");
  const proof=await deriveLeaderProof(pass,key);
  const result=await authResponse(await fetch(leaderURL(key),{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({proof,setup:setupPassword})
  }));
  if(!result.token)throw Error("Inloggningen misslyckades.");
  return result.token;
}
enter.onsubmit=async e=>{
  e.preventDefault();
  if($("continue").disabled||loggingIn||busy)return;
  const {key,name}=selection(),role=chosenRole();
  if(!key||!role)return;
  const isLeader=role==="Segelflygledare";
  $("entryError").hidden=true;
  if(isLeader){
    if($("password").disabled)return;
    loggingIn=true;
    club.disabled=customName.disabled=$("roles").disabled=$("continue").disabled=true;
    $("continue").textContent="Kontrollerar lösenord…";
    try{editor=await unlock(key)}
    catch(err){entryError(err.message);$("password").focus();return}
    finally{
      loggingIn=false;club.disabled=false;selection();
      $("password").value=$("repeat").value="";
    }
  }else editor="";
  for(const id of ["staff","add","export","demo"])$(id).hidden=!isLeader;
  $("summaryCSV").hidden=isLeader;
  $("journal").classList.toggle("viewer",!isLeader);
  $("save").hidden=!isLeader;
  $("cancel").textContent=isLeader?"Avbryt":"Stäng";
  $("inputs").replaceChildren();
  requestNumber++;
  if(!known.has(key)){
    addChoice(name);
    try{localStorage.setItem("journal.clubs",JSON.stringify([...known.values()].slice(1)))}catch{}
  }
  currentClub=key;
  club.value=key==="ssfk"?key:"club:"+key;
  $("activeClub").textContent=known.get(key);
  $("activeRole").textContent=role;
  document.title="Flygjournal · "+known.get(key);
  $("welcome").hidden=true;
  $("journal").hidden=false;
  window.scrollTo(0,0);
  load(today());
};
$("change").onclick=()=>{
  if(busy)return;
  if(editor)fetch(leaderURL(currentClub),{method:"DELETE",headers:{"X-Journal-Editor":editor},keepalive:true}).catch(()=>{});
  editor="";resetAccess();$("inputs").replaceChildren();
  $("journal").hidden=true;
  clearTimeout(minuteTimer);clearTimeout(pilotTimer);
  $("towing").open=false;
  $("lessons").open=false;
  $("welcome").hidden=false;
  $("toast").hidden=true;
  document.title="Flygjournal · Välj flygklubb";
  ready=false;day=emptyDay();currentClub="";
  samples.clear();samples.set(today(),sampleDay);
  enter.querySelectorAll("input[name=role]").forEach(r=>r.checked=false);
  customName.value="";
  selection();
  window.scrollTo(0,0);
  club.focus({preventScroll:true});
};
enter.reset();
resetClub();
async function refreshPilot(){
  if(editor||demo||day.closedAt||!ready||busy||refreshing||$("journal").hidden||document.hidden)return;
  const path=url(),seq=requestNumber;
  refreshing=true;
  try{
    const response=await fetch(path+"&since="+day.revision);
    if(!response.ok)throw Error();
    const update=response.status===204?null:await response.json();
    if(document.hidden||editor||busy||!ready||seq!==requestNumber||path!==url())return;
    if(update&&update.revision!==day.revision){day=update;render()}
    const status=day.closedAt?"Läsvy · Dagen avslutad":"Läsvy · Uppdaterad "+clock();
    if($("mode").textContent!==status)$("mode").textContent=status;
  }catch{
    if(seq===requestNumber&&!editor)$("mode").textContent="Läsvy · Kunde inte uppdatera";
  }finally{refreshing=false;schedulePilot()}
}
function schedulePilot(){
  clearTimeout(pilotTimer);
  if(editor||demo||day.closedAt||!ready||document.hidden||$("journal").hidden)return;
  const active=day.flights.some(f=>!f.end||(f.tow&&!f.towEnd));
  pilotTimer=setTimeout(refreshPilot,active?15000:60000);
}
document.addEventListener("visibilitychange",()=>{
  clearTimeout(pilotTimer);
  tick();
  if(!document.hidden)refreshPilot();
});
