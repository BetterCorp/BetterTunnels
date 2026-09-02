import * as av from "anyvali";
import type { Infer } from "anyvali";
import type { ApiAuthRequirement, CacheHints } from "@betterportal/framework";
import { createHandler } from "../../.bp-generated/route-runtime.js";
import { prisma } from "../../../../prisma.js";

export const operationId = "better-tunnels.users.read";
export const permissionViewId = "better-tunnels.users";
export const title = "Tunnel Users";
export const description = "Manage BetterTunnels user packages.";
export const auth: ApiAuthRequirement = {
  required: true,
  permissions: [{ serviceId: "service.betterportal.tunnels", viewId: permissionViewId, permissions: ["read"] }]
};
export const cacheHints: CacheHints = {
  ttlSeconds: 0,
  varyBy: ["accept", "authorization", "x-bp-tenant-id", "x-bp-app-id"]
};

const UserSchema = av.object({
  id: av.string(),
  subject: av.string(),
  email: av.optional(av.string()),
  package: av.enum_(["authed", "junior", "senior"]),
  defaultValidation: av.string(),
  defaultTunnelTtlHours: av.number(),
  updatedAt: av.string()
});

export const ResponseSchema = av.object({
  message: av.optional(av.string()),
  users: av.array(UserSchema)
});
export type ResponseData = Infer<typeof ResponseSchema>;

export async function loadUsers(tenantId: string, message?: string): Promise<ResponseData> {
  const users = await prisma.account.findMany({
    where: { tenantId, bpUserSubject: { not: null } },
    orderBy: [{ email: "asc" }, { createdAt: "asc" }]
  });
  return {
    message,
    users: users.map((user) => ({
      id: user.id,
      subject: user.bpUserSubject!,
      email: user.email ?? undefined,
      package: user.package,
      defaultValidation: user.defaultValidation,
      defaultTunnelTtlHours: user.defaultTunnelTtlHours,
      updatedAt: user.updatedAt.toISOString()
    }))
  };
}

export default createHandler({ response: ResponseSchema }, (ctx) => loadUsers(ctx.tenant.id));
