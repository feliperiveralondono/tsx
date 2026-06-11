package com.tusistema.sla;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.tusistema.service.LegacyTenantService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.Map;

@Service
public class CalendarService {

    private static final Logger log = LoggerFactory.getLogger(CalendarService.class);
    private final CalendarRepository calendarRepository;
    private final LegacyTenantService legacyTenantService;
    private final ObjectMapper objectMapper;

    public CalendarService(CalendarRepository calendarRepository,
                           LegacyTenantService legacyTenantService,
                           ObjectMapper objectMapper) {
        this.calendarRepository = calendarRepository;
        this.legacyTenantService = legacyTenantService;
        this.objectMapper = objectMapper.copy()
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
    }

    public Mono<BusinessCalendar> getCalendar(String tenantId) {
        return resolveSchema(tenantId)
                .flatMap(schema -> calendarRepository.findConfig(schema)
                        .map(json -> parseCalendar(json, tenantId))
                        .onErrorResume(e -> {
                            log.warn("No persisted calendar for schema {}, using default", schema);
                            return Mono.just(BusinessCalendarFactory.defaultFor(tenantId));
                        }));
    }

    public Mono<BusinessCalendar> saveCalendar(String tenantId, BusinessCalendar calendar) {
        return resolveSchema(tenantId)
                .flatMap(schema -> {
                    try {
                        String json = objectMapper.writeValueAsString(calendar);
                        log.info("Saving calendar for schema {}: {}", schema, json);
                        return calendarRepository.save(schema, json)
                                .thenReturn(calendar);
                    } catch (JsonProcessingException e) {
                        return Mono.error(new RuntimeException("Error serializing calendar", e));
                    }
                });
    }

    private BusinessCalendar parseCalendar(String json, String tenantId) {
        try {
            Map<String, Object> raw = objectMapper.readValue(json, Map.class);
            if (raw.isEmpty()) {
                return BusinessCalendarFactory.defaultFor(tenantId);
            }
            return objectMapper.readValue(json, BusinessCalendar.class);
        } catch (Exception e) {
            log.warn("Failed to parse calendar JSON, using default: {}", e.getMessage());
            return BusinessCalendarFactory.defaultFor(tenantId);
        }
    }

    private Mono<String> resolveSchema(String tenantId) {
        return legacyTenantService.findBySlug(tenantId)
                .map(record -> record.schema());
    }
}
