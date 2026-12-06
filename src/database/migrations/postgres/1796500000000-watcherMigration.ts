import {
  MigrationInterface,
  QueryRunner,
} from '@rosen-bridge/extended-typeorm';

export class WatcherMigration1796500000000 implements MigrationInterface {
  name = 'WatcherMigration1796500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "observation_status_entity" DROP CONSTRAINT "FK_0a64720aa46fb4fd199a0285df2"
        `);
    await queryRunner.query(`
            ALTER TABLE "tx_entity" DROP CONSTRAINT "FK_b5b6231b330927b9625ef8560de"
        `);
    await queryRunner.query(`
            ALTER TABLE "observation_status_entity"
            ADD CONSTRAINT "FK_0a64720aa46fb4fd199a0285df2" FOREIGN KEY ("observationId") REFERENCES "observation_entity"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "tx_entity"
            ADD CONSTRAINT "FK_b5b6231b330927b9625ef8560de" FOREIGN KEY ("observationId") REFERENCES "observation_entity"("id") ON DELETE SET NULL ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "tx_entity" DROP CONSTRAINT "FK_b5b6231b330927b9625ef8560de"
        `);
    await queryRunner.query(`
            ALTER TABLE "observation_status_entity" DROP CONSTRAINT "FK_0a64720aa46fb4fd199a0285df2"
        `);
    await queryRunner.query(`
            ALTER TABLE "tx_entity"
            ADD CONSTRAINT "FK_b5b6231b330927b9625ef8560de" FOREIGN KEY ("observationId") REFERENCES "observation_entity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "observation_status_entity"
            ADD CONSTRAINT "FK_0a64720aa46fb4fd199a0285df2" FOREIGN KEY ("observationId") REFERENCES "observation_entity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
  }
}
