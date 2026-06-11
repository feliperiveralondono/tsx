package com.tusistema.whatsapp;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/v1/whatsapp/presence")
public class AgentPresenceController {

    private final AgentPresenceService presenceService;

    public AgentPresenceController(AgentPresenceService presenceService) {
        this.presenceService = presenceService;
    }

    @PostMapping("/join")
    public Mono<Void> joinChat(@RequestHeader("X-Tenant-ID") String tenantId,
                                @RequestBody Map<String, String> body) {
        return presenceService.joinChat(tenantId, body.get("chatId"), body.get("agentId"));
    }

    @PostMapping("/leave")
    public Mono<Void> leaveChat(@RequestHeader("X-Tenant-ID") String tenantId,
                                 @RequestBody Map<String, String> body) {
        return presenceService.leaveChat(tenantId, body.get("chatId"), body.get("agentId"));
    }

    @PostMapping("/heartbeat")
    public Mono<Void> heartbeat(@RequestHeader("X-Tenant-ID") String tenantId,
                                 @RequestBody Map<String, String> body) {
        return presenceService.heartbeat(tenantId, body.get("chatId"), body.get("agentId"));
    }

    @GetMapping("/{chatId}")
    public Mono<Set<String>> getAgents(@RequestHeader("X-Tenant-ID") String tenantId,
                                        @PathVariable String chatId) {
        return presenceService.getAgentsInChat(tenantId, chatId);
    }

    @GetMapping(value = "/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<AgentPresenceService.PresenceEvent> streamEvents(
            @RequestHeader("X-Tenant-ID") String tenantId) {
        return presenceService.events(tenantId);
    }
}
