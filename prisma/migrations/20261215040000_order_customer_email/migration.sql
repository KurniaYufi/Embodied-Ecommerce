-- AlterTable
ALTER TABLE "orders" ADD COLUMN "customer_email" TEXT;

-- CreateIndex
CREATE INDEX "orders_customer_email_idx" ON "orders"("customer_email");
