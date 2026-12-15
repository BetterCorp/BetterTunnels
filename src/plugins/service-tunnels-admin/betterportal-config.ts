import * as av from "anyvali";

// BSB extracts local AnyVali declarations. Replace this with a package binding
// when plugin-bsb publishes its bsb/config-schemas.json manifest.
export const BetterPortalConfigSchema = av.optional(av.object({
  maxJsonBodyBytes: av.int().min(1).max(9007199254740991).default(1048576),
  bpConfigPath: av.optional(av.string().minLength(1)),
  configApiToken: av.optional(av.string().minLength(1)),
  allowDevConfigToken: av.bool().default(false),
  previewConfigKey: av.optional(av.string().minLength(1).describe("Preview configuration encryption key", { sensitive: true, writeonly: true })),
  controlPlaneUrl: av.optional(av.string().minLength(1)),
  serviceApiKey: av.optional(av.string().minLength(1).describe("Control-plane service credential", { sensitive: true, writeonly: true })),
  bootstrapStatePath: av.string().minLength(1).default("./.bp-bootstrap/state.enc"),
  scopedConfigCachePath: av.string().minLength(1).default("./.bp-sync-cache/scoped.json"),
  trustedProxyHeaders: av.bool().default(false),
  cfProxy: av.bool().default(false),
  trustedProxyIps: av.array(av.string().minLength(1)).default([])
}));
