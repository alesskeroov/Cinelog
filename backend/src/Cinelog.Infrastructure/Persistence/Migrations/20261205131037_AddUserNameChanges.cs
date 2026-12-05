using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cinelog.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddUserNameChanges : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "user_name_changes",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    old_user_name = table.Column<string>(type: "citext", maxLength: 30, nullable: false),
                    changed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_user_name_changes", x => x.id);
                    table.ForeignKey(
                        name: "fk_user_name_changes_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_user_name_changes_old_user_name",
                table: "user_name_changes",
                column: "old_user_name");

            migrationBuilder.CreateIndex(
                name: "ix_user_name_changes_user_id",
                table: "user_name_changes",
                column: "user_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "user_name_changes");
        }
    }
}
