using System.Text;
using GroceryApi.Data;
using GroceryApi.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Scalar.AspNetCore;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);

// Add Database Context
// var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
var connectionStringBuilder = new NpgsqlConnectionStringBuilder
{
    Host = builder.Configuration["DB_HOST"],
    Port = 5432,
    Database = builder.Configuration["DB_NAME"],
    Username = builder.Configuration["DB_USER"],
    Password = builder.Configuration["DB_PASSWORD"],
    SslMode = SslMode.Require
};

var connectionString = connectionStringBuilder.ConnectionString;

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString));

// Add JWT Authentication
var jwtKey = builder.Configuration["Jwt:Key"] ?? "SUPER_SECRET_KEY_FOR_GROCERY_API_PRICE_WATCHER_2026";
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "GroceryApi",
            ValidAudience = builder.Configuration["Jwt:Audience"] ?? "GroceryApp",
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddControllers();

// Register Background Alert Service
builder.Services.AddHostedService<PriceAlertBackgroundService>();


// Register Basket Optimizer Service
builder.Services.AddScoped<BasketOptimizerService>();


// Register OpenAPI & CORS
builder.Services.AddOpenApi();
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowLocalFrontend", policy =>
    {
        policy.WithOrigins("http://localhost:3000", "http://localhost:5173", "http://localhost:4200", "https://grocery-webapp-bvvk.onrender.com")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();


using var scope = app.Services.CreateScope();
var MainDb = scope.ServiceProvider.GetRequiredService<AppDbContext>();
MainDb.Database.Migrate();//create and add migrations to db



if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference(options => options.WithTitle("Grocery Scraper API"));
}

app.UseHttpsRedirection();
app.UseCors("AllowLocalFrontend");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
