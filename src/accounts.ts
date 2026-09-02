import { createHash } from "node:crypto";
import { prisma } from "./prisma.js";

export const ACCOUNT_PACKAGES = ["authed", "junior", "senior"] as const;
export const VALIDATION_DEFAULTS = ["cookie", "ip", "none"] as const;
export type AccountPackage = typeof ACCOUNT_PACKAGES[number];
export type ValidationMode = typeof VALIDATION_DEFAULTS[number];

export interface AccountSettings {
  id: string;
  tenantId: string | null;
  bpUserSubject: string | null;
  email: string | null;
  package: AccountPackage;
  defaultValidation: string;
  defaultTunnelTtlHours: number;
}

export interface TunnelPolicy {
  package: AccountPackage;
  validation: ValidationMode;
  tunnelTtlHours?: number;
  maxTunnelTtlHours?: number;
  stableSubdomains: boolean;
}

export interface AccountProfile {
  package: AccountPackage;
  defaultValidation: ValidationMode;
  defaultTunnelTtlHours: number;
  effectiveValidation: ValidationMode;
  tunnelTtlHours?: number;
  maxTunnelTtlHours?: number;
  unlimitedTunnelLifetime: boolean;
  stableSubdomains: boolean;
}

export function accountIdFor(tenantId: string, subject: string): string {
  return `acct_${digest(tenantId, subject).slice(0, 32)}`;
}

export function accountTunnelKey(tenantId: string, subject: string, host: string, port: number): string {
  return digest(tenantId, subject, host, String(port)).slice(0, 12);
}

export async function ensureAccount(tenantId: string, subject: string, email?: string): Promise<AccountSettings> {
  return prisma.account.upsert({
    where: { tenantId_bpUserSubject: { tenantId, bpUserSubject: subject } },
    create: {
      id: accountIdFor(tenantId, subject),
      tenantId,
      bpUserSubject: subject,
      email
    },
    update: email ? { email } : {}
  }) as Promise<AccountSettings>;
}

export function resolveTunnelPolicy(
  account: Pick<AccountSettings, "package" | "defaultValidation" | "defaultTunnelTtlHours">,
  requestedValidation?: string
): TunnelPolicy {
  if (account.package === "senior") {
    return { package: "senior", validation: "none", stableSubdomains: true };
  }

  const validation = requestedValidation === "ip" || requestedValidation === "cookie"
    ? requestedValidation
    : account.defaultValidation === "ip" ? "ip" : "cookie";
  if (account.package === "junior") {
    const tunnelTtlHours = Math.min(168, Math.max(1, account.defaultTunnelTtlHours));
    return { package: "junior", validation, tunnelTtlHours, maxTunnelTtlHours: 168, stableSubdomains: true };
  }
  return { package: "authed", validation, tunnelTtlHours: 24, maxTunnelTtlHours: 24, stableSubdomains: false };
}

export function accountProfile(account: Pick<AccountSettings, "package" | "defaultValidation" | "defaultTunnelTtlHours">): AccountProfile {
  const policy = resolveTunnelPolicy(account);
  return {
    package: account.package,
    defaultValidation: account.defaultValidation === "ip" || account.defaultValidation === "none" ? account.defaultValidation : "cookie",
    defaultTunnelTtlHours: account.defaultTunnelTtlHours,
    effectiveValidation: policy.validation,
    tunnelTtlHours: policy.tunnelTtlHours,
    maxTunnelTtlHours: policy.maxTunnelTtlHours,
    unlimitedTunnelLifetime: policy.tunnelTtlHours === undefined,
    stableSubdomains: policy.stableSubdomains
  };
}

function digest(...parts: string[]): string {
  return createHash("sha256").update(parts.join("\0")).digest("hex");
}
