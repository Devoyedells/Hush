import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddRoomCategorySelection1797400002000 implements MigrationInterface {
  name = 'AddRoomCategorySelection1797400002000'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "rooms" ADD "category_ids" jsonb`)
    await queryRunner.query(`UPDATE "rooms" SET "category_ids" = jsonb_build_array("category_id")`)
    await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "category_ids" SET DEFAULT '["classic"]'::jsonb`)
    await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "category_ids" SET NOT NULL`)
    await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "category_id"`)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "rooms" ADD "category_id" varchar(40) NOT NULL DEFAULT 'classic'`)
    await queryRunner.query(`UPDATE "rooms" SET "category_id" = "category_ids" ->> 0`)
    await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "category_ids"`)
  }
}
