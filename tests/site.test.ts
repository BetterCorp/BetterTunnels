import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { guides, downloads, release } from "../src/plugins/service-tunnels-admin/site/guides.js";
import { pathFor, renderPage } from "../src/plugins/service-tunnels-admin/site/pages.js";
import { registry } from "../src/plugins/service-tunnels-admin/.bp-generated/registry.js";
import { FileConfigSchema } from "../src/plugins/service-tunnels-client/schemas.js";
import guideHandler, { ParamsSchema } from "../src/plugins/service-tunnels-admin/bp-routes/docs/[topic]/GET.js";

test("every page has a heading, working internal links and a self-contained client script", () => {
  const slugs = ["landing", "downloads", "docs", ...guides.map((g) => g.slug)];
  const pages = new Map(slugs.map((slug) => [pathFor(slug), String(renderPage(slug))]));
  assert.equal(pages.size, slugs.length);
  for (const [path, html] of pages) {
    assert.equal(html.match(/<h1>/g)?.length, 1, path);
    assert.doesNotMatch(html, /__name\(|better-tunnels tunnel/);
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      if (href.startsWith("https://")) continue;
      const [to, hash] = href.split("#");
      const target = pages.get(to || path);
      assert.ok(target, `${path} links to missing ${to}`);
      if (hash) assert.ok(target.includes(`id="${hash}"`), `${path} links to missing ${href}`);
    }
  }
});

test("public routes resolve mounted guide URLs and validate each topic", async () => {
  const ctx = {
    route({ viewId, params }: { viewId: string; params?: { topic: string } }) {
      return { uiPath: "/mounted/" + (params?.topic ?? viewId) };
    }
  } as never;
  for (const path of ["/landing", "/downloads", "/docs", "/docs/:topic"]) {
    const route = registry.routes.find((r) => r.path === path)!;
    assert.equal(route.methodRoutes.GET.auth.required, false);
  }
  assert.throws(() => ParamsSchema.parse({ topic: "missing" }));
  for (const guide of guides) {
    const params = ParamsSchema.parse({ topic: guide.slug });
    const result = await guideHandler({ params } as never);
    assert.equal(result.title, guide.title);
    assert.ok(String(renderPage("docs", ctx)).includes('href="/mounted/' + guide.slug + '"'));
    for (const block of guide.sections.flatMap((s) => s.blocks)) {
      if (typeof block !== "string" && "code" in block && block.code.startsWith("{")) {
        assert.ok(FileConfigSchema.parse(JSON.parse(block.code)).tunnels.length);
      }
    }
  }
});

test("download links match the release matrix and all public CLI commands have documentation", () => {
  const html = String(renderPage("downloads"));
  const workflow = readFileSync(".github/workflows/release.yml", "utf8");
  const targets = [...workflow.matchAll(/\b(linux|darwin|windows)\/(amd64|arm64)\b/g)];
  assert.equal(downloads.length, targets.length);
  for (const [, os, arch] of targets) {
    assert.ok(html.includes(release + "/btunnel-" + os + "-" + arch + (os === "windows" ? ".exe" : "")));
  }
  assert.ok(html.includes(release + "/SHA256SUMS"));
  const cli = readFileSync("cli/main.go", "utf8");
  const reference = String(renderPage("cli"));
  for (const [, command] of cli.matchAll(/usage: btunnel (\w+)/g)) {
    assert.ok(reference.includes("btunnel " + command), command);
  }
});
