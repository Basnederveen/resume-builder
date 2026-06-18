using Microsoft.AspNetCore.Mvc;
using Rb.Contracts.Library;
using Rb.Core.Auth;
using Rb.Core.Entities;
using Rb.Data;

namespace Rb.Api.Controllers;

[Route("api/v1/library/experiences")]
public sealed class ExperiencesController(ResumeDbContext db, ICurrentUser me)
    : OwnedCrudController<Experience, ExperienceDto, ExperienceInput>(db, me)
{
    protected override ExperienceDto ToDto(Experience e) =>
        new(e.Id, e.Company, e.Role, e.Location, e.StartDate, e.EndDate, e.EmploymentType, e.SortOrder);

    protected override void Apply(ExperienceInput i, Experience e)
    {
        e.Company = i.Company.Trim();
        e.Role = i.Role.Trim();
        e.Location = i.Location;
        e.StartDate = i.StartDate;
        e.EndDate = i.EndDate;
        e.EmploymentType = i.EmploymentType;
    }
}

[Route("api/v1/library/projects")]
public sealed class ProjectsController(ResumeDbContext db, ICurrentUser me)
    : OwnedCrudController<Project, ProjectDto, ProjectInput>(db, me)
{
    protected override ProjectDto ToDto(Project e) =>
        new(e.Id, e.Name, e.Client, e.Url, e.StartDate, e.EndDate, e.Summary, e.SortOrder);

    protected override void Apply(ProjectInput i, Project e)
    {
        e.Name = i.Name.Trim();
        e.Client = i.Client;
        e.Url = i.Url;
        e.StartDate = i.StartDate;
        e.EndDate = i.EndDate;
        e.Summary = i.Summary;
    }
}

[Route("api/v1/library/education")]
public sealed class EducationController(ResumeDbContext db, ICurrentUser me)
    : OwnedCrudController<Education, EducationDto, EducationInput>(db, me)
{
    protected override EducationDto ToDto(Education e) =>
        new(e.Id, e.School, e.Degree, e.Field, e.StartDate, e.EndDate, e.Notes, e.SortOrder);

    protected override void Apply(EducationInput i, Education e)
    {
        e.School = i.School.Trim();
        e.Degree = i.Degree;
        e.Field = i.Field;
        e.StartDate = i.StartDate;
        e.EndDate = i.EndDate;
        e.Notes = i.Notes;
    }
}

[Route("api/v1/library/skills")]
public sealed class SkillsController(ResumeDbContext db, ICurrentUser me)
    : OwnedCrudController<Skill, SkillDto, SkillInput>(db, me)
{
    protected override SkillDto ToDto(Skill e) =>
        new(e.Id, e.Name, e.Category, e.Level, e.SortOrder);

    protected override void Apply(SkillInput i, Skill e)
    {
        e.Name = i.Name.Trim();
        e.Category = i.Category;
        e.Level = i.Level;
    }
}

[Route("api/v1/library/tags")]
public sealed class TagsController(ResumeDbContext db, ICurrentUser me)
    : OwnedCrudController<Tag, TagDto, TagInput>(db, me)
{
    protected override TagDto ToDto(Tag e) => new(e.Id, e.Name, e.SortOrder);

    protected override void Apply(TagInput i, Tag e) => e.Name = i.Name.Trim();
}
