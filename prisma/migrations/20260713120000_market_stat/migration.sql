-- CreateTable
CREATE TABLE "MarketStat" (
    "id" TEXT NOT NULL,
    "capturedOn" DATE NOT NULL,
    "subcity" TEXT NOT NULL,
    "bedrooms" INTEGER NOT NULL,
    "sampleCount" INTEGER NOT NULL,
    "medianEtb" INTEGER NOT NULL,
    "p25Etb" INTEGER NOT NULL,
    "p75Etb" INTEGER NOT NULL,
    "medianDaysToRent" INTEGER,
    "rentedSample" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MarketStat_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MarketStat_capturedOn_subcity_bedrooms_key" ON "MarketStat"("capturedOn", "subcity", "bedrooms");

-- CreateIndex
CREATE INDEX "MarketStat_subcity_bedrooms_capturedOn_idx" ON "MarketStat"("subcity", "bedrooms", "capturedOn" DESC);
