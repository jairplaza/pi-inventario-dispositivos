import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRolesAndOwner1795645115431 implements MigrationInterface {
    name = 'AddRolesAndOwner1795645115431'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."users_rol_enum" AS ENUM('admin', 'soporte')`);
        await queryRunner.query(`ALTER TABLE "users" ADD "rol" "public"."users_rol_enum" NOT NULL DEFAULT 'soporte'`);
        await queryRunner.query(`ALTER TABLE "dispositivos" ADD "creado_por" uuid`);
        await queryRunner.query(`ALTER TABLE "dispositivos" ADD CONSTRAINT "FK_60e0f38285af42e46d8e328753a" FOREIGN KEY ("creado_por") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dispositivos" DROP CONSTRAINT "FK_60e0f38285af42e46d8e328753a"`);
        await queryRunner.query(`ALTER TABLE "dispositivos" DROP COLUMN "creado_por"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "rol"`);
        await queryRunner.query(`DROP TYPE "public"."users_rol_enum"`);
    }

}
