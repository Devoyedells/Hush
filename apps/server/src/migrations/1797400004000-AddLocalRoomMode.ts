import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddLocalRoomMode1797400004000 implements MigrationInterface {
  name = 'AddLocalRoomMode1797400004000'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "rooms" ADD "mode" varchar(16) NOT NULL DEFAULT 'online'`)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "mode"`)
  }
}
