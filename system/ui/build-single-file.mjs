import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const ui = fileURLToPath(new URL(".", import.meta.url));
const repo = fileURLToPath(new URL("../../", import.meta.url));
const reportPath = resolve(repo, "system/report/sample-refund-report.json");
const defaultOutPath = resolve(repo, "scratch/demo/cham-agent-demo.html");

function guardScript(text) {
  return text.replace(/<\/script/gi, "<\\/script");
}

export async function singleFileHtml() {
  const report = JSON.parse(await readFile(reportPath, "utf8"));
  const reportTag = `<script>window.__REPORT__ = ${guardScript(JSON.stringify(report))};</script>`;

  const css = await build({
    stdin: { contents: await readFile(resolve(ui, "styles.css"), "utf8"), loader: "css" },
    minify: true,
    write: false,
    loader: { ".woff2": "dataurl", ".woff": "dataurl", ".png": "dataurl", ".svg": "dataurl" },
  });

  const js = await build({
    entryPoints: [resolve(ui, "main.js")],
    bundle: true,
    format: "iife",
    minify: true,
    write: false,
    target: ["chrome100", "safari15"],
    legalComments: "none",
    logLevel: "warning",
  });

  const cssTag = `<style>\n${css.outputFiles[0].text}</style>`;
  const jsTag = `${reportTag}\n  <script>\n${guardScript(js.outputFiles[0].text)}</script>\n`;

  const source = (await readFile(resolve(ui, "index.html"), "utf8")).replace(/\r\n/g, "\n");
  const cssSlots = '<link rel="stylesheet" href="styles.css">';
  const jsSlots = '  <script type="module" src="main.js"></script>\n';

  if (!source.includes(cssSlots) || !source.includes(jsSlots)) {
    throw new Error("index.html không còn chỗ để nhúng CSS hoặc JavaScript");
  }

  return source.replace(cssSlots, () => cssTag).replace(jsSlots, "").replace("</body>", () => `  ${jsTag}</body>`);
}

export async function writeSingleFile(outPath = defaultOutPath) {
  const html = await singleFileHtml();
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, html, "utf8");
  return { path: outPath, bytes: Buffer.byteLength(html) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const outPath = resolve(repo, process.argv[2] ?? "scratch/demo/cham-agent-demo.html");
  const result = await writeSingleFile(outPath);
  console.log(`${result.path} (${Math.round(result.bytes / 1024)} KB)`);
}
