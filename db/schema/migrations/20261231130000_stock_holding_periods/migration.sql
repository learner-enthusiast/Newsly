-- CreateTable
CREATE TABLE "stock_holding_periods" (
    "instrument_key" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_holding_periods_pkey" PRIMARY KEY ("instrument_key")
);
