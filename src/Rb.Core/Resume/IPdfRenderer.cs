namespace Rb.Core.Resume;

public interface IPdfRenderer
{
    /// Renders a full HTML document to an A4 PDF.
    Task<byte[]> RenderPdfAsync(string html, CancellationToken ct = default);
}
