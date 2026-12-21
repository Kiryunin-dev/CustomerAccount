using CustomerAccount.Api;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(options => options.AddServerHeader = false);
if (builder.Configuration["PORT"] is { Length: > 0 } port)
{
    builder.Configuration["HTTP_PORTS"] = port;
}
builder.Services.AddProblemDetails();

var data = Path.Combine(AppContext.BaseDirectory, "data");
var order = await Order.LoadAsync(Path.Combine(data, "order.json"));
var invoice = new InvoiceFile(data, order.Invoice);

var app = builder.Build();
app.UseExceptionHandler();
app.UseDefaultFiles();
app.UseStaticFiles();

app.MapGet("/health", () => invoice.IsAvailable()
    ? Results.Ok(new { status = "ready" })
    : Results.StatusCode(StatusCodes.Status503ServiceUnavailable));

var orders = app.MapGroup("/api/orders/{number}");
orders.MapGet("", (string number) => number == order.Number ? Results.Ok(order) : MissingOrder());
orders.MapMethods("/invoice/pdf", [HttpMethods.Get, HttpMethods.Head], (string number) =>
    number == order.Number ? invoice.Download() : MissingOrder());

app.Run();

static IResult MissingOrder() => Results.Problem(
    statusCode: StatusCodes.Status404NotFound, title: "Заявка не найдена");
