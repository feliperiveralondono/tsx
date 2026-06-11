package com.tusistema.email;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.util.List;
import java.util.Map;
import java.util.Properties;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private final EmailSettingsRepository repository;
    private final DatabaseClient databaseClient;

    public EmailService(EmailSettingsRepository repository, DatabaseClient databaseClient) {
        this.repository = repository;
        this.databaseClient = databaseClient;
    }

    public static Map<String, ProviderDefaults> PROVIDERS = Map.ofEntries(
        Map.entry("AWS_SES", new ProviderDefaults("email-smtp.us-east-1.amazonaws.com", 587, true)),
        Map.entry("SENDGRID", new ProviderDefaults("smtp.sendgrid.net", 587, true)),
        Map.entry("MAILGUN", new ProviderDefaults("smtp.mailgun.org", 587, true)),
        Map.entry("MAILCHIMP", new ProviderDefaults("smtp.mandrillapp.com", 587, true)),
        Map.entry("POSTMARK", new ProviderDefaults("smtp.postmarkapp.com", 587, true)),
        Map.entry("BREVO", new ProviderDefaults("smtp-relay.brevo.com", 587, true)),
        Map.entry("SMTP", new ProviderDefaults("", 587, false))
    );

    public record ProviderDefaults(String host, int port, boolean tls) {}

    public record ProviderField(String key, String label, String type, boolean required, String placeholder, String defaultValue, List<String> options) {}

    public record ProviderInfo(String code, String name, String host, int port, List<ProviderField> fields) {
        public static ProviderInfo from(String code) {
            ProviderDefaults d = PROVIDERS.getOrDefault(code, new ProviderDefaults("", 587, false));
            String name = switch (code) {
                case "AWS_SES" -> "AWS SES";
                case "SENDGRID" -> "SendGrid";
                case "MAILGUN" -> "Mailgun";
                case "MAILCHIMP" -> "Mailchimp Mandrill";
                case "POSTMARK" -> "Postmark";
                case "BREVO" -> "Brevo (Sendinblue)";
                default -> "SMTP Genérico";
            };
            return new ProviderInfo(code, name, d.host(), d.port(), getFieldsForProvider(code));
        }
    }

    private static List<ProviderField> getFieldsForProvider(String code) {
        return switch (code) {
            case "AWS_SES" -> List.of(
                new ProviderField("smtpUsername", "Access Key ID", "text", true, "AKIA...", "", null),
                new ProviderField("smtpPassword", "Secret Access Key", "password", true, "", "", null),
                new ProviderField("region", "AWS Region", "select", true, "", "us-east-1",
                    List.of("us-east-1", "us-east-2", "us-west-1", "us-west-2", "eu-west-1", "eu-central-1", "ap-southeast-1", "ap-southeast-2", "ap-northeast-1", "sa-east-1"))
            );
            case "SENDGRID" -> List.of(
                new ProviderField("smtpUsername", "Usuario SMTP", "text", true, "", "apikey", null),
                new ProviderField("smtpPassword", "API Key de SendGrid", "password", true, "", "", null)
            );
            case "MAILGUN" -> List.of(
                new ProviderField("smtpUsername", "SMTP Login", "text", true, "", "", null),
                new ProviderField("smtpPassword", "SMTP Password", "password", true, "", "", null)
            );
            case "MAILCHIMP" -> List.of(
                new ProviderField("smtpUsername", "Mandrill Username", "text", true, "", "", null),
                new ProviderField("smtpPassword", "API Key de Mandrill", "password", true, "", "", null)
            );
            case "POSTMARK" -> List.of(
                new ProviderField("smtpUsername", "API Token", "text", true, "", "", null),
                new ProviderField("smtpPassword", "API Token", "password", true, "", "", null)
            );
            case "BREVO" -> List.of(
                new ProviderField("smtpUsername", "Brevo Login", "text", true, "", "", null),
                new ProviderField("smtpPassword", "Brevo Password", "password", true, "", "", null)
            );
            default -> List.of(
                new ProviderField("smtpHost", "Host SMTP", "text", true, "smtp.ejemplo.com", "", null),
                new ProviderField("smtpPort", "Puerto SMTP", "number", false, "", "587", null),
                new ProviderField("smtpUsername", "Usuario SMTP", "text", false, "", "", null),
                new ProviderField("smtpPassword", "Contraseña SMTP", "password", false, "", "", null)
            );
        };
    }

    public Mono<Void> sendEmail(String to, String subject, String htmlBody) {
        return sendEmail(null, to, subject, htmlBody);
    }

    public Mono<Void> sendEmail(String tenantId, String to, String subject, String htmlBody) {
        Mono<EmailSettings> settingsMono = tenantId != null
                ? repository.findByTenantIdAndActiveTrue(tenantId)
                : repository.findByActiveTrue();

        return settingsMono
            .switchIfEmpty(Mono.defer(() -> tenantId != null
                    ? repository.findByActiveTrue()
                    : Mono.error(new RuntimeException("No active email configuration found"))))
            .switchIfEmpty(Mono.error(new RuntimeException("No active email configuration found")))
            .flatMap(settings -> sendWithSettings(settings, tenantId, to, subject, htmlBody));
    }

    public Mono<Void> testSettings(EmailSettings settings, String to) {
        return sendWithSettings(settings, null, to,
            "Prueba de configuración de correo",
            "<h1>Prueba exitosa</h1><p>La configuración de correo funciona correctamente.</p>");
    }

    private Mono<Void> sendWithSettings(EmailSettings settings, String tenantId, String to, String subject, String htmlBody) {
        return Mono.fromCallable(() -> {
            JavaMailSenderImpl sender = new JavaMailSenderImpl();
            sender.setHost(settings.smtpHost());
            sender.setPort(settings.smtpPort());
            sender.setUsername(settings.smtpUsername());
            sender.setPassword(settings.smtpPassword());

            Properties props = sender.getJavaMailProperties();
            props.put("mail.transport.protocol", "smtp");
            props.put("mail.smtp.auth", "true");
            ProviderDefaults defaults = PROVIDERS.getOrDefault(settings.provider(), new ProviderDefaults("", 587, false));
            if (defaults.tls()) {
                props.put("mail.smtp.starttls.enable", "true");
            }
            props.put("mail.smtp.connectiontimeout", "10000");
            props.put("mail.smtp.timeout", "10000");

            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(settings.fromEmail(), settings.fromName() != null ? settings.fromName() : settings.fromEmail());
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);

            sender.send(message);
            log.info("Email sent to {} via {} ({})", to, settings.provider(), settings.smtpHost());
            return (Void) null;
        })
        .subscribeOn(Schedulers.boundedElastic())
        .then(Mono.fromRunnable(() -> {
            if (tenantId != null) {
                databaseClient.sql(
                    "UPDATE public.tenants SET email_sent_count = COALESCE(email_sent_count, 0) + 1 WHERE tenant_id = :tenantId"
                )
                .bind("tenantId", tenantId)
                .fetch()
                .rowsUpdated()
                .subscribe();
            }
        }));
    }

    public Mono<Map<String, ProviderInfo>> getProviders() {
        return Mono.just(Map.of(
            "AWS_SES", ProviderInfo.from("AWS_SES"),
            "SENDGRID", ProviderInfo.from("SENDGRID"),
            "MAILGUN", ProviderInfo.from("MAILGUN"),
            "MAILCHIMP", ProviderInfo.from("MAILCHIMP"),
            "POSTMARK", ProviderInfo.from("POSTMARK"),
            "BREVO", ProviderInfo.from("BREVO"),
            "SMTP", ProviderInfo.from("SMTP")
        ));
    }
}
