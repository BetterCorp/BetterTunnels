import * as av from "anyvali";
import { createHandler, type ApiAuthRequirement, type CacheHints } from "@betterportal/framework";
import { guides } from "../../site/guides.js";

export const operationId = "better-tunnels.docs";
export const title = "Documentation";
export const description = "BetterTunnels usage guides and CLI reference.";
export const auth: ApiAuthRequirement = { required: false, permissions: [] };
export const cacheHints: CacheHints = { ttlSeconds: 60, varyBy: ["accept", "x-bp-tenant-id", "x-bp-app-id"] };
export const ResponseSchema = av.object({
  guides: av.array(av.object({ slug: av.string(), title: av.string(), summary: av.string() }))
});
export type ResponseData = av.Infer<typeof ResponseSchema>;

export default createHandler({ response: ResponseSchema }, async () => ({
  guides: guides.map(({ slug, title, summary }) => ({ slug, title, summary }))
}));
