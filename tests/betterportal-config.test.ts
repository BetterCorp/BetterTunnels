import assert from "node:assert/strict";
import test from "node:test";
import { BetterPortalConfigSchema as upstream } from "@betterportal/plugin-bsb";
import { exportSchema } from "anyvali";
import { BetterPortalConfigSchema } from "../src/plugins/service-tunnels-admin/betterportal-config.js";

test("admin configuration matches the installed BetterPortal schema", () => {
  assert.deepEqual(exportSchema(BetterPortalConfigSchema), exportSchema(upstream));
});
