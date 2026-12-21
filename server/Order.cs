using System.Text.Json;

namespace CustomerAccount.Api;

internal sealed record Payer(
    string Name, string Inn, string Kpp, string Address, string Email, bool IsFictional, string Note);

internal sealed record Invoice(
    string Number, string Filename, string Url, bool IsTraining, string Note);

internal sealed record OrderItem(
    int Id, string ClientName, string? SupplierName, string? SupplierSku, int Quantity, string Unit,
    long? UnitPriceKopecks, long? LineTotalKopecks, string? ShippingEta, string Status)
{
    public bool IsValid() => Quantity > 0 && Status switch
    {
        "matched" => !string.IsNullOrWhiteSpace(SupplierName)
            && !string.IsNullOrWhiteSpace(SupplierSku)
            && UnitPriceKopecks is >= 0
            && LineTotalKopecks == checked(Quantity * UnitPriceKopecks),
        "pending" => SupplierName is null && SupplierSku is null
            && UnitPriceKopecks is null && LineTotalKopecks is null,
        _ => false
    };
}

internal sealed record Order(
    string Number, string PaymentStatus, int ProcessedCount, int TotalCount, string Currency,
    long TotalKopecks, Payer Payer, Invoice Invoice, OrderItem[] Items, string ProcessingNote)
{
    // У обеих сборок один источник. Ошибка в данных должна обнаружиться до публикации счёта.
    public static async Task<Order> LoadAsync(string path)
    {
        await using var stream = File.OpenRead(path);
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web)
        {
            RespectNullableAnnotations = true,
            RespectRequiredConstructorParameters = true
        };
        var order = await JsonSerializer.DeserializeAsync<Order>(stream, options)
            ?? throw new InvalidDataException("Пустая заявка");

        if (!order.Payer.IsFictional || !order.Invoice.IsTraining || order.Currency != "RUB"
            || order.TotalCount != order.Items.Length
            || order.Items.DistinctBy(item => item.Id).Count() != order.TotalCount
            || order.Items.Any(item => !item.IsValid())
            || order.Items.Count(item => item.Status == "matched") != order.ProcessedCount
            || order.Items.Sum(item => item.LineTotalKopecks) != order.TotalKopecks)
        {
            throw new InvalidDataException("Проверьте реквизиты, позиции и итог учебной заявки");
        }

        return order with
        {
            Invoice = order.Invoice with { Url = $"/api/orders/{order.Number}/invoice/pdf" }
        };
    }
}
