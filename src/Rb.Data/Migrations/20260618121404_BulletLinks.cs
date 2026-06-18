using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Rb.Data.Migrations
{
    /// <inheritdoc />
    public partial class BulletLinks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_ContentBlocks_UserId_OwnerType_OwnerId",
                table: "ContentBlocks");

            migrationBuilder.DropColumn(
                name: "OwnerId",
                table: "ContentBlocks");

            migrationBuilder.DropColumn(
                name: "OwnerType",
                table: "ContentBlocks");

            migrationBuilder.CreateTable(
                name: "BlockLinks",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    BlockId = table.Column<Guid>(type: "uuid", nullable: false),
                    OwnerType = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    OwnerId = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    DeletedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BlockLinks", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BlockLinks_ContentBlocks_BlockId",
                        column: x => x.BlockId,
                        principalTable: "ContentBlocks",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_BlockLinks_BlockId",
                table: "BlockLinks",
                column: "BlockId");

            migrationBuilder.CreateIndex(
                name: "IX_BlockLinks_UserId",
                table: "BlockLinks",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_BlockLinks_UserId_OwnerType_OwnerId",
                table: "BlockLinks",
                columns: new[] { "UserId", "OwnerType", "OwnerId" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BlockLinks");

            migrationBuilder.AddColumn<Guid>(
                name: "OwnerId",
                table: "ContentBlocks",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OwnerType",
                table: "ContentBlocks",
                type: "character varying(32)",
                maxLength: 32,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateIndex(
                name: "IX_ContentBlocks_UserId_OwnerType_OwnerId",
                table: "ContentBlocks",
                columns: new[] { "UserId", "OwnerType", "OwnerId" });
        }
    }
}
