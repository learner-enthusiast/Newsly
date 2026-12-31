-- CreateTable
CREATE TABLE "search_embeddings" (
    "id" UUID NOT NULL,
    "news_story_id" UUID,
    "stock_research_id" TEXT,
    "content_hash" TEXT NOT NULL,
    "embedding" vector(1536) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_embeddings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "search_embeddings_news_story_id_key" ON "search_embeddings"("news_story_id");

-- CreateIndex
CREATE UNIQUE INDEX "search_embeddings_stock_research_id_key" ON "search_embeddings"("stock_research_id");

-- AddForeignKey
ALTER TABLE "search_embeddings" ADD CONSTRAINT "search_embeddings_news_story_id_fkey" FOREIGN KEY ("news_story_id") REFERENCES "news_stories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_embeddings" ADD CONSTRAINT "search_embeddings_stock_research_id_fkey" FOREIGN KEY ("stock_research_id") REFERENCES "stock_researches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
