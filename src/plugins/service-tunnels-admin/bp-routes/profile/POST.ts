import * as av from "anyvali";
import type { Infer } from "anyvali";
import type { ApiAuthRequirement, CacheHints } from "@betterportal/framework";
import { createHandler } from "../../.bp-generated/route-runtime.js";
import { ensureAccount } from "../../../../accounts.js";
import { prisma } from "../../../../prisma.js";
import { loadProfile, ResponseSchema as ProfileResponseSchema } from "./GET.js";

export const ResponseSchema = ProfileResponseSchema;

export const operationId = "better-tunnels.profile.update";
export const title = "Update tunnel profile";
export const description = "Changes the current user's BetterTunnels defaults.";
export const auth: ApiAuthRequirement = { required: true, permissions: [] };
export const cacheHints: CacheHints = { ttlSeconds: 0, varyBy: ["accept", "authorization", "x-bp-tenant-id", "x-bp-app-id"] };
export const RequestSchema = av.object({
  defaultValidation: av.enum_(["cookie", "ip", "none"]),
  defaultTunnelTtlHours: av.int().coerce().min(1).max(168)
});

export default createHandler(
  { request: RequestSchema, response: ResponseSchema },
  async (ctx) => {
    if (!ctx.user) throw new Error("Authenticated BetterPortal user is missing");
    const input = ctx.request as Infer<typeof RequestSchema>;
    const account = await ensureAccount(ctx.tenant.id, ctx.user.sub, ctx.user.email);
    if (input.defaultValidation === "none" && account.package !== "senior") {
      return loadProfile(ctx.tenant.id, ctx.user.sub, ctx.user.email, "No validation requires the senior package.");
    }
    await prisma.$transaction([
      prisma.account.update({
        where: { id: account.id },
        data: { defaultValidation: input.defaultValidation, defaultTunnelTtlHours: input.defaultTunnelTtlHours }
      }),
      prisma.auditEvent.create({
        data: {
          event: "account.defaults.updated",
          subjectId: ctx.user.sub,
          data: { accountId: account.id, defaultValidation: input.defaultValidation, defaultTunnelTtlHours: input.defaultTunnelTtlHours }
        }
      })
    ]);
    return loadProfile(ctx.tenant.id, ctx.user.sub, ctx.user.email, "Defaults updated.");
  }
);
