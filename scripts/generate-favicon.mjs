import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const svg = fs.readFileSync(path.join(root, "public/favicon.svg"), "utf8");
const out = path.join(root, "public/favicon.png");

const html = `<!DOCTYPE html>
<html><head><style>*{margin:0;padding:0}body{width:512px;height:512px;background:#FAF8F5;display:flex;align-items:center;justify-content:center}</style></head>
<body>${svg.replace('width="48" height="40"', 'width="280" height="233"')}</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
await page.setContent(html);
await page.screenshot({ path: out, omitBackground: false });
await browser.close();
console.log("wrote", out);
