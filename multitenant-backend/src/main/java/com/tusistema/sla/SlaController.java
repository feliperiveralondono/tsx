package com.tusistema.sla;

import com.tusistema.config.TenantContext;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.List;

@RestController
@RequestMapping("/api/v1/sla")
public class SlaController {

    private final SlaPolicyService slaPolicyService;
    private final CalendarService calendarService;

    public SlaController(SlaPolicyService slaPolicyService, CalendarService calendarService) {
        this.slaPolicyService = slaPolicyService;
        this.calendarService = calendarService;
    }

    @GetMapping("/policies")
    public Mono<List<SlaPolicy>> getPolicies() {
        return TenantContext.getTenantId()
                .flatMap(slaPolicyService::getPolicies);
    }

    @PostMapping("/policies")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<SlaPolicy> savePolicy(@RequestBody SlaPolicy policy) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> slaPolicyService.savePolicy(tenantId, policy));
    }

    @GetMapping("/calendar")
    public Mono<BusinessCalendar> getCalendar() {
        return TenantContext.getTenantId()
                .flatMap(calendarService::getCalendar);
    }

    @PostMapping("/calendar")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<BusinessCalendar> saveCalendar(@RequestBody BusinessCalendar calendar) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> calendarService.saveCalendar(tenantId, calendar));
    }
}
