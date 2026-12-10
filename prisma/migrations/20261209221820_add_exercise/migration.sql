-- Introduce the explicit Exercise (Exercice) aggregate and attach every
-- Donation, Demand and Container to it.
--
-- The deployment must keep all existing data: the first Exercise is 2026 and
-- every row that predates this migration is attached to it. The columns are
-- therefore added nullable, backfilled, and only then made non-null. Container
-- ids are deliberately left untouched: after this migration the foreign key is
-- the source of truth, not the historical numbering prefix.
--
-- The 2026 Exercise uses a fixed id so the test reset can recreate it and so
-- fresh deployments converge on the same identifier.

-- CreateTable
CREATE TABLE "Exercise" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Exercise_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Exercise_label_key" ON "Exercise"("label");

-- Seed the first Exercise. Every pre-existing row belongs to it.
INSERT INTO "Exercise" ("id", "label", "created_at")
VALUES ('00000000-0000-0000-0000-000000000026', '2026', CURRENT_TIMESTAMP);

-- AlterTable: nullable first, so the backfill below can fill existing rows.
ALTER TABLE "Donation" ADD COLUMN "exercise_id" TEXT;
ALTER TABLE "Demand" ADD COLUMN "exercise_id" TEXT;
ALTER TABLE "Container" ADD COLUMN "exercise_id" TEXT;

-- Backfill: every existing row joins the 2026 Exercise.
UPDATE "Donation"
SET "exercise_id" = (SELECT "id" FROM "Exercise" WHERE "label" = '2026')
WHERE "exercise_id" IS NULL;

UPDATE "Demand"
SET "exercise_id" = (SELECT "id" FROM "Exercise" WHERE "label" = '2026')
WHERE "exercise_id" IS NULL;

UPDATE "Container"
SET "exercise_id" = (SELECT "id" FROM "Exercise" WHERE "label" = '2026')
WHERE "exercise_id" IS NULL;

-- AlterTable: now that every row has an Exercise, enforce the attachment.
ALTER TABLE "Donation" ALTER COLUMN "exercise_id" SET NOT NULL;
ALTER TABLE "Demand" ALTER COLUMN "exercise_id" SET NOT NULL;
ALTER TABLE "Container" ALTER COLUMN "exercise_id" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Container_exercise_id_idx" ON "Container"("exercise_id");
CREATE INDEX "Demand_exercise_id_idx" ON "Demand"("exercise_id");
CREATE INDEX "Donation_exercise_id_idx" ON "Donation"("exercise_id");

-- AddForeignKey
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Container" ADD CONSTRAINT "Container_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Demand" ADD CONSTRAINT "Demand_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
