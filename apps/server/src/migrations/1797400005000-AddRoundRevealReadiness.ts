import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddRoundRevealReadiness1797400005000 implements MigrationInterface {
  name = 'AddRoundRevealReadiness1797400005000'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "game_rounds" ADD "revealed_user_ids" jsonb NOT NULL DEFAULT '[]'::jsonb`)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "game_rounds" DROP COLUMN "revealed_user_ids"`)
  }
}
