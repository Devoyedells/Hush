import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialHushSchema1776200000000 implements MigrationInterface {
  name = 'InitialHushSchema1776200000000';
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "google_subject" varchar(255) NOT NULL, "email" varchar(320) NOT NULL, "full_name" varchar(160) NOT NULL, "avatar_url" text, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "PK_hush_users" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_hush_users_google_subject" ON "users" ("google_subject")`);
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_hush_users_email" ON "users" ("email")`);
    await queryRunner.query(`CREATE TABLE "rooms" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" varchar(8) NOT NULL, "host_user_id" uuid, "host_election_open" boolean NOT NULL DEFAULT false, "category_id" varchar(40) NOT NULL DEFAULT 'classic', "spy_count" smallint NOT NULL DEFAULT 1, "phase" varchar(24) NOT NULL DEFAULT 'lobby', "mission_number" integer NOT NULL DEFAULT 1, "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "PK_hush_rooms" PRIMARY KEY ("id"), CONSTRAINT "FK_hush_rooms_host" FOREIGN KEY ("host_user_id") REFERENCES "users"("id") ON DELETE SET NULL)`);
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_hush_rooms_code" ON "rooms" ("code")`);
    await queryRunner.query(`CREATE TABLE "room_players" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "room_id" uuid NOT NULL, "user_id" uuid NOT NULL, "score" integer NOT NULL DEFAULT 0, "online" boolean NOT NULL DEFAULT true, "joined_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "PK_hush_room_players" PRIMARY KEY ("id"), CONSTRAINT "FK_hush_room_players_room" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE, CONSTRAINT "FK_hush_room_players_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE)`);
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_hush_room_players_member" ON "room_players" ("room_id", "user_id")`);
    await queryRunner.query(`CREATE TABLE "game_rounds" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "room_id" uuid NOT NULL, "mission_number" integer NOT NULL, "category_id" varchar(40) NOT NULL, "secret_word" varchar(160) NOT NULL, "spy_user_ids" jsonb NOT NULL, "phase" varchar(24) NOT NULL DEFAULT 'discussion', "result" jsonb, "created_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "PK_hush_game_rounds" PRIMARY KEY ("id"), CONSTRAINT "FK_hush_game_rounds_room" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE)`);
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_hush_room_mission" ON "game_rounds" ("room_id", "mission_number")`);
    await queryRunner.query(`CREATE TABLE "round_votes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "round_id" uuid NOT NULL, "voter_user_id" uuid NOT NULL, "target_user_id" uuid NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "PK_hush_round_votes" PRIMARY KEY ("id"), CONSTRAINT "FK_hush_round_votes_round" FOREIGN KEY ("round_id") REFERENCES "game_rounds"("id") ON DELETE CASCADE, CONSTRAINT "FK_hush_round_votes_voter" FOREIGN KEY ("voter_user_id") REFERENCES "users"("id") ON DELETE CASCADE, CONSTRAINT "FK_hush_round_votes_target" FOREIGN KEY ("target_user_id") REFERENCES "users"("id") ON DELETE CASCADE)`);
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_hush_round_voter" ON "round_votes" ("round_id", "voter_user_id")`);
    await queryRunner.query(`CREATE TABLE "chat_messages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "room_id" uuid NOT NULL, "sender_user_id" uuid NOT NULL, "tagged_user_id" uuid, "text" varchar(500) NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "PK_hush_chat_messages" PRIMARY KEY ("id"), CONSTRAINT "FK_hush_chat_room" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE, CONSTRAINT "FK_hush_chat_sender" FOREIGN KEY ("sender_user_id") REFERENCES "users"("id") ON DELETE CASCADE, CONSTRAINT "FK_hush_chat_tagged" FOREIGN KEY ("tagged_user_id") REFERENCES "users"("id") ON DELETE SET NULL)`);
    await queryRunner.query(`CREATE INDEX "IDX_hush_chat_room_created" ON "chat_messages" ("room_id", "created_at")`);
    await queryRunner.query(`CREATE TABLE "suspect_marks" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "room_id" uuid NOT NULL, "round_id" uuid NOT NULL, "from_user_id" uuid NOT NULL, "target_user_id" uuid NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "PK_hush_suspect_marks" PRIMARY KEY ("id"), CONSTRAINT "FK_hush_suspect_room" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE, CONSTRAINT "FK_hush_suspect_round" FOREIGN KEY ("round_id") REFERENCES "game_rounds"("id") ON DELETE CASCADE, CONSTRAINT "FK_hush_suspect_from" FOREIGN KEY ("from_user_id") REFERENCES "users"("id") ON DELETE CASCADE, CONSTRAINT "FK_hush_suspect_target" FOREIGN KEY ("target_user_id") REFERENCES "users"("id") ON DELETE CASCADE)`);
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_hush_suspect_mark" ON "suspect_marks" ("room_id", "round_id", "from_user_id", "target_user_id")`);
    await queryRunner.query(`CREATE TABLE "host_election_votes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "room_id" uuid NOT NULL, "voter_user_id" uuid NOT NULL, "candidate_user_id" uuid NOT NULL, CONSTRAINT "PK_hush_host_election_votes" PRIMARY KEY ("id"), CONSTRAINT "FK_hush_host_election_room" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE, CONSTRAINT "FK_hush_host_election_voter" FOREIGN KEY ("voter_user_id") REFERENCES "users"("id") ON DELETE CASCADE, CONSTRAINT "FK_hush_host_election_candidate" FOREIGN KEY ("candidate_user_id") REFERENCES "users"("id") ON DELETE CASCADE)`);
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_hush_host_election_voter" ON "host_election_votes" ("room_id", "voter_user_id")`);
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "host_election_votes"`);
    await queryRunner.query(`DROP TABLE "suspect_marks"`);
    await queryRunner.query(`DROP TABLE "chat_messages"`);
    await queryRunner.query(`DROP TABLE "round_votes"`);
    await queryRunner.query(`DROP TABLE "game_rounds"`);
    await queryRunner.query(`DROP TABLE "room_players"`);
    await queryRunner.query(`DROP TABLE "rooms"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
