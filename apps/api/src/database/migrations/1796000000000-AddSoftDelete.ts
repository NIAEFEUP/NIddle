import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddSoftDelete1796000000000 implements MigrationInterface {
  name = "AddSoftDelete1796000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "event" ADD "deletedAt" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "service" ADD "deletedAt" TIMESTAMP`);
    await queryRunner.query(
      `ALTER TABLE "association" ADD "deletedAt" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // irreversible: without "deletedAt" these rows would look active again
    await queryRunner.query(
      `DELETE FROM "schedule" WHERE "serviceId" IN (SELECT "id" FROM "service" WHERE "deletedAt" IS NOT NULL)`,
    );
    await queryRunner.query(
      `DELETE FROM "service" WHERE "deletedAt" IS NOT NULL`,
    );
    await queryRunner.query(
      `DELETE FROM "event" WHERE "deletedAt" IS NOT NULL`,
    );
    await queryRunner.query(
      `DELETE FROM "association" WHERE "deletedAt" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "association" DROP COLUMN "deletedAt"`,
    );
    await queryRunner.query(`ALTER TABLE "service" DROP COLUMN "deletedAt"`);
    await queryRunner.query(`ALTER TABLE "event" DROP COLUMN "deletedAt"`);
  }
}
