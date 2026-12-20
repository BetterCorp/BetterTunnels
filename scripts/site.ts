import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { guides } from "../src/plugins/service-tunnels-admin/site/guides.js";
import { pathFor, renderPage } from "../src/plugins/service-tunnels-admin/site/pages.js";

const origin = "https://tunnels.betterportal.cloud";
const production = process.argv.includes("--production");
const output = production ? "dist/production" : "dist/site";
const pages = [
  {
    slug: "landing",
    title: "Share localhost with public HTTPS tunnels",
    summary:
      "Share a local web app, static site or API with a public HTTPS URL. Get the BetterTunnels CLI for macOS, Windows or Linux and start without an account."
  },
  {
    slug: "downloads",
    title: "Download the btunnel CLI",
    summary:
      "Download BetterTunnels for macOS, Windows and Linux on x86-64 or ARM64. Verify the checksum, install btunnel and share a local server."
  },
  {
    slug: "docs",
    title: "Documentation and CLI guides",
    summary:
      "Learn how to install btunnel, share localhost over HTTPS, run multiple services, configure visitor checks and troubleshoot a development tunnel."
  },
  ...guides
].map((page) => ({ ...page, path: pathFor(page.slug) }));

const escape = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const files = new Map<string, { file: string; type: string }>();
function publish(path: string, type: string, file: string) {
  files.set(path, { file, type });
}
mkdirSync(output, { recursive: true });

for (const page of pages) {
  const { slug, path, summary } = page;
  const url = origin + path;
  const title = page.title + " | BetterTunnels";
  const guide = path.startsWith("/docs/");
  const trail = [
    { name: "BetterTunnels", item: origin + "/" },
    ...(guide ? [{ name: "Documentation", item: origin + "/docs" }] : []),
    ...(path !== "/" ? [{ name: page.title, item: url }] : [])
  ];
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": origin + "/#website",
        url: origin + "/",
        name: "BetterTunnels",
        inLanguage: "en"
      },
      {
        "@type": guide ? "TechArticle" : slug === "docs" ? "CollectionPage" : "WebPage",
        url,
        name: title,
        headline: page.title,
        description: summary,
        inLanguage: "en",
        isPartOf: { "@id": origin + "/#website" }
      },
      ...(trail.length > 1
        ? [
            {
              "@type": "BreadcrumbList",
              itemListElement: trail.map((entry, i) => ({
                "@type": "ListItem",
                position: i + 1,
                ...entry
              }))
            }
          ]
        : [])
    ]
  };
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(summary)}">
<meta name="robots" content="${production ? "index,follow,max-image-preview:large" : "noindex,nofollow"}">
<link rel="canonical" href="${escape(url)}">
<meta property="og:site_name" content="BetterTunnels">
<meta property="og:type" content="${guide ? "article" : "website"}">
<meta property="og:url" content="${escape(url)}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(summary)}">
<meta property="og:image" content="${origin}/bettertunnels.png">
<meta property="og:image:width" content="1024">
<meta property="og:image:height" content="1024">
<meta property="og:image:alt" content="BetterTunnels">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${escape(title)}">
<meta name="twitter:description" content="${escape(summary)}">
<meta name="twitter:image" content="${origin}/bettertunnels.png">
<meta name="theme-color" content="#0b6cff">
<link rel="icon" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/inter.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>
<style>body{margin:0}@font-face{font-family:Inter;src:url(/inter.woff2) format("woff2");font-weight:100 900;font-display:swap}</style>
</head><body>${renderPage(slug)}</body></html>`;
  const dir = join(output, path);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "index.html");
  writeFileSync(file, html);
  publish(path, "text/html; charset=utf-8", file);
}

for (const [name, source, type] of [
  ["favicon.svg", "logos/favicon/favicon.svg", "image/svg+xml"],
  ["apple-touch-icon.png", "logos/favicon/apple-touch-icon.png", "image/png"],
  ["bettertunnels.png", "logos/png/bettertunnels-square-light-1024x1024.png", "image/png"],
  ["inter.woff2", "site/inter.woff2", "font/woff2"],
  ["Inter-LICENSE.txt", "site/Inter-LICENSE.txt", "text/plain"]
]) {
  const file = join(output, name);
  copyFileSync(source, file);
  publish("/" + name, type, file);
}

const robots = production
  ? `User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml
`
  : "User-agent: *\nAllow: /\n";
writeFileSync(join(output, "robots.txt"), robots);
publish("/robots.txt", "text/plain", join(output, "robots.txt"));
if (production) {
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${escape(origin + p.path)}</loc></url>`).join("\n")}
</urlset>
`;
  writeFileSync(join(output, "sitemap.xml"), sitemap);
}
console.log(`Built ${pages.length} pages in ${output}`);

if (process.argv.includes("--serve")) {
  const port = Number(process.env.PORT || 4173);
  createServer((req, res) => {
    const path = req.url!.split("?")[0].replace(/\/$/, "") || "/";
    const asset = files.get(path);
    res.writeHead(asset ? 200 : 404, {
      "Content-Type": asset?.type ?? "text/html; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow"
    });
    res.end(asset ? readFileSync(asset.file) : '<h1>Page not found</h1><a href="/docs">Browse documentation</a>');
  }).listen(port, "127.0.0.1", () => console.log(`Preview at http://127.0.0.1:${port}`));
}
