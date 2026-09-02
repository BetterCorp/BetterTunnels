CREATE TYPE "AccountPackage" AS ENUM ('authed', 'junior', 'senior');

ALTER TABLE "Account"
  ADD COLUMN "tenantId" TEXT,
  ADD COLUMN "bpUserSubject" TEXT,
  ADD COLUMN "package" "AccountPackage" NOT NULL DEFAULT 'authed',
  ADD COLUMN "defaultValidation" TEXT NOT NULL DEFAULT 'cookie',
  ADD COLUMN "defaultTunnelTtlHours" INTEGER NOT NULL DEFAULT 24,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "Account"
SET "package" = CASE
  WHEN "plan" = 'paid' THEN 'junior'::"AccountPackage"
  WHEN "plan" = 'admin' THEN 'senior'::"AccountPackage"
  ELSE 'authed'::"AccountPackage"
END;

ALTER TABLE "Account"
  DROP CONSTRAINT IF EXISTS "Account_email_key",
  DROP COLUMN "plan",
  DROP COLUMN "verificationBypass",
  DROP COLUMN "ipVerification";
DROP TYPE "AccountPlan";

ALTER TABLE "Tunnel" ALTER COLUMN "expiresAt" DROP NOT NULL;

CREATE UNIQUE INDEX "Account_tenantId_bpUserSubject_key"
ON "Account"("tenantId", "bpUserSubject");
CREATE INDEX "Account_tenantId_idx" ON "Account"("tenantId");

UPDATE "ClientDeviceToken" token
SET "accountId" = NULL
WHERE token."accountId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "Account" account WHERE account."id" = token."accountId");

ALTER TABLE "ClientDeviceToken"
ADD CONSTRAINT "ClientDeviceToken_accountId_fkey"
FOREIGN KEY ("accountId") REFERENCES "Account"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
