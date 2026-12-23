using System.Net;
using System.Net.Mail;
using Blog.Core.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace Blog.Infrastructure.Services;

public class SmtpEmailService : IEmailService
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<SmtpEmailService> _logger;

    public SmtpEmailService(IConfiguration configuration, ILogger<SmtpEmailService> logger)
    {
        _configuration = configuration;
        _logger = logger;
    }

    public async Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken cancellationToken = default)
    {
        var enabled = bool.TryParse(_configuration["Email:Enabled"], out var isEnabled) && isEnabled;
        var host = _configuration["Email:Host"];

        if (!enabled || string.IsNullOrWhiteSpace(host))
        {
            _logger.LogInformation(
                "Email delivery disabled (Email:Enabled=false or Email:Host empty). Would send to {To} | Subject: {Subject}",
                toEmail,
                subject);
            return;
        }

        var port = int.TryParse(_configuration["Email:Port"], out var parsedPort) ? parsedPort : 587;
        var enableSsl = !bool.TryParse(_configuration["Email:EnableSsl"], out var parsedSsl) || parsedSsl;
        var from = _configuration["Email:From"] ?? "noreply@techpulse.dev";
        var fromName = _configuration["Email:FromName"] ?? "TechPulse";
        var username = _configuration["Email:Username"];
        var password = _configuration["Email:Password"];

        using var message = new MailMessage
        {
            From = new MailAddress(from, fromName),
            Subject = subject,
            Body = htmlBody,
            IsBodyHtml = true
        };
        message.To.Add(toEmail);

        using var client = new SmtpClient(host, port)
        {
            EnableSsl = enableSsl
        };

        if (!string.IsNullOrWhiteSpace(username))
        {
            client.Credentials = new NetworkCredential(username, password);
        }

        await client.SendMailAsync(message, cancellationToken);
        _logger.LogInformation("Sent email to {To} | Subject: {Subject}", toEmail, subject);
    }
}
