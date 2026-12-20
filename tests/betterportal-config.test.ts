import assert from "node:assert/strict";
import test from "node:test";
import { buildBpSchema, buildManifestFromRegistry } from "@betterportal/framework";
import { Plugin } from "../src/plugins/service-tunnels-admin/index.js";
import { registry } from "../src/plugins/service-tunnels-admin/.bp-generated/registry.js";

test("admin accepts optional BetterPortal config and applies its defaults", () => {
  const schema = new Plugin.Config(".", ".", ".", "service-tunnels-admin").validationSchema;
  const database = { connectionString: "postgresql://localhost/test" };
  assert.equal(schema.parse({ database }).betterportal, undefined);

  const config = schema.parse({ database, betterportal: { bpConfigPath: "./portal.yaml" } });
  assert.equal(config.betterportal?.bpConfigPath, "./portal.yaml");
  assert.equal(config.betterportal?.maxJsonBodyBytes, 1048576);
  assert.equal(config.betterportal?.trustedProxyHeaders, false);
  assert.throws(() => schema.parse({ database, betterportal: { maxJsonBodyBytes: 0 } }));
});

test("admin startup publishes metadata for every route", () => {
  const definition = Plugin.getBPDefinition();
  const manifest = buildManifestFromRegistry(registry, { version: "1.0.0" }, definition.manifest);
  const schema = buildBpSchema(registry, manifest);
  const viewIds = registry.routes.map(route => route.viewId);
  assert.ok(viewIds.length > 0);
  assert.deepEqual(manifest.views.map(view => view.viewId), viewIds);
  assert.deepEqual(schema.routes.map(route => route.viewId), viewIds);
});
