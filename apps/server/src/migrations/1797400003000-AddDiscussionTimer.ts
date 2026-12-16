import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddDiscussionTimer1797400003000 implements MigrationInterface {
  name = 'AddDiscussionTimer1797400003000'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "rooms" ADD "discussion_duration_seconds" smallint NOT NULL DEFAULT 60`)
    await queryRunner.query(`ALTER TABLE "rooms" ADD "discussion_ends_at" timestamptz`)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "discussion_ends_at"`)
    await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "discussion_duration_seconds"`)
  }
}
