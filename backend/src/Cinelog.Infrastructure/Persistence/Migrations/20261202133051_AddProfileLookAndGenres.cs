using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cinelog.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddProfileLookAndGenres : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "accent_color",
                table: "users",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "banner_title_id",
                table: "users",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<int[]>(
                name: "genre_ids",
                table: "titles",
                type: "integer[]",
                nullable: false,
                defaultValueSql: "'{}'::integer[]");

            migrationBuilder.CreateIndex(
                name: "ix_users_banner_title_id",
                table: "users",
                column: "banner_title_id");

            migrationBuilder.AddForeignKey(
                name: "fk_users_titles_banner_title_id",
                table: "users",
                column: "banner_title_id",
                principalTable: "titles",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_users_titles_banner_title_id",
                table: "users");

            migrationBuilder.DropIndex(
                name: "ix_users_banner_title_id",
                table: "users");

            migrationBuilder.DropColumn(
                name: "accent_color",
                table: "users");

            migrationBuilder.DropColumn(
                name: "banner_title_id",
                table: "users");

            migrationBuilder.DropColumn(
                name: "genre_ids",
                table: "titles");
        }
    }
}
