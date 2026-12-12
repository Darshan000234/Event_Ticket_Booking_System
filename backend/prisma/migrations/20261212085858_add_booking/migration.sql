/*
  Warnings:

  - You are about to drop the column `updatedAt` on the `Booking` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Booking" DROP COLUMN "updatedAt",
ALTER COLUMN "totalPrice" SET DATA TYPE DECIMAL(20,0);
