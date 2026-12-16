import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateRefreshTokens1797400001000 implements MigrationInterface {
  name = 'CreateRefreshTokens1797400001000'
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "auth_refresh_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "token_hash" char(64) NOT NULL, "expires_at" timestamptz NOT NULL, "revoked_at" timestamptz, "created_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "PK_hush_auth_refresh_tokens" PRIMARY KEY ("id"), CONSTRAINT "FK_hush_auth_refresh_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE)`)
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_hush_refresh_token_hash" ON "auth_refresh_tokens" ("token_hash")`)
    await queryRunner.query(`CREATE INDEX "IDX_hush_refresh_user" ON "auth_refresh_tokens" ("user_id")`)
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "auth_refresh_tokens"`)
  }
}
