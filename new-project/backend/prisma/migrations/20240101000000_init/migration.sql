-- CreateEnum
CREATE TYPE "ClipStatus" AS ENUM ('queued', 'rendering', 'uploading', 'rendered', 'publishing', 'published', 'failed');

-- CreateEnum
CREATE TYPE "WithdrawalStatus" AS ENUM ('pending', 'processing', 'paid', 'failed');

-- CreateEnum
CREATE TYPE "PixKeyType" AS ENUM ('cpf', 'cnpj', 'email', 'phone', 'random');

-- CreateTable
CREATE TABLE "Admin" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Admin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Clip" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'processing',
    "videoUrl" TEXT,
    "tiktokUrl" TEXT,
    "kwaiUrl" TEXT,
    "impressionsConfirmed" INTEGER NOT NULL DEFAULT 0,
    "totalRevenueConfirmed" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ecpmReal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "fraudScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "statusPublicacao" TEXT NOT NULL DEFAULT 'pending',
    "renderData" JSONB,
    "metadata" JSONB,

    CONSTRAINT "Clip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdEvent" (
    "id" TEXT NOT NULL,
    "clipId" TEXT NOT NULL,
    "network" TEXT NOT NULL,
    "impressionId" TEXT NOT NULL,
    "revenue" DOUBLE PRECISION NOT NULL,
    "country" TEXT,
    "device" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validated" BOOLEAN NOT NULL DEFAULT false,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "fingerprint" TEXT,
    "fraudCheckData" JSONB,

    CONSTRAINT "AdEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Withdrawal" (
    "id" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "amount" DOUBLE PRECISION NOT NULL,
    "pixKey" TEXT NOT NULL,
    "pixKeyType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "paidAt" TIMESTAMP(3),
    "transactionIdReal" TEXT,
    "gatewayResponse" JSONB,
    "webhookData" JSONB,
    "failureReason" TEXT,

    CONSTRAINT "Withdrawal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminMetrics" (
    "id" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "totalClips" INTEGER NOT NULL DEFAULT 0,
    "totalRevenueReal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "availableBalanceReal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalWithdrawnReal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "avgRevenuePerClip" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "avgEcpm" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalImpressionsValid" INTEGER NOT NULL DEFAULT 0,
    "totalImpressionsFraud" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "AdminMetrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialPlatformToken" (
    "id" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialPlatformToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FraudLog" (
    "id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "type" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "ipAddress" TEXT,
    "fingerprint" TEXT,
    "reason" TEXT NOT NULL,
    "data" JSONB,
    "blocked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "FraudLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "userId" TEXT,
    "data" JSONB NOT NULL,
    "ipAddress" TEXT,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Admin_email_key" ON "Admin"("email");

-- CreateIndex
CREATE INDEX "Clip_createdAt_idx" ON "Clip"("createdAt");

-- CreateIndex
CREATE INDEX "Clip_status_idx" ON "Clip"("status");

-- CreateIndex
CREATE UNIQUE INDEX "AdEvent_impressionId_key" ON "AdEvent"("impressionId");

-- CreateIndex
CREATE INDEX "AdEvent_clipId_idx" ON "AdEvent"("clipId");

-- CreateIndex
CREATE INDEX "AdEvent_network_idx" ON "AdEvent"("network");

-- CreateIndex
CREATE INDEX "AdEvent_validated_idx" ON "AdEvent"("validated");

-- CreateIndex
CREATE INDEX "AdEvent_timestamp_idx" ON "AdEvent"("timestamp");

-- CreateIndex
CREATE INDEX "Withdrawal_status_idx" ON "Withdrawal"("status");

-- CreateIndex
CREATE INDEX "Withdrawal_requestedAt_idx" ON "Withdrawal"("requestedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Withdrawal_transactionIdReal_key" ON "Withdrawal"("transactionIdReal");

-- CreateIndex
CREATE UNIQUE INDEX "SocialPlatformToken_platform_key" ON "SocialPlatformToken"("platform");

-- CreateIndex
CREATE INDEX "FraudLog_timestamp_idx" ON "FraudLog"("timestamp");

-- CreateIndex
CREATE INDEX "FraudLog_type_idx" ON "FraudLog"("type");

-- CreateIndex
CREATE INDEX "FraudLog_blocked_idx" ON "FraudLog"("blocked");

-- CreateIndex
CREATE INDEX "AuditLog_timestamp_idx" ON "AuditLog"("timestamp");

-- CreateIndex
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");

-- CreateIndex
CREATE INDEX "AuditLog_entity_idx" ON "AuditLog"("entity");

-- AddForeignKey
ALTER TABLE "AdEvent" ADD CONSTRAINT "AdEvent_clipId_fkey" FOREIGN KEY ("clipId") REFERENCES "Clip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
