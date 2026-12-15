-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "stock_taken" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "tracking_number" TEXT;
