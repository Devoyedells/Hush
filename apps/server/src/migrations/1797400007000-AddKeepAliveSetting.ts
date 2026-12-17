import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddKeepAliveSetting1797400007000 implements MigrationInterface {
  name = 'AddKeepAliveSetting1797400007000'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "health_settings" ADD "keep_alive_enabled" boolean`)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "health_settings" DROP COLUMN "keep_alive_enabled"`)
  }
}
