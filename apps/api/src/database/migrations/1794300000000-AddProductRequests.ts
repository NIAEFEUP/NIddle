import { MigrationInterface, QueryRunner } from "typeorm";

export class AddProductRequests1794300000000 implements MigrationInterface {
  name = "AddProductRequests1794300000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "request" ADD "targetProductId" uuid`);
    await queryRunner.query(
      `ALTER TYPE "public"."request_type_enum" RENAME TO "request_type_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."request_type_enum" AS ENUM('Service', 'Event', 'Product')`,
    );
    await queryRunner.query(
      `ALTER TABLE "request" ALTER COLUMN "type" TYPE "public"."request_type_enum" USING "type"::"text"::"public"."request_type_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."request_type_enum_old"`);
    await queryRunner.query(
      `ALTER TABLE "request" ADD CONSTRAINT "FK_b09b715402c4e50147d37ca9572" FOREIGN KEY ("targetProductId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "request" DROP CONSTRAINT "FK_b09b715402c4e50147d37ca9572"`,
    );
    // Product requests cannot exist without the 'Product' enum value.
    await queryRunner.query(`DELETE FROM "request" WHERE "type" = 'Product'`);
    await queryRunner.query(
      `CREATE TYPE "public"."request_type_enum_old" AS ENUM('Service', 'Event')`,
    );
    await queryRunner.query(
      `ALTER TABLE "request" ALTER COLUMN "type" TYPE "public"."request_type_enum_old" USING "type"::"text"::"public"."request_type_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."request_type_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."request_type_enum_old" RENAME TO "request_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "request" DROP COLUMN "targetProductId"`,
    );
  }
}
