package com.tusistema.ticket.infrastructure.web;

import com.tusistema.ticket.application.CreateTicketCommand;
import com.tusistema.ticket.application.CreateTicketUseCase;
import com.tusistema.ticket.application.InvalidPriorityException;
import com.tusistema.ticket.application.SlaPolicyNotFoundException;
import com.tusistema.ticket.domain.Ticket;
import com.tusistema.ticket.domain.TicketSource;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.net.URI;

@RestController
@RequestMapping("/api/public/tickets")
public class PublicTicketController {

    private static final Logger log = LoggerFactory.getLogger(PublicTicketController.class);
    private final CreateTicketUseCase createTicketUseCase;

    public PublicTicketController(CreateTicketUseCase createTicketUseCase) {
        this.createTicketUseCase = createTicketUseCase;
    }

    @PostMapping
    public Mono<ResponseEntity<Ticket>> create(@Valid @RequestBody CreatePublicTicketRequest request) {
        var command = new CreateTicketCommand(
                request.title(),
                request.description(),
                request.priority(),
                request.name() + " <" + request.email() + ">",
                TicketSource.WEB
        );

        return createTicketUseCase.execute(command)
                .map(ticket -> ResponseEntity
                        .created(URI.create("/api/public/tickets/" + ticket.id()))
                        .body(ticket));
    }

    @ExceptionHandler(InvalidPriorityException.class)
    public ResponseEntity<ProblemDetail> handleInvalidPriority(InvalidPriorityException ex) {
        ProblemDetail pd = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
        pd.setTitle("Prioridad inválida");
        pd.setDetail(ex.getMessage());
        return ResponseEntity.badRequest().body(pd);
    }

    @ExceptionHandler(SlaPolicyNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleSlaPolicyNotFound(SlaPolicyNotFoundException ex) {
        ProblemDetail pd = ProblemDetail.forStatus(HttpStatus.INTERNAL_SERVER_ERROR);
        pd.setTitle("Error de configuración SLA");
        pd.setDetail("No hay política SLA configurada para esta prioridad. Contacte al administrador.");
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(pd);
    }
}
