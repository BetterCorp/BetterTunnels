import * as av from "anyvali";
import type { Infer } from "anyvali";
import type { ApiAuthRequirement, CacheHints } from "@betterportal/framework";
import { accountProfile, ensureAccount } from "../../../../accounts.js";
import { createHandler } from "../../.bp-generated/route-runtime.js";

export const operationId = "better-tunnels.profile.read";
export const title = "Tunnel Profile";
export const description = "Manage your BetterTunnels defaults.";
export const auth: ApiAuthRequirement = { required: true, permissions: [] };
export const cacheHints: CacheHints = { ttlSeconds: 0, varyBy: ["accept", "authorization", "x-bp-tenant-id", "x-bp-app-id"] };
export const ResponseSchema = av.object({
  message: av.optional(av.string()),
  email: av.optional(av.string()),
  package: av.enum_(["authed", "junior", "senior"]),
  defaultValidation: av.enum_(["cookie", "ip", "none"]),
  defaultTunnelTtlHours: av.number(),
  effectiveValidation: av.enum_(["cookie", "ip", "none"]),
  tunnelTtlHours: av.optional(av.number()),
  maxTunnelTtlHours: av.optional(av.number()),
  unlimitedTunnelLifetime: av.bool(),
  stableSubdomains: av.bool()
});
export type ResponseData = Infer<typeof ResponseSchema>;

export async function loadProfile(tenantId: string, subject: string, email?: string, message?: string): Promise<ResponseData> {
  const account = await ensureAccount(tenantId, subject, email);
  return ResponseSchema.parse({ message, email: account.email ?? undefined, ...accountProfile(account) });
}

export default createHandler({ response: ResponseSchema }, (ctx) => {
  if (!ctx.user) throw new Error("Authenticated BetterPortal user is missing");
  return loadProfile(ctx.tenant.id, ctx.user.sub, ctx.user.email);
});
