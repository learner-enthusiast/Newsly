-- CreateTable
CREATE TABLE "watchlist_items" (
    "id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    "instrument_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "trading_symbol" TEXT NOT NULL,
    "threshold_percent" DOUBLE PRECISION NOT NULL DEFAULT 3,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "watchlist_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_moves" (
    "id" UUID NOT NULL,
    "instrument_key" TEXT NOT NULL,
    "trading_date" TEXT NOT NULL,
    "previous_close" DOUBLE PRECISION NOT NULL,
    "last_price" DOUBLE PRECISION NOT NULL,
    "change_percent" DOUBLE PRECISION NOT NULL,
    "explanation" TEXT,
    "sources" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "price_moves_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "watchlist_items_instrument_key_idx" ON "watchlist_items"("instrument_key");

-- CreateIndex
CREATE UNIQUE INDEX "watchlist_items_user_id_instrument_key_key" ON "watchlist_items"("user_id", "instrument_key");

-- CreateIndex
CREATE UNIQUE INDEX "price_moves_instrument_key_trading_date_key" ON "price_moves"("instrument_key", "trading_date");

-- AddForeignKey
ALTER TABLE "watchlist_items" ADD CONSTRAINT "watchlist_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
