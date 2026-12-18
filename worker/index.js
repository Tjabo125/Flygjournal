import { journal } from "./journal.js";
import { access } from "./access.js";

const healthPath = "/api/v1/health";
const schemaPath = "/openapi.json";

const routes = new Map([
  ["/", {
    summary: "API-information",
    handle: () => ({ name: "Flygjournal", version: "1.1.0", health: healthPath, openapi: schemaPath }),
  }],
  [healthPath, {
    summary: "Kontrollera att API:t svarar",
    handle: () => ({ status: "ok" }),
    schema: {
      type: "object",
      required: ["status"],
      properties: { status: { type: "string", enum: ["ok"] } },
    },
  }],
  [schemaPath, { summary: "Hämta OpenAPI-specifikationen", handle: specification }],
]);

function specification() {
  const { name: title, version } = routes.get("/").handle();
  const paths = {};
  for (const [path, { summary, schema }] of routes) {
    paths[path] = {
      get: {
        summary,
        responses: {
          200: {
            description: summary,
            content: { "application/json": { schema: schema ?? { type: "object" } } },
          },
        },
      },
      head: { responses: { 200: { description: "Enbart svarshuvuden" } } },
    };
  }
  paths["/api/v1/journal/{date}"] = {
    parameters: [{in:"path",name:"date",required:true,schema:{type:"string",format:"date"}},
      {in:"query",name:"club",schema:{type:"string",default:"ssfk",maxLength:80}}],
    get: {summary:"Läs dagsjournal",responses:{200:{description:"Dagens flygningar och funktionärer"}}},
    post: {summary:"Avsluta dag permanent som segelflygledare",requestBody:{required:true,content:{"application/json":{schema:{type:"object",properties:{action:{const:"close"},revision:{type:"integer"}},required:["action","revision"]}}}},responses:{200:{description:"Dagen låst"},423:{description:"Redan låst"}}},
    put: {summary:"Spara dagsjournal",requestBody:{required:true,content:{"application/json":{schema:{type:"object",required:["revision","team","flights"]}}}},
      responses:{200:{description:"Sparad"},403:{description:"Segelflygledare krävs"},409:{description:"Nyare version finns"},422:{description:"Ogiltiga fält"}}}
  };
  return { openapi: "3.1.0", info: { title, version }, paths };
}

export default {
  async fetch(request, env, ctx) {
    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    };
    function respond(body, status = 200) {
      return new Response(request.method === "HEAD" ? null : JSON.stringify(body), { status, headers });
    }

    const path = new URL(request.url).pathname;
    if(path==="/api/v1/leader")return access(request,env);
    if (path.startsWith("/api/v1/journal/")) return journal(request,env,path.slice("/api/v1/journal/".length));
    if (["GET","HEAD"].includes(request.method) && env?.assets && Object.hasOwn(env.assets,path) &&
        (path !== "/" || !request.headers.get("Accept")?.includes("application/json"))) {
      const [type,body] = env.assets[path];
      return new Response(request.method==="HEAD" ? null : body,{headers:{...headers,"Content-Type":type+"; charset=utf-8",
        "Content-Security-Policy":"default-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'"}});
    }
    const route = routes.get(path);
    if (!route) return respond({ error: { code: "not_found" } }, 404);
    if (request.method !== "GET" && request.method !== "HEAD") {
      headers.Allow = "GET, HEAD";
      return respond({ error: { code: "method_not_allowed" } }, 405);
    }
    try {
      return respond(await route.handle(request, env, ctx));
    } catch (error) {
      console.error("API handler failed", error.name);
      return respond({ error: { code: "internal_error" } }, 500);
    }
  },
};
