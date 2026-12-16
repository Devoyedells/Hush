import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddUserRole1797400000000 implements MigrationInterface {
  name = 'AddUserRole1797400000000'
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "role" varchar(20) NOT NULL DEFAULT 'player'`)
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "role"`)
  }
}
