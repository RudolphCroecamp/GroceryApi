using System.Net.Http.Json;
using System.Text.Json;

namespace GroceryApi.Services;

public sealed class OllamaService
{
    private readonly HttpClient _http;
    private readonly IConfiguration _configuration;

    public OllamaService(HttpClient http, IConfiguration configuration)
    {
        _http = http;
        _configuration = configuration;
        _http.BaseAddress = new Uri(configuration["Ollama:BaseUrl"] ?? "http://localhost:11434");
        _http.Timeout = TimeSpan.FromSeconds(configuration.GetValue<int?>("Ollama:TimeoutSeconds") ?? 120);
    }

    public async Task<string> AskAsync(string systemPrompt, string userPrompt, CancellationToken ct = default)
    {
        var payload = new
        {
            model = _configuration["Ollama:Model"] ?? "qwen3:4b",
            messages = new[]
            {
                new { role = "system", content = systemPrompt },
                new { role = "user", content = userPrompt }
            },
            stream = false,
            keep_alive = _configuration["Ollama:KeepAlive"] ?? "10m",
            options = new
            {
                temperature = _configuration.GetValue<double?>("Ollama:Temperature") ?? 0.2,
                num_predict = _configuration.GetValue<int?>("Ollama:NumPredict") ?? 220
            }
        };

        using var response = await _http.PostAsJsonAsync("/api/chat", payload, ct);
        response.EnsureSuccessStatusCode();
        await using var stream = await response.Content.ReadAsStreamAsync(ct);
        using var json = await JsonDocument.ParseAsync(stream, cancellationToken: ct);
        return json.RootElement.GetProperty("message").GetProperty("content").GetString()?.Trim() ?? string.Empty;
    }
}
