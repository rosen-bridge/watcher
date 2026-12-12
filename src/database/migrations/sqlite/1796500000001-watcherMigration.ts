import {
  MigrationInterface,
  QueryRunner,
} from '@rosen-bridge/extended-typeorm';

export class WatcherMigration1796500000001 implements MigrationInterface {
  name = 'WatcherMigration1796500000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "temporary_observation_status_entity" (
                "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
                "status" varchar CHECK(
                    "status" IN (
                        'timeout',
                        'not_committed',
                        'commitment_sent',
                        'committed',
                        'reveal_sent',
                        'revealed'
                    )
                ) NOT NULL,
                "observationId" integer,
                CONSTRAINT "REL_0a64720aa46fb4fd199a0285df" UNIQUE ("observationId"),
                CONSTRAINT "FK_0a64720aa46fb4fd199a0285df2" FOREIGN KEY ("observationId") REFERENCES "observation_entity" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
            )
        `);
    await queryRunner.query(`
            INSERT INTO "temporary_observation_status_entity"(
                    "id",
                    "status",
                    "observationId"
                )
            SELECT "id",
                "status",
                "observationId"
            FROM "observation_status_entity"
        `);
    await queryRunner.query(`
            DROP TABLE "observation_status_entity"
        `);
    await queryRunner.query(`
            ALTER TABLE "temporary_observation_status_entity"
                RENAME TO "observation_status_entity"
        `);

    await queryRunner.query(`
            CREATE TABLE "temporary_tx_entity" (
                "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
                "creationTime" integer NOT NULL,
                "updateBlock" integer NOT NULL,
                "type" varchar CHECK(
                    "type" IN (
                        'commitment',
                        'trigger',
                        'detach',
                        'redeem',
                        'permit',
                        'reward'
                    )
                ) NOT NULL,
                "txId" varchar NOT NULL,
                "txSerialized" varchar NOT NULL,
                "deleted" boolean NOT NULL,
                "isValid" boolean NOT NULL DEFAULT (1),
                "observationId" integer,
                CONSTRAINT "FK_b5b6231b330927b9625ef8560de" FOREIGN KEY ("observationId") REFERENCES "observation_entity" ("id") ON DELETE SET NULL ON UPDATE NO ACTION
            )
        `);
    await queryRunner.query(`
            INSERT INTO "temporary_tx_entity"(
                    "id",
                    "creationTime",
                    "updateBlock",
                    "type",
                    "txId",
                    "txSerialized",
                    "deleted",
                    "isValid",
                    "observationId"
                )
            SELECT "id",
                "creationTime",
                "updateBlock",
                "type",
                "txId",
                "txSerialized",
                "deleted",
                "isValid",
                "observationId"
            FROM "tx_entity"
        `);
    await queryRunner.query(`
            DROP TABLE "tx_entity"
        `);
    await queryRunner.query(`
            ALTER TABLE "temporary_tx_entity"
                RENAME TO "tx_entity"
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "temporary_tx_entity" (
                "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
                "creationTime" integer NOT NULL,
                "updateBlock" integer NOT NULL,
                "type" varchar CHECK(
                    "type" IN (
                        'commitment',
                        'trigger',
                        'detach',
                        'redeem',
                        'permit',
                        'reward'
                    )
                ) NOT NULL,
                "txId" varchar NOT NULL,
                "txSerialized" varchar NOT NULL,
                "deleted" boolean NOT NULL,
                "isValid" boolean NOT NULL DEFAULT (1),
                "observationId" integer,
                CONSTRAINT "FK_b5b6231b330927b9625ef8560de" FOREIGN KEY ("observationId") REFERENCES "observation_entity" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
            )
        `);
    await queryRunner.query(`
            INSERT INTO "temporary_tx_entity"(
                    "id",
                    "creationTime",
                    "updateBlock",
                    "type",
                    "txId",
                    "txSerialized",
                    "deleted",
                    "isValid",
                    "observationId"
                )
            SELECT "id",
                "creationTime",
                "updateBlock",
                "type",
                "txId",
                "txSerialized",
                "deleted",
                "isValid",
                "observationId"
            FROM "tx_entity"
        `);
    await queryRunner.query(`
            DROP TABLE "tx_entity"
        `);
    await queryRunner.query(`
            ALTER TABLE "temporary_tx_entity"
                RENAME TO "tx_entity"
        `);

    await queryRunner.query(`
            CREATE TABLE "temporary_observation_status_entity" (
                "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
                "status" varchar CHECK(
                    "status" IN (
                        'timeout',
                        'not_committed',
                        'commitment_sent',
                        'committed',
                        'reveal_sent',
                        'revealed'
                    )
                ) NOT NULL,
                "observationId" integer,
                CONSTRAINT "REL_0a64720aa46fb4fd199a0285df" UNIQUE ("observationId"),
                CONSTRAINT "FK_0a64720aa46fb4fd199a0285df2" FOREIGN KEY ("observationId") REFERENCES "observation_entity" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
            )
        `);
    await queryRunner.query(`
            INSERT INTO "temporary_observation_status_entity"(
                    "id",
                    "status",
                    "observationId"
                )
            SELECT "id",
                "status",
                "observationId"
            FROM "observation_status_entity"
        `);
    await queryRunner.query(`
            DROP TABLE "observation_status_entity"
        `);
    await queryRunner.query(`
            ALTER TABLE "temporary_observation_status_entity"
                RENAME TO "observation_status_entity"
        `);
  }
}
