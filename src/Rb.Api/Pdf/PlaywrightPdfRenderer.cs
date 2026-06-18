using Microsoft.Playwright;
using Rb.Core.Resume;

namespace Rb.Api.Pdf;

/// Renders HTML to PDF with a single shared headless Chromium instance.
/// Browser is launched lazily and reused; renders are throttled to cap memory use.
public sealed class PlaywrightPdfRenderer : IPdfRenderer, IAsyncDisposable
{
    private readonly SemaphoreSlim _initLock = new(1, 1);
    private readonly SemaphoreSlim _renderLock;
    private IPlaywright? _playwright;
    private IBrowser? _browser;

    public PlaywrightPdfRenderer(int maxConcurrentRenders = 2)
    {
        _renderLock = new SemaphoreSlim(maxConcurrentRenders, maxConcurrentRenders);
    }

    private async Task<IBrowser> GetBrowserAsync()
    {
        if (_browser is { IsConnected: true }) return _browser;
        await _initLock.WaitAsync();
        try
        {
            if (_browser is { IsConnected: true }) return _browser;
            _playwright ??= await Playwright.CreateAsync();
            _browser = await _playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions { Headless = true });
            return _browser;
        }
        finally
        {
            _initLock.Release();
        }
    }

    public async Task<byte[]> RenderPdfAsync(string html, CancellationToken ct = default)
    {
        await _renderLock.WaitAsync(ct);
        try
        {
            var browser = await GetBrowserAsync();
            // JS disabled: templates are pure markup, so this removes any script execution risk.
            await using var context = await browser.NewContextAsync(new BrowserNewContextOptions
            {
                JavaScriptEnabled = false,
            });
            var page = await context.NewPageAsync();
            await page.SetContentAsync(html, new PageSetContentOptions
            {
                WaitUntil = WaitUntilState.Load,
                Timeout = 15_000,
            });
            return await page.PdfAsync(new PagePdfOptions
            {
                Format = "A4",
                PrintBackground = true,
                Margin = new Margin { Top = "0", Bottom = "0", Left = "0", Right = "0" },
            });
        }
        finally
        {
            _renderLock.Release();
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_browser is not null) await _browser.DisposeAsync();
        _playwright?.Dispose();
    }
}
