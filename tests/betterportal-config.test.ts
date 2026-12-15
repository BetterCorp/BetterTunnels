import assert from "node:assert/strict";
import test from "node:test";
import { BetterPortalConfigSchema as upstream } from "@betterportal/plugin-bsb";
import { exportSchema } from "anyvali";
import { buildBpSchema, buildManifestFromRegistry } from "@betterportal/framework";
import { Plugin } from "../src/plugins/service-tunnels-admin/index.js";
import { registry } from "../src/plugins/service-tunnels-admin/.bp-generated/registry.js";
import { BetterPortalConfigSchema } from "../src/plugins/service-tunnels-admin/betterportal-config.js";

test("admin configuration matches the installed BetterPortal schema", () => {
  assert.deepEqual(exportSchema(BetterPortalConfigSchema), exportSchema(upstream));
});

test("admin startup publishes metadata for every route", () => {
  const definition = Plugin.getBPDefinition();
  const manifest = buildManifestFromRegistry(registry, { version: "1.0.0" }, definition.manifest);
  const schema = buildBpSchema(registry, manifest);
  assert.ok(schema.routes.length > 0);
  assert.deepEqual(schema.routes.map(route => route.viewId), registry.routes.map(route => route.viewId));
});
