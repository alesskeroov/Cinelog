using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cinelog.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddUserLists : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "user_lists",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    owner_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    is_public = table.Column<bool>(type: "boolean", nullable: false),
                    version = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_user_lists", x => x.id);
                    table.ForeignKey(
                        name: "fk_user_lists_users_owner_id",
                        column: x => x.owner_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "user_list_items",
                columns: table => new
                {
                    list_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title_id = table.Column<Guid>(type: "uuid", nullable: false),
                    position = table.Column<int>(type: "integer", nullable: false),
                    note = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    added_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_user_list_items", x => new { x.list_id, x.title_id });
                    table.ForeignKey(
                        name: "fk_user_list_items_titles_title_id",
                        column: x => x.title_id,
                        principalTable: "titles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_user_list_items_user_lists_list_id",
                        column: x => x.list_id,
                        principalTable: "user_lists",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_user_list_items_list_id_position",
                table: "user_list_items",
                columns: new[] { "list_id", "position" });

            migrationBuilder.CreateIndex(
                name: "ix_user_list_items_title_id",
                table: "user_list_items",
                column: "title_id");

            migrationBuilder.CreateIndex(
                name: "ix_user_lists_is_public_created_at",
                table: "user_lists",
                columns: new[] { "is_public", "created_at" });

            migrationBuilder.CreateIndex(
                name: "ix_user_lists_owner_id_updated_at",
                table: "user_lists",
                columns: new[] { "owner_id", "updated_at" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "user_list_items");

            migrationBuilder.DropTable(
                name: "user_lists");
        }
    }
}
