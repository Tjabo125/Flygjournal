import { createServer } from "node:http";
import { Readable } from "node:stream";
import worker from "../worker/index.js";
import { openDB } from "./db.mjs";
import { loadAssets } from "./assets.mjs";

const DB = openDB();

const server = createServer(async (req, res) => {
  try {
    const options = { method: req.method, headers: req.headers };
    if (req.method !== "GET" && req.method !== "HEAD") {
      options.body = Readable.toWeb(req);
      options.duplex = "half";
    }
    if (!["localhost","127.0.0.1"].includes(req.headers.host?.split(":")[0])) {
      res.writeHead(403).end();
      return;
    }
    const request = new Request("http://" + req.headers.host + req.url, options);
    const response = await worker.fetch(request, {DB, local:true, assets:await loadAssets()});
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error.message);
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { code: "internal_error" } }));
  }
});

server.listen(Number(process.env.PORT ?? 8787), "127.0.0.1", () => {
  console.log("http://127.0.0.1:" + server.address().port + "/");
});
