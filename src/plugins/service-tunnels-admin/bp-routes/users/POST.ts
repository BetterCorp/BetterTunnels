import * as av from "anyvali";
import type { Infer } from "anyvali";
import type { ApiAuthRequirement, CacheHints } from "@betterportal/framework";
import { createHandler } from "../../.bp-generated/route-runtime.js";
import type { AccountPackage } from "../../../../accounts.js";
import { prisma } from "../../../../prisma.js";
import { loadUsers, permissionViewId, ResponseSchema as UsersResponseSchema } from "./GET.js";

export const ResponseSchema = UsersResponseSchema;

export const operationId = "better-tunnels.users.update";
export const title = "Update tunnel user";
export const description = "Changes a BetterTunnels user package.";
export const auth: ApiAuthRequirement = {
  required: true,
  permissions: [{ serviceId: "service.betterportal.tunnels", viewId: permissionViewId, permissions: ["update"] }]
};
export const cacheHints: CacheHints = { ttlSeconds: 0, varyBy: ["accept", "authorization", "x-bp-tenant-id", "x-bp-app-id"] };
export const RequestSchema = av.object({
  accountId: av.string().minLength(1),
  package: av.enum_(["authed", "junior", "senior"])
});

export default createHandler(
  { request: RequestSchema, response: ResponseSchema },
  async (ctx) => {
    const input = ctx.request as Infer<typeof RequestSchema>;
    const account = await prisma.account.findFirst({ where: { id: input.accountId, tenantId: ctx.tenant.id } });
    if (!account) return loadUsers(ctx.tenant.id, "User not found.");
    await prisma.$transaction([
      prisma.account.update({
        where: { id: account.id },
        data: {
          package: input.package as AccountPackage,
          ...(input.package !== "senior" && account.defaultValidation === "none" ? { defaultValidation: "cookie" } : {})
        }
      }),
      prisma.auditEvent.create({
        data: {
          event: "account.package.updated",
          subjectId: ctx.user?.sub,
          data: { tenantId: ctx.tenant.id, accountId: account.id, previous: account.package, package: input.package }
        }
      })
    ]);
    return loadUsers(ctx.tenant.id, "Package updated.");
  }
);
