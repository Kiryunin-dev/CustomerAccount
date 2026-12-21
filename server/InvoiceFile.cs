namespace CustomerAccount.Api;

internal sealed class InvoiceFile(string directory, Invoice invoice)
{
    // Путь к файлу задают данные поставки. Номер из HTTP-запроса в него не попадает.
    private readonly string path = Path.Combine(directory, Path.GetFileName(invoice.Filename));

    public bool IsAvailable() => new FileInfo(path) is { Exists: true, Length: > 0 };

    public IResult Download()
    {
        try
        {
            var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read,
                bufferSize: 64 * 1024, FileOptions.Asynchronous | FileOptions.SequentialScan);

            // ASP.NET Core закроет поток после отправки ответа или отключения клиента.
            return TypedResults.File(stream, "application/pdf", $"{invoice.Number}.pdf",
                enableRangeProcessing: true);
        }
        catch (IOException error) when (error is FileNotFoundException or DirectoryNotFoundException)
        {
            return Results.Problem(statusCode: StatusCodes.Status404NotFound, title: "Счёт не найден");
        }
    }
}
