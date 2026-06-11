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
public class EmailTicketHandler {

    private static final Logger log = LoggerFactory.getLogger(EmailTicketHandler.class);
    private final CreateTicketUseCase createTicketUseCase;

    public EmailTicketHandler(CreateTicketUseCase createTicketUseCase) {
        this.createTicketUseCase = createTicketUseCase;
    }

    public Mono<Ticket> createFromEmail(String tenantId, String fromName,
                                         String fromEmail, String subject, String body) {
        var command = new CreateTicketCommand(
                subject,
                body,
                "MEDIUM",
                fromName + " <" + fromEmail + ">",
                TicketSource.EMAIL
        );

        return createTicketUseCase.execute(command)
                .contextWrite(Context.of(TenantContext.TENANT_ID_KEY, tenantId))
                .doOnSuccess(t -> log.info("Ticket #{} created from email from {} <{}>",
                        t.id(), fromName, fromEmail));
    }
}
