using System.Text.Json;
using GroceryApi.Services;
using Microsoft.AspNetCore.Mvc;

namespace GroceryApi.Controllers;

[ApiController]
[Route("api/ai")]
public sealed class AiController : ControllerBase
{
    private readonly OllamaService _ollama;
    private readonly ProductService _products;

    public AiController(OllamaService ollama, ProductService products)
    {
        _ollama = ollama;
        _products = products;
    }

    [HttpPost("ask")]
    public Task<IActionResult> Ask([FromBody] AiRequest request, CancellationToken ct) => GroceryAssistant(request, ct);

    [HttpPost("grocery-assistant")]
    public async Task<IActionResult> GroceryAssistant([FromBody] AiRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Prompt))
            return BadRequest(new { message = "Prompt cannot be empty." });

        try
        {
            // Query extraction is inexpensive, deterministic C#; this avoids spending
            // a second Ollama generation just to parse the customer's product name.
            var search = string.IsNullOrWhiteSpace(request.ProductSearch)
                ? ProductService.ExtractSearchTerms(request.Prompt)
                : ProductService.ExtractSearchTerms(request.ProductSearch) ?? request.ProductSearch.Trim();

            var result = string.IsNullOrWhiteSpace(search)
                ? new ProductSearchResult("", new List<AiProduct>(), new List<StorePriceComparison>())
                : await _products.SearchAsync(search, ct);

            var groundedData = JsonSerializer.Serialize(new
            {
                products = result.Products,
                retailerPriceComparison = result.PriceComparisons
            });

            const string systemPrompt = """
                You are GroceryApi's South African grocery price assistant.
                Answer using ONLY the PostgreSQL data supplied in the user message.
                The database results are the only evidence available. Never invent products,
                retailers, prices, stock status, discounts, savings, unit sizes or dates.
                Prices are South African rand (ZAR). Store names must be copied as supplied.
                Product offers marked InStock=false are unavailable and must not be described
                as purchasable. The server has calculated price-per-100g or price-per-100ml
                when the product's unit is known; use those values rather than doing arithmetic.
                Do not compare grams with millilitres. Distinguish package price from unit price.
                If results contain irrelevant similarly named products, answer only about
                products that genuinely match the customer's request. If no relevant product
                is supplied, clearly say the database search found no matching product.
                Keep the answer direct and reasonably brief. Never mention Walmart unless it
                is explicitly present in the supplied database records.
                """;

            var userPrompt = $"Customer question: {request.Prompt}\nSearch terms used: {search ?? "(none)"}\n\n" +
                             "Calculated PostgreSQL product and offer results:\n" + groundedData;

            var answer = await _ollama.AskAsync(systemPrompt, userPrompt, ct);
            return Ok(new
            {
                answer,
                dataSource = "GroceryApi PostgreSQL: MasterProducts + RetailerOffers",
                productSearch = search,
                matchedProducts = result.Products.Count,
                databaseProducts = result.Products,
                priceComparisons = result.PriceComparisons
            });
        }
        catch (HttpRequestException)
        {
            return StatusCode(503, new { message = "Cannot reach Ollama. Check Ollama:BaseUrl and ensure Ollama is running." });
        }
        catch (TaskCanceledException) when (!ct.IsCancellationRequested)
        {
            return StatusCode(504, new { message = "Qwen request timed out." });
        }
    }
}

public sealed class AiRequest
{
    public string Prompt { get; set; } = string.Empty;
    public string? ProductSearch { get; set; }
}
