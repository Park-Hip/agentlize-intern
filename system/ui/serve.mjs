import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

async function resolveFile(pathname) {
  const decoded = decodeURIComponent(pathname);
  const candidate = normalize(join(ROOT, decoded));
  if (candidate !== ROOT && !candidate.startsWith(ROOT + sep)) return null;
  const info = await stat(candidate).catch(() => null);
  if (!info) return null;
  if (info.isDirectory()) {
    const index = join(candidate, "index.html");
    return (await stat(index).catch(() => null)) ? index : null;
  }
  return candidate;
}

async function handle(request, response) {
  const url = new URL(request.url, "http://localhost");
  if (url.pathname === "/") {
    response.writeHead(302, { Location: "/ui/" });
    response.end();
    return;
  }
  if (url.pathname === "/ui") {
    response.writeHead(301, { Location: "/ui/" });
    response.end();
    return;
  }
  const file = await resolveFile(url.pathname).catch(() => null);
  if (!file) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Không tìm thấy");
    return;
  }
  const body = await readFile(file);
  response.writeHead(200, {
    "Content-Type": TYPES[extname(file)] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  response.end(request.method === "HEAD" ? undefined : body);
}

export function startServer(port = 8000, host = "127.0.0.1") {
  return new Promise((done, fail) => {
    const server = createServer((request, response) => {
      handle(request, response).catch(() => {
        response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        response.end("Lỗi máy chủ");
      });
    });
    server.once("error", fail);
    server.listen(port, host, () => {
      const { port: actual } = server.address();
      done({ server, port: actual, url: `http://127.0.0.1:${actual}/ui/` });
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || process.argv[2] || 8000);
  const { port: actual } = await startServer(port);
  console.log(`Mở http://localhost:${actual}/ui/ trong trình duyệt. Nhấn Ctrl+C để dừng.`);
}
