using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using Blog.Core.DTOs;
using Blog.Core.Interfaces;
using Microsoft.Extensions.Configuration;

namespace Blog.Infrastructure.Services;

public class LocalMediaStorageService : IMediaStorageService
{
    private readonly string _uploadsDir;

    public LocalMediaStorageService(string webRootPath)
    {
        _uploadsDir = Path.Combine(webRootPath, "uploads");
        Directory.CreateDirectory(_uploadsDir);
    }

    public async Task<UploadResultDto> SaveImageAsync(
        Stream content,
        string extension,
        string contentType,
        long length,
        CancellationToken cancellationToken = default)
    {
        Directory.CreateDirectory(_uploadsDir);
        var fileName = $"{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(_uploadsDir, fileName);

        await using (var output = File.Create(filePath))
        {
            await content.CopyToAsync(output, cancellationToken);
        }

        return new UploadResultDto
        {
            Url = $"/uploads/{fileName}",
            FileName = fileName,
            Size = length
        };
    }
}

public class AzureBlobMediaStorageService : IMediaStorageService
{
    private readonly BlobContainerClient _container;
    private readonly string? _publicBaseUrl;

    public AzureBlobMediaStorageService(IConfiguration configuration)
    {
        var connectionString = configuration["Storage:AzureBlob:ConnectionString"];
        var containerName = configuration["Storage:AzureBlob:ContainerName"] ?? "blog-uploads";
        _publicBaseUrl = configuration["Storage:AzureBlob:PublicBaseUrl"]?.TrimEnd('/');

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "Storage:AzureBlob:ConnectionString must be configured when Storage:Provider is set to AzureBlob.");
        }

        _container = new BlobContainerClient(connectionString, containerName);
    }

    public async Task<UploadResultDto> SaveImageAsync(
        Stream content,
        string extension,
        string contentType,
        long length,
        CancellationToken cancellationToken = default)
    {
        await _container.CreateIfNotExistsAsync(PublicAccessType.Blob, cancellationToken: cancellationToken);
        var fileName = $"{Guid.NewGuid():N}{extension}";
        var blobClient = _container.GetBlobClient(fileName);

        await blobClient.UploadAsync(
            content,
            new BlobUploadOptions
            {
                HttpHeaders = new BlobHttpHeaders { ContentType = contentType }
            },
            cancellationToken);

        var url = !string.IsNullOrWhiteSpace(_publicBaseUrl)
            ? $"{_publicBaseUrl}/{fileName}"
            : blobClient.Uri.ToString();

        return new UploadResultDto
        {
            Url = url,
            FileName = fileName,
            Size = length
        };
    }
}
