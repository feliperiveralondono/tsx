package com.tusistema.user;

import com.tusistema.email.EmailService;
import com.tusistema.model.TenantRecord;
import com.tusistema.service.LegacyTenantService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);
    private final EmailService emailService;
    private final LegacyTenantService legacyTenantService;
    private final String baseUrl;

    public NotificationService(EmailService emailService, LegacyTenantService legacyTenantService,
                                @Value("${app.base-url}") String baseUrl) {
        this.emailService = emailService;
        this.legacyTenantService = legacyTenantService;
        this.baseUrl = baseUrl;
    }

    public Mono<Void> sendActivationEmail(String email, String nombre, String tenantId,
                                           String activationLink, String logoUrl) {
        return sendActivationEmail(email, nombre, tenantId, activationLink, logoUrl, "Un administrador", "24 horas");
    }

    public Mono<Void> sendActivationEmail(String email, String inviteeName, String inviterName,
                                           String workspaceName, String acceptUrl, String expiry,
                                           String inviteeEmail) {
        int year = java.time.Year.now().getValue();
        String html = """
            <!DOCTYPE html>
            <html lang="es" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <meta name="x-apple-disable-message-reformatting">
              <meta name="color-scheme" content="light only">
              <meta name="supported-color-schemes" content="light only">
              <title>Invitación a TSX</title>
              <!--[if mso]>
              <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
              <![endif]-->
              <style>
                body { margin:0; padding:0; width:100%% !important; -webkit-text-size-adjust:100%%; -ms-text-size-adjust:100%%; }
                table { border-collapse:collapse !important; }
                img { border:0; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; }
                a { text-decoration:none; }
                .hover-btn:hover { background:#0E97A2 !important; }
                u + #body a { color:inherit; }
                @media only screen and (max-width:620px) {
                  .container { width:100%% !important; }
                  .px { padding-left:24px !important; padding-right:24px !important; }
                  .h1 { font-size:24px !important; line-height:32px !important; }
                  .btn-a { display:block !important; }
                }
              </style>
            </head>
            <body id="body" style="margin:0; padding:0; background-color:#F5F7F8;">
              <div style="display:none; max-height:0; overflow:hidden; mso-hide:all; font-size:1px; line-height:1px; color:#F5F7F8; opacity:0;">
                %s te invitó a crear tu cuenta en TSX. Tu invitación caduca en %s.
                &#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;
              </div>
              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F5F7F8;">
                <tr>
                  <td align="center" style="padding:32px 16px;">
                    <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0"
                           style="width:600px; max-width:600px; background-color:#FFFFFF; border-radius:16px; overflow:hidden; box-shadow:0 1px 3px rgba(11,42,46,0.08);">
                      <tr><td style="height:4px; background-color:#11BCC9; font-size:0; line-height:0;">&nbsp;</td></tr>
                      <tr>
                        <td class="px" align="left" style="padding:36px 40px 8px 40px;">
                          <img src="https://logos-softlond.s3.us-east-1.amazonaws.com/tsx_logo_principal.webp" alt="TSX — service experience" width="132"
                               style="display:block; width:132px; max-width:132px; height:auto;">
                        </td>
                      </tr>
                      <tr>
                        <td class="px" align="left" style="padding:20px 40px 0 40px;">
                          <p style="margin:0 0 10px 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:12px; font-weight:600; letter-spacing:2px; text-transform:uppercase; color:#11BCC9;">
                            Invitación
                          </p>
                          <h1 class="h1" style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:28px; line-height:36px; font-weight:700; color:#14181B;">
                            Crea tu cuenta en TSX
                          </h1>
                        </td>
                      </tr>
                      <tr>
                        <td class="px" align="left" style="padding:18px 40px 0 40px;">
                          <p style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:15px; line-height:24px; color:#3A434A;">
                            Hola %s,
                          </p>
                          <p style="margin:16px 0 0 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:15px; line-height:24px; color:#3A434A;">
                            <strong style="color:#14181B;">%s</strong> te invitó a unirte al espacio
                            <strong style="color:#14181B;">%s</strong> en <strong style="color:#14181B;">TSX</strong>,
                            la plataforma donde se gestionan en un solo lugar la mesa de ayuda, los proyectos y el testeo del software.
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td class="px" align="left" style="padding:28px 40px 0 40px;">
                          <a class="hover-btn btn-a" href="%s"
                             style="background-color:#11BCC9; color:#0A2A2D; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:15px; font-weight:700; line-height:48px; text-align:center; text-decoration:none; display:inline-block; height:48px; padding:0 30px; border-radius:10px;">
                            Aceptar y configurar contraseña
                          </a>
                        </td>
                      </tr>
                      <tr>
                        <td class="px" align="left" style="padding:22px 40px 0 40px;">
                          <p style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:13px; line-height:20px; color:#6B7780;">
                            Si el botón no funciona, copia y pega este enlace en tu navegador:
                          </p>
                          <p style="margin:6px 0 0 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:13px; line-height:20px; word-break:break-all;">
                            <a href="%s" style="color:#0E97A2; text-decoration:underline;">%s</a>
                          </p>
                          <p style="margin:18px 0 0 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:13px; line-height:20px; color:#6B7780;">
                            Esta invitación caduca en <strong style="color:#14181B;">%s</strong>. Si no esperabas este correo, puedes ignorarlo sin problema.
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td class="px" style="padding:28px 40px 0 40px;">
                          <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                            <tr><td style="height:1px; background-color:#EEF1F2; font-size:0; line-height:0;">&nbsp;</td></tr>
                          </table>
                        </td>
                      </tr>
                      <tr>
                        <td class="px" align="left" style="padding:20px 40px 36px 40px;">
                          <img src="https://logos-softlond.s3.us-east-1.amazonaws.com/logo+softlond.webp" alt="Softlond engineering" width="116"
                               style="display:block; width:116px; max-width:116px; height:auto; margin-bottom:14px;">
                          <p style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:12px; line-height:18px; color:#9AA3A8;">
                            TSX es un producto de <strong style="color:#6B7780;">Softlond</strong>.<br>
                            Este correo se envió a %s. ¿Necesitas ayuda? Escríbenos a
                            <a href="mailto:administrativa@softlond.co" style="color:#0E97A2; text-decoration:none;">administrativa@softlond.co</a>.
                          </p>
                          <p style="margin:12px 0 0 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:11px; line-height:16px; color:#B6BDC2;">
                            &copy; %d Softlond &middot; Manizales, Colombia
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </body>
            </html>
            """.formatted(
                inviterName, expiry,
                inviteeName,
                inviterName, workspaceName,
                acceptUrl,
                acceptUrl, acceptUrl,
                expiry,
                inviteeEmail,
                year
        );

        return emailService.sendEmail(workspaceName, email, "Activa tu cuenta en TSX", html)
            .onErrorResume(e -> {
                log.error("Failed to send activation email to {}: {}", email, e.getMessage());
                log.info("=== FALLBACK: Activation link ===");
                log.info("To: {}", email);
                log.info("Link: {}", acceptUrl);
                return Mono.empty();
            });
    }

    public Mono<Void> sendProjectInviteEmail(String email, String nombre, String tenantId,
                                              String projectName, String inviterName,
                                              String role, String acceptUrl, String logoUrl) {
        String inviterInitial = inviterName != null && !inviterName.isEmpty()
                ? String.valueOf(inviterName.charAt(0)).toUpperCase() : "?";
        int year = java.time.Year.now().getValue();
        String effectiveLogo = logoUrl != null && !logoUrl.isBlank() && !logoUrl.contains("placeholder")
                ? logoUrl : "https://logos-softlond.s3.us-east-1.amazonaws.com/tsx_logo_principal.webp";
        String html = """
            <!DOCTYPE html>
            <html lang="es" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <meta name="x-apple-disable-message-reformatting">
              <meta name="color-scheme" content="light only">
              <meta name="supported-color-schemes" content="light only">
              <title>Invitación a un proyecto · TSX</title>
              <!--[if mso]>
              <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
              <![endif]-->
              <style>
                body { margin:0; padding:0; width:100%% !important; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
                table { border-collapse:collapse !important; }
                img { border:0; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; }
                a { text-decoration:none; }
                .hover-btn:hover { background:#434FD6 !important; }
                u + #body a { color:inherit; }
                @media only screen and (max-width:620px) {
                  .container { width:100%% !important; }
                  .px { padding-left:24px !important; padding-right:24px !important; }
                  .h1 { font-size:24px !important; line-height:32px !important; }
                  .btn-a { display:block !important; }
                  .pjval { font-size:20px !important; line-height:26px !important; }
                }
              </style>
            </head>
            <body id="body" style="margin:0; padding:0; background-color:#F5F7F8;">

              <!-- Preheader -->
              <div style="display:none; max-height:0; overflow:hidden; mso-hide:all; font-size:1px; line-height:1px; color:#F5F7F8; opacity:0;">
                INVITER_NAME te invitó al proyecto PROJECT_NAME. El enlace vence en 48 horas.
                &#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;
              </div>

              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F5F7F8;">
                <tr>
                  <td align="center" style="padding:32px 16px;">

                    <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0"
                           style="width:600px; max-width:600px; background-color:#FFFFFF; border-radius:16px; overflow:hidden; box-shadow:0 1px 3px rgba(11,42,46,0.08);">

                      <!-- Acento de marca (índigo = módulo Flow) -->
                      <tr><td style="height:4px; background-color:#5562EA; font-size:0; line-height:0;">&nbsp;</td></tr>

                      <!-- Logo -->
                      <tr>
                        <td class="px" align="left" style="padding:36px 40px 8px 40px;">
                          <img src="LOGO_URL" alt="logo" width="132"
                               style="display:block; width:132px; max-width:132px; height:auto;">
                        </td>
                      </tr>

                      <!-- Encabezado -->
                      <tr>
                        <td class="px" align="left" style="padding:20px 40px 0 40px;">
                          <p style="margin:0 0 10px 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:12px; font-weight:600; letter-spacing:2px; text-transform:uppercase; color:#5562EA;">
                            tsx Flow &middot; Proyectos
                          </p>
                          <h1 class="h1" style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:28px; line-height:36px; font-weight:700; color:#14181B;">
                            Te invitaron a un proyecto
                          </h1>
                        </td>
                      </tr>

                      <!-- Cuerpo -->
                      <tr>
                        <td class="px" align="left" style="padding:18px 40px 0 40px;">
                          <p style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:15px; line-height:24px; color:#3A434A;">
                            Hola INVITEE_NAME,
                          </p>
                          <p style="margin:16px 0 0 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:15px; line-height:24px; color:#3A434A;">
                            <strong style="color:#14181B;">INVITER_NAME</strong> te invitó a colaborar en el proyecto
                            <strong style="color:#14181B;">PROJECT_NAME</strong> en TSX. Ingresa a la plataforma, inicia sesión
                            y confirma la invitación para quedar vinculado al proyecto.
                          </p>
                        </td>
                      </tr>

                      <!-- Tarjeta de detalle del proyecto -->
                      <tr>
                        <td class="px" align="left" style="padding:24px 40px 0 40px;">
                          <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0"
                                 style="background-color:#F8F9FE; border:1px solid #E6E8F6; border-radius:12px;">
                            <tr>
                              <td style="padding:22px 24px 18px 24px;">
                                <p style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:11px; font-weight:600; letter-spacing:1.5px; text-transform:uppercase; color:#6B7780;">
                                  Proyecto
                                </p>
                                <p class="pjval" style="margin:5px 0 0 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:22px; line-height:28px; font-weight:700; color:#14181B;">
                                  PROJECT_NAME
                                </p>
                              </td>
                            </tr>
                            <tr><td style="padding:0 24px;"><div style="height:1px; background-color:#E6E8F6; font-size:0; line-height:0;">&nbsp;</div></td></tr>
                            <!-- Invitado por -->
                            <tr>
                              <td style="padding:16px 24px 0 24px;">
                                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                                  <tr>
                                    <td width="110" valign="middle" style="font-family:'Inter',Arial,Helvetica,sans-serif; font-size:13px; line-height:20px; color:#6B7780;">Invitado por</td>
                                    <td valign="middle">
                                      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                                        <td valign="middle" style="padding-right:10px;">
                                          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                                            <td width="34" height="34" align="center" valign="middle"
                                                style="width:34px; height:34px; background-color:#5562EA; border-radius:50%; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:14px; font-weight:700; color:#FFFFFF;">
                                              INVITER_INITIAL
                                            </td>
                                          </tr></table>
                                        </td>
                                        <td valign="middle" style="font-family:'Inter',Arial,Helvetica,sans-serif; font-size:14px; line-height:18px; font-weight:600; color:#14181B;">INVITER_NAME</td>
                                      </tr></table>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <!-- Rol -->
                            <tr>
                              <td style="padding:14px 24px 22px 24px;">
                                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                                  <tr>
                                    <td width="110" valign="middle" style="font-family:'Inter',Arial,Helvetica,sans-serif; font-size:13px; line-height:20px; color:#6B7780;">Tu rol</td>
                                    <td valign="middle">
                                      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                                        <td style="background-color:#ECEEFD; border-radius:20px; padding:5px 14px; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:12px; font-weight:600; color:#4450C8;">
                                          ROLE_LABEL
                                        </td>
                                      </tr></table>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>

                      <!-- Botón -->
                      <tr>
                        <td class="px" align="left" style="padding:26px 40px 0 40px;">
                          <!--[if mso]>
                          <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word"
                            href="ACCEPT_URL" style="height:48px;v-text-anchor:middle;width:250px;" arcsize="22%%" stroke="f" fillcolor="#5562EA">
                            <w:anchorlock/>
                            <center style="color:#FFFFFF;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">Ingresar y aceptar</center>
                          </v:roundrect>
                          <![endif]-->
                          <!--[if !mso]><!-- -->
                          <a class="hover-btn btn-a" href="ACCEPT_URL"
                             style="background-color:#5562EA; color:#FFFFFF; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:15px; font-weight:700; line-height:48px; text-align:center; text-decoration:none; display:inline-block; height:48px; padding:0 32px; border-radius:10px;">
                            Ingresar y aceptar
                          </a>
                          <!--<![endif]-->
                        </td>
                      </tr>

                      <!-- Aviso de vencimiento 48h -->
                      <tr>
                        <td class="px" align="left" style="padding:22px 40px 0 40px;">
                          <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0"
                                 style="background-color:#F8F9FE; border-left:3px solid #5562EA; border-radius:6px;">
                            <tr>
                              <td style="padding:12px 16px;">
                                <p style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:13px; line-height:20px; color:#3A434A;">
                                  Por seguridad, este enlace de invitación <strong style="color:#14181B;">vence en 48 horas</strong>.
                                  Si expira, pídele a INVITER_NAME que te envíe una nueva invitación.
                                </p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>

                      <!-- Enlace de respaldo -->
                      <tr>
                        <td class="px" align="left" style="padding:18px 40px 0 40px;">
                          <p style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:13px; line-height:20px; color:#6B7780;">
                            Si el botón no funciona, copia y pega este enlace en tu navegador:
                          </p>
                          <p style="margin:6px 0 0 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:13px; line-height:20px; word-break:break-all;">
                            <a href="ACCEPT_URL" style="color:#4450C8; text-decoration:underline;">ACCEPT_URL</a>
                          </p>
                        </td>
                      </tr>

                      <!-- Separador -->
                      <tr>
                        <td class="px" style="padding:28px 40px 0 40px;">
                          <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                            <tr><td style="height:1px; background-color:#EEF1F2; font-size:0; line-height:0;">&nbsp;</td></tr>
                          </table>
                        </td>
                      </tr>

                      <!-- Pie -->
                      <tr>
                        <td class="px" align="left" style="padding:20px 40px 36px 40px;">
                          <img src="https://logos-softlond.s3.us-east-1.amazonaws.com/logo+softlond.webp" alt="Softlond engineering" width="116"
                               style="display:block; width:116px; max-width:116px; height:auto; margin-bottom:14px;">
                          <p style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:12px; line-height:18px; color:#9AA3A8;">
                            TSX es un producto de <strong style="color:#6B7780;">Softlond</strong>.<br>
                            Este correo se envió a INVITEE_EMAIL. ¿Necesitas ayuda? Escríbenos a
                            <a href="mailto:administrativa@softlond.co" style="color:#0E97A2; text-decoration:none;">administrativa@softlond.co</a>.
                          </p>
                          <p style="margin:12px 0 0 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:11px; line-height:16px; color:#B6BDC2;">
                            &copy; YEAR Softlond &middot; Manizales, Colombia
                          </p>
                        </td>
                      </tr>

                    </table>

                  </td>
                </tr>
              </table>
            </body>
            </html>
            """.replace("LOGO_URL", effectiveLogo)
                .replace("INVITER_NAME", inviterName != null ? inviterName : "")
                .replace("INVITER_INITIAL", inviterInitial)
                .replace("PROJECT_NAME", projectName != null ? projectName : "")
                .replace("INVITEE_NAME", nombre != null ? nombre : email.split("@")[0])
                .replace("ROLE_LABEL", role != null ? role : "Miembro")
                .replace("ACCEPT_URL", acceptUrl != null ? acceptUrl : baseUrl)
                .replace("INVITEE_EMAIL", email)
                .replace("YEAR", String.valueOf(year));

        return emailService.sendEmail(tenantId, email, "Invitación a proyecto - " + projectName, html)
            .onErrorResume(e -> {
                log.error("Failed to send project invite email to {}: {}", email, e.getMessage());
                log.info("=== FALLBACK: Project invite ===");
                log.info("To: {}", email);
                log.info("Project: {}", projectName);
                return Mono.empty();
            });
    }

    public Mono<Void> sendTicketCreatedEmail(String email, String nombre, String tenantId,
                                              String ticketTitle, String ticketId,
                                              String agentNombre, String statusLabel) {
        String ticketUrl = baseUrl + "/mis-tickets/" + ticketId;
        String agentInitial = agentNombre != null && !agentNombre.isEmpty() && !agentNombre.equals("—")
                ? String.valueOf(agentNombre.charAt(0)).toUpperCase() : "?";
        int year = java.time.Year.now().getValue();
        String html = """
            <!DOCTYPE html>
            <html lang="es" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <meta name="x-apple-disable-message-reformatting">
              <meta name="color-scheme" content="light only">
              <meta name="supported-color-schemes" content="light only">
              <title>Ticket recibido · TSX</title>
              <!--[if mso]>
              <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
              <![endif]-->
              <style>
                body { margin:0; padding:0; width:100%% !important; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
                table { border-collapse:collapse !important; }
                img { border:0; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; }
                a { text-decoration:none; }
                .hover-btn:hover { background:#0E97A2 !important; }
                u + #body a { color:inherit; }
                @media only screen and (max-width:620px) {
                  .container { width:100%% !important; }
                  .px { padding-left:24px !important; padding-right:24px !important; }
                  .h1 { font-size:24px !important; line-height:32px !important; }
                  .btn-a { display:block !important; }
                  .idval { font-size:24px !important; }
                }
              </style>
            </head>
            <body id="body" style="margin:0; padding:0; background-color:#F5F7F8;">

              <!-- Preheader -->
              <div style="display:none; max-height:0; overflow:hidden; mso-hide:all; font-size:1px; line-height:1px; color:#F5F7F8; opacity:0;">
                Recibimos tu solicitud. Tu ticket #TICKET_ID quedó asignado a AGENT_NAME.
                &#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;
              </div>

              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F5F7F8;">
                <tr>
                  <td align="center" style="padding:32px 16px;">

                    <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0"
                           style="width:600px; max-width:600px; background-color:#FFFFFF; border-radius:16px; overflow:hidden; box-shadow:0 1px 3px rgba(11,42,46,0.08);">

                      <!-- Acento de marca (cian = módulo Desk) -->
                      <tr><td style="height:4px; background-color:#11BCC9; font-size:0; line-height:0;">&nbsp;</td></tr>

                      <!-- Logo TSX -->
                      <tr>
                        <td class="px" align="left" style="padding:36px 40px 8px 40px;">
                          <img src="https://logos-softlond.s3.us-east-1.amazonaws.com/tsx_logo_principal.webp" alt="TSX — service experience" width="132"
                               style="display:block; width:132px; max-width:132px; height:auto;">
                        </td>
                      </tr>

                      <!-- Encabezado -->
                      <tr>
                        <td class="px" align="left" style="padding:20px 40px 0 40px;">
                          <p style="margin:0 0 10px 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:12px; font-weight:600; letter-spacing:2px; text-transform:uppercase; color:#11BCC9;">
                            tsx Desk · Mesa de ayuda
                          </p>
                          <h1 class="h1" style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:28px; line-height:36px; font-weight:700; color:#14181B;">
                            Hemos recibido tu solicitud
                          </h1>
                        </td>
                      </tr>

                      <!-- Cuerpo -->
                      <tr>
                        <td class="px" align="left" style="padding:18px 40px 0 40px;">
                          <p style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:15px; line-height:24px; color:#3A434A;">
                            Hola CUSTOMER_NAME,
                          </p>
                          <p style="margin:16px 0 0 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:15px; line-height:24px; color:#3A434A;">
                            Gracias por contactarnos. Tu solicitud quedó registrada con el
                            <strong style="color:#14181B;">ID #TICKET_ID</strong> y fue asignada al agente
                            <strong style="color:#14181B;">AGENT_NAME</strong>, quien le dará seguimiento.
                          </p>
                        </td>
                      </tr>

                      <!-- Tarjeta de detalle del ticket -->
                      <tr>
                        <td class="px" align="left" style="padding:24px 40px 0 40px;">
                          <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0"
                                 style="background-color:#F7FAFB; border:1px solid #E6EBED; border-radius:12px;">
                            <tr>
                              <td style="padding:22px 24px 18px 24px;">
                                <p style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:11px; font-weight:600; letter-spacing:1.5px; text-transform:uppercase; color:#6B7780;">
                                  Número de ticket
                                </p>
                                <p class="idval" style="margin:4px 0 0 0; font-family:'JetBrains Mono','Courier New',monospace; font-size:28px; line-height:34px; font-weight:700; color:#0E97A2;">
                                  #TICKET_ID
                                </p>
                              </td>
                            </tr>
                            <tr><td style="padding:0 24px;"><div style="height:1px; background-color:#E6EBED; font-size:0; line-height:0;">&nbsp;</div></td></tr>
                            <!-- Asunto -->
                            <tr>
                              <td style="padding:16px 24px 0 24px;">
                                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                                  <tr>
                                    <td width="120" valign="top" style="font-family:'Inter',Arial,Helvetica,sans-serif; font-size:13px; line-height:20px; color:#6B7780;">Asunto</td>
                                    <td valign="top" style="font-family:'Inter',Arial,Helvetica,sans-serif; font-size:14px; line-height:20px; font-weight:600; color:#14181B;">TICKET_SUBJECT</td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <!-- Asignado a (agente) -->
                            <tr>
                              <td style="padding:14px 24px 0 24px;">
                                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                                  <tr>
                                    <td width="120" valign="middle" style="font-family:'Inter',Arial,Helvetica,sans-serif; font-size:13px; line-height:20px; color:#6B7780;">Asignado a</td>
                                    <td valign="middle">
                                      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                                        <td valign="middle" style="padding-right:10px;">
                                          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                                            <td width="34" height="34" align="center" valign="middle"
                                                style="width:34px; height:34px; background-color:#11BCC9; border-radius:50%; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:14px; font-weight:700; color:#FFFFFF;">
                                              AGENT_INITIAL
                                            </td>
                                          </tr></table>
                                        </td>
                                        <td valign="middle" style="font-family:'Inter',Arial,Helvetica,sans-serif; font-size:14px; line-height:18px; font-weight:600; color:#14181B;">
                                          AGENT_NAME<br>
                                          <span style="font-size:12px; font-weight:400; color:#6B7780;">Agente de soporte</span>
                                        </td>
                                      </tr></table>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <!-- Estado -->
                            <tr>
                              <td style="padding:14px 24px 22px 24px;">
                                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                                  <tr>
                                    <td width="120" valign="middle" style="font-family:'Inter',Arial,Helvetica,sans-serif; font-size:13px; line-height:20px; color:#6B7780;">Estado</td>
                                    <td valign="middle">
                                      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                                        <td style="background-color:#E1F7F9; border-radius:20px; padding:5px 14px; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:12px; font-weight:600; color:#0E97A2;">
                                          ● STATUS_LABEL
                                        </td>
                                      </tr></table>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>

                      <!-- Botón -->
                      <tr>
                        <td class="px" align="left" style="padding:26px 40px 0 40px;">
                          <!--[if mso]>
                          <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word"
                            href="TICKET_URL" style="height:48px;v-text-anchor:middle;width:200px;" arcsize="22%%" stroke="f" fillcolor="#11BCC9">
                            <w:anchorlock/>
                            <center style="color:#0A2A2D;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">Ver mi ticket</center>
                          </v:roundrect>
                          <![endif]-->
                          <!--[if !mso]><!-- -->
                          <a class="hover-btn btn-a" href="TICKET_URL"
                             style="background-color:#11BCC9; color:#0A2A2D; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:15px; font-weight:700; line-height:48px; text-align:center; text-decoration:none; display:inline-block; height:48px; padding:0 32px; border-radius:10px;">
                            Ver mi ticket
                          </a>
                          <!--<![endif]-->
                        </td>
                      </tr>

                      <!-- Nota -->
                      <tr>
                        <td class="px" align="left" style="padding:22px 40px 0 40px;">
                          <p style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:13px; line-height:20px; color:#6B7780;">
                            Te avisaremos por este medio cuando haya novedades. Para agregar información, responde a este correo
                            citando el <strong style="color:#14181B;">#TICKET_ID</strong>.
                          </p>
                        </td>
                      </tr>

                      <!-- Separador -->
                      <tr>
                        <td class="px" style="padding:28px 40px 0 40px;">
                          <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                            <tr><td style="height:1px; background-color:#EEF1F2; font-size:0; line-height:0;">&nbsp;</td></tr>
                          </table>
                        </td>
                      </tr>

                      <!-- Pie -->
                      <tr>
                        <td class="px" align="left" style="padding:20px 40px 36px 40px;">
                          <img src="https://logos-softlond.s3.us-east-1.amazonaws.com/logo+softlond.webp" alt="Softlond engineering" width="116"
                               style="display:block; width:116px; max-width:116px; height:auto; margin-bottom:14px;">
                          <p style="margin:0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:12px; line-height:18px; color:#9AA3A8;">
                            TSX es un producto de <strong style="color:#6B7780;">Softlond</strong>.<br>
                            Este correo se envió a CUSTOMER_EMAIL. ¿Necesitas ayuda? Escríbenos a
                            <a href="mailto:administrativa@softlond.co" style="color:#0E97A2; text-decoration:none;">administrativa@softlond.co</a>.
                          </p>
                          <p style="margin:12px 0 0 0; font-family:'Inter',Arial,Helvetica,sans-serif; font-size:11px; line-height:16px; color:#B6BDC2;">
                            &copy; YEAR Softlond &middot; Manizales, Colombia
                          </p>
                        </td>
                      </tr>

                    </table>

                  </td>
                </tr>
              </table>
            </body>
            </html>
            """.replace("TICKET_ID", ticketId)
                .replace("AGENT_NAME", agentNombre != null ? agentNombre : "—")
                .replace("AGENT_INITIAL", agentInitial)
                .replace("CUSTOMER_NAME", nombre != null ? nombre : email.split("@")[0])
                .replace("TICKET_SUBJECT", ticketTitle != null ? ticketTitle : "")
                .replace("STATUS_LABEL", statusLabel != null ? statusLabel : "Abierto")
                .replace("TICKET_URL", ticketUrl)
                .replace("CUSTOMER_EMAIL", email)
                .replace("YEAR", String.valueOf(year));

        return emailService.sendEmail(tenantId, email, "Ticket #" + ticketId + " creado - TSX", html)
            .onErrorResume(e -> {
                log.error("Failed to send ticket created email to {}: {}", email, e.getMessage());
                return Mono.empty();
            });
    }

    public Mono<Void> sendTicketAssignedEmail(String email, String nombre, String tenantId,
                                               String ticketTitle, String ticketId, String agentNombre) {
        String html = """
            <!DOCTYPE html>
            <html lang="es">
            <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
            <body style="margin:0;padding:0;background:#F5F5F5;font-family:Arial,sans-serif;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr><td align="center" style="padding:40px 20px;">
                  <table width="560" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:10px;overflow:hidden;">
                    <tr><td style="height:4px;background:#11BCC9;font-size:0;">&nbsp;</td></tr>
                    <tr><td style="padding:30px 40px;">
                      <img src="https://logos-softlond.s3.us-east-1.amazonaws.com/tsx_logo_principal.webp" alt="TSX" width="120" style="display:block;margin-bottom:20px;">
                      <p style="color:#333;font-size:15px;line-height:1.5;">Hola <strong>%s</strong>,</p>
                      <p style="color:#333;font-size:15px;line-height:1.5;">El ticket <strong>"%s"</strong> (#%s) te ha sido asignado.</p>
                      <p style="color:#333;font-size:15px;line-height:1.5;">Revisa los detalles y da seguimiento al caso lo antes posible.</p>
                      <hr style="border:none;border-top:1px solid #EEE;margin:20px 0;"/>
                      <p style="color:#999;font-size:12px;text-align:center;">&copy; %d TSX — Todos los derechos reservados</p>
                    </td></tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """.formatted(agentNombre, ticketTitle, ticketId, java.time.Year.now().getValue());

        return emailService.sendEmail(tenantId, email, "Ticket #" + ticketId + " asignado - TSX", html)
            .onErrorResume(e -> {
                log.error("Failed to send ticket assigned email to {}: {}", email, e.getMessage());
                return Mono.empty();
            });
    }

    public Mono<Void> sendTicketResolvedEmail(String email, String nombre, String tenantId,
                                               String ticketTitle, String ticketId) {
        String html = """
            <!DOCTYPE html>
            <html lang="es">
            <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
            <body style="margin:0;padding:0;background:#F5F5F5;font-family:Arial,sans-serif;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr><td align="center" style="padding:40px 20px;">
                  <table width="560" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:10px;overflow:hidden;">
                    <tr><td style="height:4px;background:#11BCC9;font-size:0;">&nbsp;</td></tr>
                    <tr><td style="padding:30px 40px;">
                      <img src="https://logos-softlond.s3.us-east-1.amazonaws.com/tsx_logo_principal.webp" alt="TSX" width="120" style="display:block;margin-bottom:20px;">
                      <p style="color:#333;font-size:15px;line-height:1.5;">Hola <strong>%s</strong>,</p>
                      <p style="color:#333;font-size:15px;line-height:1.5;">Tu ticket <strong>"%s"</strong> (#%s) ha sido marcado como <strong style="color:#22C55E;">resuelto</strong>.</p>
                      <p style="color:#333;font-size:15px;line-height:1.5;">Si consideras que el problema persiste, puedes responder a este correo o crear un nuevo ticket.</p>
                      <hr style="border:none;border-top:1px solid #EEE;margin:20px 0;"/>
                      <p style="color:#999;font-size:12px;text-align:center;">&copy; %d TSX — Todos los derechos reservados</p>
                    </td></tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """.formatted(nombre, ticketTitle, ticketId, java.time.Year.now().getValue());

        return emailService.sendEmail(tenantId, email, "Ticket #" + ticketId + " resuelto - TSX", html)
            .onErrorResume(e -> {
                log.error("Failed to send ticket resolved email to {}: {}", email, e.getMessage());
                return Mono.empty();
            });
    }

    public Mono<Void> sendPasswordResetEmail(String email, String nombre, String tenantId,
                                              String resetLink, String logoUrl) {
        String html = """
            <!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"></head>
            <body style="margin:0;padding:0;background:#F5F5F5;font-family:Arial,sans-serif;">
              <table width="100%%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:40px 20px;">
                    <table width="560" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:10px;overflow:hidden;">
                      <tr>
                        <td style="padding:30px 40px;background:#8454D1;text-align:center;">
                          <img src="%s" alt="logo" width="120" style="display:block;margin:0 auto;border-radius:8px;"/>
                          <h1 style="color:#FFFFFF;font-size:20px;margin:16px 0 0 0;">Recuperación de contraseña</h1>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:30px 40px;">
                          <p style="color:#333;font-size:15px;line-height:1.5;">Hola <strong>%s</strong>,</p>
                          <p style="color:#333;font-size:15px;line-height:1.5;">Recibimos una solicitud para restablecer la contraseña de tu cuenta en <strong>%s</strong>. Haz clic en el siguiente botón para crear una nueva contraseña:</p>
                          <table cellpadding="0" cellspacing="0" style="margin:24px auto;">
                            <tr>
                              <td align="center" style="background:#8454D1;border-radius:10px;padding:12px 32px;">
                                <a href="%s" style="color:#FFFFFF;font-size:15px;font-weight:bold;text-decoration:none;display:block;">Restablecer contraseña</a>
                              </td>
                            </tr>
                          </table>
                          <p style="color:#666;font-size:13px;line-height:1.5;">Este enlace expira en 24 horas. Si no solicitaste este cambio, ignora este mensaje.</p>
                          <hr style="border:none;border-top:1px solid #EEE;margin:20px 0;"/>
                          <p style="color:#999;font-size:12px;text-align:center;">&copy; 2026 TSX — Todos los derechos reservados</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </body>
            </html>
            """.formatted(
                logoUrl != null ? logoUrl : "https://via.placeholder.com/120x40?text=TSX",
                nombre,
                tenantId,
                resetLink
        );

        return emailService.sendEmail(tenantId, email, "Recuperación de contraseña - TSX", html)
            .onErrorResume(e -> {
                log.error("Failed to send password reset email to {}: {}", email, e.getMessage());
                log.info("=== FALLBACK: Reset link ===");
                log.info("To: {}", email);
                log.info("Link: {}", resetLink);
                return Mono.empty();
            });
    }
}
