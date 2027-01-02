import { MigrationInterface, QueryRunner } from "typeorm";

export class AddProduct1794237437872 implements MigrationInterface {
  name = "AddProduct1794237437872";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "product" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying NOT NULL, "slug" character varying NOT NULL, "description" character varying NOT NULL, "slogan" character varying, "targetAudience" character varying, "links" text, "isArchived" boolean NOT NULL DEFAULT false, "deletedAt" TIMESTAMP, "createdById" uuid NOT NULL, CONSTRAINT "PK_bebc9158e480b949565b4dc7a82" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_1530ce31e4c4c9ed0e2af02679" ON "product" ("slug") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "product" ADD CONSTRAINT "FK_806302f2d4da2a0c27eedbf34fe" FOREIGN KEY ("createdById") REFERENCES "association"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "product" DROP CONSTRAINT "FK_806302f2d4da2a0c27eedbf34fe"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_1530ce31e4c4c9ed0e2af02679"`,
    );
    await queryRunner.query(`DROP TABLE "product"`);
  }
}
