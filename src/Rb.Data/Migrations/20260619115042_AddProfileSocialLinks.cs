using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Rb.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddProfileSocialLinks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LinkedInUrl",
                table: "Profiles");

            migrationBuilder.AddColumn<string>(
                name: "SocialLinks",
                table: "Profiles",
                type: "jsonb",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "SocialLinks",
                table: "Profiles");

            migrationBuilder.AddColumn<string>(
                name: "LinkedInUrl",
                table: "Profiles",
                type: "text",
                nullable: true);
        }
    }
}
