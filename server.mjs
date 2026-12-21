import {compileStories} from './tools/stories.mjs';
await compileStories();
import {compileRecipes} from './tools/recipes.mjs';
await compileRecipes();
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const root = process.cwd();
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json','.md':'text/plain; charset=utf-8','.wav':'audio/wav','.flac':'audio/flac','.m4a':'audio/mp4'};
http.createServer(async (req,res) => {
  try {
    let pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(pathname==='/ash_protocol'){res.writeHead(302,{Location:'/ash_protocol/'});return res.end();}
    if(pathname.startsWith('/ash_protocol/'))pathname=pathname.slice('/ash_protocol'.length);
    const publicFile = pathname === '/' || ['/index.html','/material-review.html','/style.css','/expansion.css','/manifest.webmanifest','/sw.js'].includes(pathname) || /^\/(src\/[a-z0-9-]+\.js|qa\/[a-z0-9-]+\.(js|html)|assets\/(?:pixel\/(?:(?:terrain-v1|walls-v1|portraits|classes-v1|classes-v2|units-v3|scenery-v1|doors-v1|nests-v1|killhouse-v1|killhouse-v2|faction-decals-v1|loot-icons-v1|comms-v1|fx-v1|smoke-field-v1)\/)?)?[a-z0-9-]+\.(svg|png|json)|assets\/audio\/(?:sfx|music)\/[a-z0-9-]+\.(?:wav|flac|m4a)|assets\/course\/[a-z0-9-]+(?:\.en)?\.png)$/.test(pathname);
    if (!publicFile) { res.writeHead(404); return res.end('Not found'); }
    const file = path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if (!file.startsWith(root+path.sep)) { res.writeHead(403); return res.end(); }
    const body=await readFile(file); res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'}); res.end(body);
  } catch {res.writeHead(404);res.end('Not found');}
// 5174 since 2026-09-29: the user runs several projects at once and 5173 is usually taken by another dev server.
// 3.206.3: PORT overrides it, so a checkout's own tools (qa/render-snapshots.mjs) can serve that checkout beside it.
}).listen(Number(process.env.PORT)||5174,'0.0.0.0',()=>console.log(`ASH PROTOCOL ready at http://localhost:${Number(process.env.PORT)||5174}`));
