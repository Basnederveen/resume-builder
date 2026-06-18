namespace Rb.Api.Services.Admin;

public static class AdminServiceCollectionExtensions
{
    public static IServiceCollection AddAdminServices(this IServiceCollection services)
    {
        services.AddSingleton<IAdminAuthService, AdminAuthService>();
        services.AddScoped<IAdminDashboardService, AdminDashboardService>();
        services.AddScoped<IAdminUsersService, AdminUsersService>();
        services.AddScoped<IAdminTemplatesService, AdminTemplatesService>();
        services.AddScoped<IAdminBillingService, AdminBillingService>();
        return services;
    }
}
