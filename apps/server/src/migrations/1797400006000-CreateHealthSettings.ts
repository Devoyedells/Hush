import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateHealthSettings1797400006000 implements MigrationInterface {
  name = 'CreateHealthSettings1797400006000'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "health_settings" ("id" smallint NOT NULL, "live_refresh_enabled" boolean NOT NULL DEFAULT true, "refresh_interval_seconds" integer NOT NULL DEFAULT 600, CONSTRAINT "PK_hush_health_settings" PRIMARY KEY ("id"), CONSTRAINT "CHK_hush_health_settings_singleton" CHECK ("id" = 1))`)
    await queryRunner.query(`INSERT INTO "health_settings" ("id", "live_refresh_enabled", "refresh_interval_seconds") VALUES (1, true, 600)`)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "health_settings"`)
  }
}
