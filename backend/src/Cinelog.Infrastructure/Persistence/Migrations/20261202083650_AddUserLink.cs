using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cinelog.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddUserLink : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "link",
                table: "users",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "link",
                table: "users");
        }
    }
}
