import { readFile } from "node:fs/promises";
export async function loadAssets() {
  const files = {"index.html":"text/html","style.css":"text/css","app.js":"text/javascript","model.js":"text/javascript","sky.svg":"image/svg+xml","mark.svg":"image/svg+xml"};
  files["night.svg"]="image/svg+xml";
  return Object.fromEntries(await Promise.all(Object.entries(files).map(async ([name,type]) =>
    [name==="index.html"?"/":"/"+name,[type,await readFile(new URL("../public/"+name,import.meta.url),"utf8")]])));
}
