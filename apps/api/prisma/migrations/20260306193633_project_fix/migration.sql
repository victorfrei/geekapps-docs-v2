-- DropForeignKey
ALTER TABLE "Project" DROP CONSTRAINT "Project_created_by_id_fkey";

-- DropForeignKey
ALTER TABLE "Project" DROP CONSTRAINT "Project_updated_by_id_fkey";

-- AlterTable
ALTER TABLE "Project" ALTER COLUMN "created_by_id" DROP NOT NULL,
ALTER COLUMN "updated_by_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
