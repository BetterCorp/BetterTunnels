import { downloads } from "../../site/guides.js";
import * as av from "anyvali";
import type { Infer } from "anyvali";
import { createHandler, type ApiAuthRequirement, type CacheHints } from "@betterportal/framework";
import { loadBrandAssets } from "../../brand-assets.js";

export const operationId = "better-tunnels.downloads";
export const title = "CLI Downloads";
export const description = "CLI download and setup commands.";
export const auth: ApiAuthRequirement = { required: false, permissions: [] };
export const cacheHints: CacheHints = {
  ttlSeconds: 60,
  varyBy: ["accept", "x-bp-tenant-id", "x-bp-app-id"]
};

const DownloadSchema = av.object({
  os: av.string(),
  arch: av.string(),
  artifact: av.string()
});

export const ResponseSchema = av.object({
  latestTag: av.string(),
  logoUrl: av.string(),
  examples: av.array(av.string()),
  downloads: av.array(DownloadSchema)
});
export type ResponseData = Infer<typeof ResponseSchema>;

export default createHandler(
  { response: ResponseSchema },
  async () => {
    const brand = await loadBrandAssets();

    return {
      latestTag: "latest",
      logoUrl: brand.logoUrl,
      examples: ["btunnel http 3000", "btunnel host ./dist", "btunnel up"],
      downloads
    };
  }
);
