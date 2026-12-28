import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddLocationToEvent1794238439260 implements MigrationInterface {
  name = "AddLocationToEvent1794238439260";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" ADD "location" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "event" DROP COLUMN "location"`);
  }
}
