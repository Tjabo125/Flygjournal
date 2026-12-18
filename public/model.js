export function clubKey(value) {
  const name = value.normalize("NFC").trim().replace(/\s+/gu," ").toLocaleLowerCase("sv-SE");
  if (!name || name.length>80 || !/[\p{L}\p{N}]/u.test(name)) return "";
  return ["ssfk","stockholms segelflygklubb"].includes(name) ? "ssfk" : name;
}

export const types = {
  F:"Friflygning", "610-EK":"EK-skolning", "611-EK":"EK-skolning",
  "610-DK":"DK-skolning", "611-DK":"DK-skolning", "UTAVA/FUAG":"Fortsättningskurs",
  UTBI:"Utbildning mot flygcertifikat", UTBO:"Övrig utbildning med lärare",
  FTS:"Flygträningsstart", TJA:"Tjänsteflygning", PROV:"Provlektion", ANNAN:"Annan"
};
const lessonTypes = new Set(["610-EK","611-EK","610-DK","611-DK","UTBI","UTBO","PROV"]);
export const offersInstructor = type => lessonTypes.has(type);
export function instructorNames(day) {
  const names = new Map();
  for(const s of [day.team.instructor,...day.flights.map(f=>f.instructorName)]) {
    const name=s?.trim().replace(/\s+/gu," ");
    if(!name)continue;
    const key=name.toLocaleLowerCase("sv-SE");
    if(!names.has(key))names.set(key,name);
  }
  return [...names.values()];
}
export const staff = {leader:"Startledare", supervisor:"Segelflygledare", instructor:"Lärare", towPilot:"Bogserpilot", reserve:"Reservpilot"};
export const fields = {
  member:"Medlemsnummer",pilot:"Pilotens namn",plane:"Flygplanets registrering",model:"Flygplanstyp",type:"Typ av flygning",
  instructorName:"Lärarens namn",teacher:"Lärarens medlemsnummer",signature:"Lärarsignatur",start:"Start",tow:"Bogserplan",towPilotName:"Bogserpilotens namn",towMember:"Bogserpilotens medlemsnummer",
  towEnd:"Bogserplanets landning",end:"Segelflygplanets landning",height:"Bogserhöjd (m)",notes:"Anmärkningar"
};
export const emptyDay = () => ({revision:0, team:{}, flights:[]});
export function closingBlocker(day){
  if(day.closedAt)return "Dagen är avslutad och låst.";
  if(!day.flights.length)return "Det finns inga flygningar att avsluta.";
  if(day.flights.some(f=>!f.start))return "Det finns väntande flygningar. Registrera starten eller ta bort inställda flygningar.";
  if(day.flights.some(f=>!f.end || (f.tow&&!f.towEnd)))return "Registrera alla landningar för både segelflygplan och bogserflygplan först.";
  return "";
}
export function minutes(time) {
  const [h,m] = time.split(":").map(Number);
  return h*60+m;
}
export function duration(start,end) {
  return start && end ? minutes(end)-minutes(start) : null;
}
export function phase(f) {
  return !f.start ? "waiting" : f.end ? "done" : "flying";
}
export function towingSummary(flights) {
  return summarizeFlights(flights,false);
}
export function instructorSummary(flights) {
  return summarizeFlights(flights,true);
}
function summarizeFlights(flights,lessons) {
  const groups=new Map();
  let pending=0, minutes=0, completed=0, unnamed=0;
  for(const f of flights){
    if(!f.start || (lessons?!offersInstructor(f.type):!f.tow?.trim()))continue;
    const end=lessons?f.end:f.towEnd;
    if(!end){pending++;continue}
    const name=(lessons?f.instructorName:f.towPilotName)?.normalize("NFC").trim().replace(/\s+/gu," ")||"";
    const member=(lessons?f.teacher:f.towMember)?.trim()||"";
    const pilot=name||(member?"Medlem "+member:"Ej angiven");
    const plane=(lessons?f.plane:f.tow).toUpperCase().replace(/\s+/gu,"");
    const type=lessons?f.type:"";
    const key=JSON.stringify([name.toLocaleLowerCase("sv-SE"),name?"":member,plane,type]);
    const group=groups.get(key)||{pilot,plane,count:0,minutes:0,...(lessons?{type}:{})};
    const elapsed=duration(f.start,end);
    group.count++;
    group.minutes+=elapsed;
    groups.set(key,group);
    completed++;
    minutes+=elapsed;
    if(!name&&!member)unnamed++;
  }
  const rows=[...groups.values()].sort((a,b)=>a.pilot.localeCompare(b.pilot,"sv",{sensitivity:"accent"})||
    (lessons?a.type.localeCompare(b.type,"sv"):0)||a.plane.localeCompare(b.plane,"sv"));
  return {rows,completed,pending,minutes,unnamed};
}
export function recordTime(f,key,stamp,date) {
  if (!["start","towEnd","end"].includes(key) || f[key]) throw Error("Tiden är redan registrerad.");
  if (date!==stamp.slice(0,10)) throw Error("Direktregistrering gäller idag. För andra datum kan du ange klockslaget via pilotens namn.");
  if (key!=="start"&&!f.start) throw Error("Registrera start först.");
  if (key!=="end"&&!f.tow?.trim()) throw Error("Välj bogserflygplan först.");
  const time=stamp.slice(11,16);
  if (f.start && time<f.start) throw Error("Klockslaget är före registrerad start. Kontrollera starttiden.");
  f[key]=time;
  return time;
}
export function validate(day) {
  if (!day || !Array.isArray(day.flights) || !day.team || typeof day.team !== "object" || Array.isArray(day.team) ||
      !Number.isSafeInteger(day.revision) || day.revision < 0 || day.flights.length > 500) return "Felaktiga journaluppgifter.";
  function valid(obj,keys) {
    return obj && typeof obj === "object" && !Array.isArray(obj) && Object.entries(obj).every(([k,v]) =>
      Object.hasOwn(keys,k) && typeof v === "string" && v.length <= (k === "notes" ? 1000 : 100));
  }
  if (!valid(day.team,staff)) return "Kontrollera dagens funktionärer.";
  const ids = new Set();
  for (const f of day.flights) {
    if (!valid(f,{...fields,id:"id"}) || !f.id || ids.has(f.id)) return "Kontrollera flygningens uppgifter.";
    ids.add(f.id);
    if (!f.pilot?.trim() || !f.plane?.trim() || !Object.hasOwn(types,f.type))
      return "Fyll i pilot, flygplanets registrering och flygningstyp.";
    if (!f.start && (f.end || f.towEnd)) return "Registrera start före landning.";
    if (f.instructorName && !offersInstructor(f.type)) return "Kontrollera lärare och flygningstyp.";
    if (f.tow && f.tow.trim().toUpperCase()===f.plane.trim().toUpperCase()) return "Bogserflygplanet måste ha en annan registrering.";
    for (const k of ["start","end","towEnd"]) {
      if (f[k] && !/^([01]\d|2[0-3]):[0-5]\d$/.test(f[k])) return "Ange klockslag i timmar och minuter.";
      if (f[k] && minutes(f[k]) < minutes(f.start)) return "Landningen får inte vara före starten. Endast flygning samma dag stöds.";
    }
    if (f.height && !/^\d{1,5}$/.test(f.height)) return "Ange bogserhöjden i hela meter.";
    if (!f.tow?.trim() && (f.towEnd || f.towMember || f.towPilotName || f.height)) return "Ange vilket bogserplan som användes.";
  }
  return "";
}
export async function deriveLeaderProof(password,club){
  const encode=value=>new TextEncoder().encode(value);
  const key=await crypto.subtle.importKey("raw",encode(password),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",iterations:600000,
    salt:encode("flygjournal/leader/v1/"+club)},key,256);
  return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,"0")).join("");
}
