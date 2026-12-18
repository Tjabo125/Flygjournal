import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function openDB(path) {
  if (!path) {
    const dir = new URL("../data/",import.meta.url);
    mkdirSync(dir,{recursive:true});
    path = fileURLToPath(new URL("journal.sqlite",dir));
  }
  const db = new DatabaseSync(path);
  for(const name of ["0001_journal","0002_leaders","0003_editors"]){
    db.exec(readFileSync(new URL("../drizzle/"+name+".sql", import.meta.url),"utf8"));
  }
  return {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {bind(...values) { return {first: async () => stmt.get(...values)}; }};
    },
    close: () => db.close(),
  };
}
