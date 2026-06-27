using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Rb.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddVariantCustomBlocks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CustomBlocks",
                table: "ResumeVariants",
                type: "jsonb",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CustomBlocks",
                table: "ResumeVariants");
        }
    }
}
