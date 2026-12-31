-- CreateEnum
CREATE TYPE "claim_stance" AS ENUM ('supports', 'contradicts');

-- CreateTable
CREATE TABLE "story_claims" (
    "id" UUID NOT NULL,
    "news_story_id" UUID NOT NULL,
    "source_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "sentence" TEXT NOT NULL,
    "quote" TEXT NOT NULL,
    "stance" "claim_stance" NOT NULL,
    "content_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "story_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "news_story_updates" (
    "id" UUID NOT NULL,
    "news_story_id" UUID NOT NULL,
    "run_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "changes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "previous_title" TEXT NOT NULL,
    "previous_summary" TEXT NOT NULL,
    "new_sources" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "news_story_updates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "story_claims_news_story_id_position_idx" ON "story_claims"("news_story_id", "position");

-- CreateIndex
CREATE INDEX "story_claims_source_id_idx" ON "story_claims"("source_id");

-- CreateIndex
CREATE UNIQUE INDEX "news_story_updates_news_story_id_run_id_key" ON "news_story_updates"("news_story_id", "run_id");

-- AddForeignKey
ALTER TABLE "story_claims" ADD CONSTRAINT "story_claims_news_story_id_fkey" FOREIGN KEY ("news_story_id") REFERENCES "news_stories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "story_claims" ADD CONSTRAINT "story_claims_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "news_sources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "news_story_updates" ADD CONSTRAINT "news_story_updates_news_story_id_fkey" FOREIGN KEY ("news_story_id") REFERENCES "news_stories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
