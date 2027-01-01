-- AlterTable: allow null passwords for OAuth-only accounts
ALTER TABLE "User" ALTER COLUMN "password" DROP NOT NULL;

-- AlterTable: add optional product ownership reference for RBAC ownership checks
ALTER TABLE "Product" ADD COLUMN "userId" INTEGER;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
