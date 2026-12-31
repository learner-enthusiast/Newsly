-- CreateTable
CREATE TABLE "daily_briefs" (
    "id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    "date_key" TEXT NOT NULL,
    "lines" JSONB NOT NULL,
    "audio" BYTEA,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_briefs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "daily_briefs_created_at_idx" ON "daily_briefs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "daily_briefs_user_id_date_key_key" ON "daily_briefs"("user_id", "date_key");

-- AddForeignKey
ALTER TABLE "daily_briefs" ADD CONSTRAINT "daily_briefs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
