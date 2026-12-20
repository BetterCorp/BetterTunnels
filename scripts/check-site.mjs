import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { get as http } from "node:http";
import { get as https } from "node:https";

const host = "tunnels.betterportal.cloud";
const origin = "https://" + host;
const live = process.argv.includes("--live");
const base = live ? origin : "http://127.0.0.1:" + Number(process.env.PORT || 8080);
const digest = createHash("sha256");

async function get(path, status = 200, hostname = host) {
  const { headers, body, statusCode } = await new Promise((resolve, reject) => {
    const req = (live ? https : http)(base + path, { headers: { Host: hostname } }, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("error", reject);
      res.on("end", () =>
        resolve({ headers: res.headers, statusCode: res.statusCode, body: Buffer.concat(chunks) })
      );
    });
    req.setTimeout(12000, () => req.destroy(new Error("Timed out requesting " + path)));
    req.on("error", reject);
  });
  assert.equal(statusCode, status, path);
  if (hostname === host && status === 200) {
    assert.doesNotMatch(headers["x-robots-tag"] ?? "", /noindex/i, path);
    digest.update(path).update(body);
  }
  return { headers, text: body.toString() };
}

const robots = await get("/robots.txt");
assert.match(robots.headers["content-type"], /text\/plain/);
assert.ok(robots.text.includes("Sitemap: " + origin + "/sitemap.xml"));
assert.doesNotMatch(robots.text, /^Disallow:\s*\//im);
const sitemap = await get("/sitemap.xml");
assert.match(sitemap.headers["content-type"], /xml/);
const urls = [...sitemap.text.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
assert.equal(urls.length, new Set(urls).size);
assert.ok(urls.length >= 17);
const titles = new Set();
const descriptions = new Set();
for (const url of urls) {
  const { pathname } = new URL(url);
  assert.equal(origin + pathname, url);
  const { headers, text } = await get(pathname);
  assert.match(headers["content-type"], /text\/html/);
  assert.ok(text.includes('<link rel="canonical" href="' + url + '">'), url);
  assert.ok(text.includes('<meta property="og:url" content="' + url + '">'), url);
  assert.ok(text.includes('<meta name="robots" content="index,follow,'), url);
  assert.ok(text.includes('<meta name="twitter:card"'));
  const graph = JSON.parse(text.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])["@graph"];
  assert.ok(graph.some((item) => item.url === url));
  if (pathname !== "/") {
    const trail = graph.find((item) => item["@type"] === "BreadcrumbList");
    assert.equal(trail.itemListElement.at(-1).item, url);
  }
  const title = text.match(/<title>(.+?)<\/title>/)[1];
  const description = text.match(/<meta name="description" content="([^"]+)"/)[1];
  titles.add(title);
  descriptions.add(description);
  for (const [, link] of text.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) {
    assert.ok(urls.includes(origin + link), "Link missing from sitemap: " + link);
  }
}
assert.equal(titles.size, urls.length);
assert.equal(descriptions.size, urls.length);
for (const path of ["/favicon.svg", "/apple-touch-icon.png", "/bettertunnels.png", "/inter.woff2"]) {
  const asset = await get(path);
  assert.match(asset.headers["content-type"], /image|font/);
}
for (const path of ["/docs/", "/docs/index.html"]) {
  const alias = await get(path, 308);
  assert.equal(alias.headers.location, origin + "/docs");
}
await get("/docs/no-such-guide", 404);
if (!live) assert.match((await get("/", 200, "localhost")).headers["x-robots-tag"], /noindex/);
console.error(`Checked ${urls.length} canonical pages and site assets on ${base}`);
console.log(digest.digest("hex"));
