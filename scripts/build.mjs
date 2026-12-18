import { copyFile, mkdir, writeFile, readFile, cp } from "node:fs/promises";
import { loadAssets } from "./assets.mjs";
const path = name => new URL("../"+name,import.meta.url);
for (const dir of ["dist/server","dist/.openai"]) await mkdir(path(dir),{recursive:true});
await copyFile(path(".openai/hosting.json"),path("dist/.openai/hosting.json"));
await cp(path("drizzle"),path("dist/drizzle"),{recursive:true});
const parts = await Promise.all(["public/model.js","worker/access.js","worker/journal.js","worker/index.js"].map(async file =>
  (await readFile(path(file),"utf8")).replace(/^import .*;$/gm,"").replace("export default {","const worker = {")));
const output = parts.join("\n")+"\nconst assets = "+JSON.stringify(await loadAssets())+";\nexport default { fetch(request,env,ctx){return worker.fetch(request,{DB:env.DB,JOURNAL_OWNER_EMAIL:env.JOURNAL_OWNER_EMAIL,assets},ctx)} };\n";
await writeFile(path("dist/server/index.js"),output);
