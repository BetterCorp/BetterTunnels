import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { assertNoConfigOverrides, configOverridePaths } from "@bsb/base";
import { importSchema } from "anyvali";
import { buildBpSchema, buildManifestFromRegistry } from "@betterportal/framework";
import { Plugin } from "../src/plugins/service-tunnels-admin/index.js";
import { Config as ClientConfig } from "../src/plugins/service-tunnels-client/index.js";
import { Config as ProxyConfig } from "../src/plugins/service-tunnels-proxy/index.js";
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

function builtPlugin(name: string) {
  return JSON.parse(readFileSync(new URL(`../lib/schemas/${name}.json`, import.meta.url), "utf8"));
}

test("only the three BetterPortal admin fields are eligible for preview overrides", () => {
  const adminPaths = [
    "betterportal.controlPlaneUrl",
    "betterportal.previewConfigKey",
    "betterportal.serviceApiKey"
  ];
  for (const [name, Config, expected] of [
    ["service-tunnels-admin", Plugin.Config, adminPaths],
    ["service-tunnels-client", ClientConfig, []],
    ["service-tunnels-proxy", ProxyConfig, []]
  ] as const) {
    const source = new Config(".", ".", ".", name).validationSchema;
    const { configSchema, events } = builtPlugin(name);
    assert.deepEqual(configOverridePaths(source.export("extended")), expected, name);
    assert.deepEqual(configOverridePaths(configSchema), expected, name);
    assertNoConfigOverrides(events);
  }
});

test("extracted admin config preserves validation and credential metadata", () => {
  const { configSchema } = builtPlugin("service-tunnels-admin");
  const source = new Plugin.Config(".", ".", ".", "service-tunnels-admin").validationSchema;
  const extracted = importSchema(configSchema);
  const database = { connectionString: "postgresql://localhost/test" };
  const input = { database, betterportal: {} };
  assert.deepEqual(extracted.parse(input), source.parse(input));
  for (const key of ["previewConfigKey", "serviceApiKey"]) {
    const metadata = configSchema.root.properties.betterportal.inner.properties[key].inner.metadata;
    assert.equal(metadata.sensitive, true);
    assert.equal(metadata.writeonly, true);
  }
  for (const schema of [source, extracted]) {
    for (const key of ["previewConfigKey", "serviceApiKey", "controlPlaneUrl"]) {
      for (const value of ["", 42, [], {}]) {
        assert.throws(() => schema.parse({ database, betterportal: { [key]: value } }), key);
      }
    }
  }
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

test("admin config strips unknown fields by default and rejects them in strict mode", () => {
  const { configSchema } = builtPlugin("service-tunnels-admin");
  const source = new Plugin.Config(".", ".", ".", "service-tunnels-admin").validationSchema;
  const database = { connectionString: "postgresql://localhost/test" };
  for (const schema of [source, importSchema(configSchema)]) {
    const expected = schema.parse({ database, betterportal: {} });
    for (const input of [
      { database, betterportal: {}, extra: true },
      { database, betterportal: { extra: true } },
      { database: { ...database, extra: true }, betterportal: {} }
    ]) {
      assert.deepEqual(schema.parse(input), expected);
      assert.throws(() => schema.parse(input, { unknownKeys: "reject" }));
    }
  }
});

test("the manifest keeps user administration read and update permissions separate", () => {
  const manifest = buildManifestFromRegistry(registry, { version: "1.0.0" }, Plugin.getBPDefinition().manifest);
  const users = manifest.views.find(view => view.viewId === "better-tunnels.users");
  assert.ok(users);
  for (const [method, permission] of [["GET", "read"], ["POST", "update"]]) {
    const operation = users.operations.find(op => op.method === method);
    assert.deepEqual(operation?.auth, {
      required: true,
      callers: ["user"],
      permissions: [{ serviceId: "service.betterportal.tunnels", viewId: users.viewId, permissions: [permission] }]
    });
  }
});
