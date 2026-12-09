-- CreateTable
CREATE TABLE "StatusChange" (
    "id" TEXT NOT NULL,
    "jobApplicationId" TEXT NOT NULL,
    "fromStatus" "ApplicationStatus",
    "toStatus" "ApplicationStatus" NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "backfilled" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "StatusChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StatusChange_jobApplicationId_changedAt_idx" ON "StatusChange"("jobApplicationId", "changedAt");

-- AddForeignKey
ALTER TABLE "StatusChange" ADD CONSTRAINT "StatusChange_jobApplicationId_fkey" FOREIGN KEY ("jobApplicationId") REFERENCES "JobApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: one starting row per existing job (ADR 0002).
INSERT INTO "StatusChange" ("id", "jobApplicationId", "fromStatus", "toStatus", "changedAt", "backfilled")
SELECT gen_random_uuid()::text, "id", NULL, "status", CURRENT_TIMESTAMP, true
FROM "JobApplication";
