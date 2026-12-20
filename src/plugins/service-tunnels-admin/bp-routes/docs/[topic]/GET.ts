import * as av from "anyvali";
import { createHandler, type ApiAuthRequirement, type CacheHints } from "@betterportal/framework";
import { guides } from "../../../site/guides.js";

export const ParamsSchema = av.object({ topic: av.enum_(guides.map((g) => g.slug)) });

export const operationId = "better-tunnels.guide";
export const title = "BetterTunnels Guide";
export const description = "A BetterTunnels guide or reference page.";
export const auth: ApiAuthRequirement = { required: false, permissions: [] };
export const cacheHints: CacheHints = { ttlSeconds: 60, varyBy: ["accept", "x-bp-tenant-id", "x-bp-app-id"] };
export const ResponseSchema = av.object({ slug: av.string(), title: av.string(), summary: av.string() });
export type ResponseData = av.Infer<typeof ResponseSchema>;

export default createHandler({ params: ParamsSchema, response: ResponseSchema }, async (ctx) => {
  const { slug, title, summary } = guides.find((g) => g.slug === ctx.params.topic)!;
  return { slug, title, summary };
});
