using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cinelog.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddProfileAndFavorites : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "is_discoverable",
                table: "users",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.CreateTable(
                name: "favorite_titles",
                columns: table => new
                {
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    position = table.Column<int>(type: "integer", nullable: false),
                    title_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_favorite_titles", x => new { x.user_id, x.position });
                    table.CheckConstraint("ck_favorite_titles_position", "position BETWEEN 1 AND 4");
                    table.ForeignKey(
                        name: "fk_favorite_titles_titles_title_id",
                        column: x => x.title_id,
                        principalTable: "titles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_favorite_titles_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_favorite_titles_title_id",
                table: "favorite_titles",
                column: "title_id");

            migrationBuilder.CreateIndex(
                name: "ix_favorite_titles_user_id_title_id",
                table: "favorite_titles",
                columns: new[] { "user_id", "title_id" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "favorite_titles");

            migrationBuilder.DropColumn(
                name: "is_discoverable",
                table: "users");
        }
    }
}
