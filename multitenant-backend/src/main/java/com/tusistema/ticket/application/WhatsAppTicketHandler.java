package com.tusistema.ticket.application;

import com.tusistema.config.TenantContext;
import com.tusistema.ticket.domain.Ticket;
import com.tusistema.ticket.domain.TicketSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;
import reactor.util.context.Context;

@Component
public class WhatsAppTicketHandler {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppTicketHandler.class);
    private final CreateTicketUseCase createTicketUseCase;

    public WhatsAppTicketHandler(CreateTicketUseCase createTicketUseCase) {
        this.createTicketUseCase = createTicketUseCase;
    }

    public Mono<Ticket> createFromWhatsApp(String tenantId, String customerName,
                                            String customerPhone, String messageContent) {
        String title = messageContent.length() > 100
                ? messageContent.substring(0, 97) + "..."
                : messageContent;

        var command = new CreateTicketCommand(
                title,
                messageContent,
                "MEDIUM",
                customerName + " (WA: " + customerPhone + ")",
                TicketSource.WHATSAPP
        );

        return createTicketUseCase.execute(command)
                .contextWrite(Context.of(TenantContext.TENANT_ID_KEY, tenantId))
                .doOnSuccess(t -> log.info("Ticket #{} created from WhatsApp for {} ({})",
                        t.id(), customerName, customerPhone));
    }
}
