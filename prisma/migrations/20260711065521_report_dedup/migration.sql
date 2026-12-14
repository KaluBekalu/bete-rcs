-- AlterTable
ALTER TABLE "Report" ADD COLUMN "reporterHash" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Report_listingId_reporterHash_key" ON "Report"("listingId", "reporterHash");
