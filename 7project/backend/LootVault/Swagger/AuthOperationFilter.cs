using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace LootVault.Swagger
{
    public class AuthOperationFilter : IOperationFilter
    {
        public void Apply(OpenApiOperation operation, OperationFilterContext context)
        {
            // Look for [Authorize] / [AllowAnonymous] on method and controller
            var methodAttrs = context.MethodInfo.GetCustomAttributes(true);
            var classAttrs  = context.MethodInfo.DeclaringType?.GetCustomAttributes(true) ?? [];

            var authorizeAttrs = methodAttrs
                .Concat(classAttrs)
                .OfType<AuthorizeAttribute>()
                .ToArray();

            var allowAnon = methodAttrs
                .Concat(classAttrs)
                .OfType<AllowAnonymousAttribute>()
                .Any();

            if (allowAnon || authorizeAttrs.Length == 0)
                return;

            operation.Security ??= new List<OpenApiSecurityRequirement>();

            var scheme = new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = JwtBearerDefaults.AuthenticationScheme
                }
            };

            operation.Security.Add(new OpenApiSecurityRequirement
            {
                [scheme] = Array.Empty<string>()
            });

            var roles = authorizeAttrs
                .SelectMany(a => (a.Roles ?? string.Empty)
                    .Split(',', StringSplitOptions.RemoveEmptyEntries))
                .Select(r => r.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToArray();

            var baseDesc = operation.Description ?? string.Empty;
            if (!string.IsNullOrWhiteSpace(baseDesc))
                baseDesc += "<br/><br/>";

            if (roles.Length == 0)
            {
                baseDesc += "<b>Authorization:</b> Requires an authenticated user.";
            }
            else
            {
                baseDesc += $"<b>Authorization:</b> Requires authenticated user with role(s): <code>{string.Join(", ", roles)}</code>.";
            }

            operation.Description = baseDesc;
        }
    }
}
