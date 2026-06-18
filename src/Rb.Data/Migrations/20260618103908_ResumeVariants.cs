using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Rb.Data.Migrations
{
    /// <inheritdoc />
    public partial class ResumeVariants : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ResumeVariants",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "text", nullable: false),
                    TargetRole = table.Column<string>(type: "text", nullable: true),
                    TargetCompany = table.Column<string>(type: "text", nullable: true),
                    TemplateId = table.Column<Guid>(type: "uuid", nullable: true),
                    ThemeJson = table.Column<string>(type: "text", nullable: true),
                    OverrideHeadline = table.Column<string>(type: "text", nullable: true),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    DeletedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ResumeVariants", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ResumeVariantItems",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    VariantId = table.Column<Guid>(type: "uuid", nullable: false),
                    ItemType = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    ItemId = table.Column<Guid>(type: "uuid", nullable: false),
                    IsIncluded = table.Column<bool>(type: "boolean", nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false),
                    OverrideText = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ResumeVariantItems", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ResumeVariantItems_ResumeVariants_VariantId",
                        column: x => x.VariantId,
                        principalTable: "ResumeVariants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ResumeVariantItems_VariantId_ItemType",
                table: "ResumeVariantItems",
                columns: new[] { "VariantId", "ItemType" });

            migrationBuilder.CreateIndex(
                name: "IX_ResumeVariants_UserId",
                table: "ResumeVariants",
                column: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ResumeVariantItems");

            migrationBuilder.DropTable(
                name: "ResumeVariants");
        }
    }
}
