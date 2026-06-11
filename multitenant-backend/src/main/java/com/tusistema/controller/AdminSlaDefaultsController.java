package com.tusistema.controller;

import com.tusistema.sla.SlaPolicy;
import com.tusistema.sla.SlaPolicyService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/sla-defaults")
public class AdminSlaDefaultsController {

    private static final Logger log = LoggerFactory.getLogger(AdminSlaDefaultsController.class);
    private final SlaPolicyService slaPolicyService;

    public AdminSlaDefaultsController(SlaPolicyService slaPolicyService) {
        this.slaPolicyService = slaPolicyService;
    }

    @SuppressWarnings("unchecked")
    @GetMapping
    public Mono<List<SlaPolicy>> getDefaults() {
        return slaPolicyService.getGlobalDefaults()
                .onErrorResume(e -> {
                    log.error("Error al obtener configuración global SLA: {}", e.getMessage(), e);
                    return Mono.error(new RuntimeException(
                            "Error al cargar la configuración global de SLA. Verifique que la tabla sla_defaults exista en la base de datos."));
                });
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<SlaPolicy> saveDefault(@RequestBody SlaPolicy policy) {
        return slaPolicyService.saveGlobalDefault(policy);
    }
}
