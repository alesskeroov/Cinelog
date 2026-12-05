using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Cinelog.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class SyncDisplayNameWithUserName : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Ayrıca "ad" artıq yoxdur: görünən ad hər kəsdə istifadəçi adına bərabər olur
            migrationBuilder.Sql("UPDATE users SET display_name = user_name WHERE display_name <> user_name;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {

        }
    }
}
