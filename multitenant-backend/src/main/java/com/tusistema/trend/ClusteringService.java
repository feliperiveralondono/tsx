package com.tusistema.trend;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class ClusteringService {

    private static final Set<String> STOPWORDS = Set.of(
        "de", "la", "el", "en", "un", "una", "que", "con", "por", "para",
        "del", "las", "los", "les", "su", "al", "lo", "como", "más", "pero",
        "sus", "le", "ya", "este", "entre", "porque", "cuando", "muy",
        "sin", "sobre", "todo", "también", "fue", "era", "sido", "han",
        "puede", "ella", "esta", "esto", "cada", "otro"
    );

    private final WebClient webClient;
    private final String apiKey;
    private final boolean enabled;

    public ClusteringService(@Value("${gemini.api-key:}") String apiKey) {
        this.apiKey = apiKey;
        this.enabled = apiKey != null && !apiKey.isBlank();
        this.webClient = WebClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com/v1beta")
                .defaultHeader("Content-Type", "application/json")
                .build();
    }

    public record TicketRecord(String title, long id) {}
    private record ProcessedTicket(TicketRecord ticket, List<String> keywords) {}

    public Mono<List<ClusterResult>> cluster(List<TicketRecord> tickets) {
        if (tickets.isEmpty()) return Mono.just(List.of());

        if (enabled) {
            return clusterWithLLM(tickets);
        }
        return Mono.just(clusterLocally(tickets));
    }

    private List<ClusterResult> clusterLocally(List<TicketRecord> tickets) {
        List<ProcessedTicket> processed = tickets.stream()
                .map(t -> new ProcessedTicket(t, extractKeywords(t.title())))
                .toList();

        List<ClusterResult> clusters = new ArrayList<>();
        Set<Integer> assigned = new HashSet<>();

        for (int i = 0; i < processed.size(); i++) {
            if (assigned.contains(i)) continue;

            ProcessedTicket pivot = processed.get(i);
            List<TicketRecord> group = new ArrayList<>();
            group.add(pivot.ticket);

            for (int j = i + 1; j < processed.size(); j++) {
                if (assigned.contains(j)) continue;
                double similarity = cosineSimilarity(pivot.keywords, processed.get(j).keywords);
                if (similarity > 0.25) {
                    group.add(processed.get(j).ticket);
                    assigned.add(j);
                }
            }
            assigned.add(i);

            if (group.size() >= 2) {
                String topic = inferTopic(group.stream()
                        .flatMap(t -> extractKeywords(t.title()).stream())
                        .toList());
                List<String> topKw = group.stream()
                        .flatMap(t -> extractKeywords(t.title()).stream())
                        .collect(Collectors.groupingBy(k -> k, Collectors.counting()))
                        .entrySet().stream()
                        .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                        .limit(5)
                        .map(Map.Entry::getKey)
                        .toList();

                clusters.add(new ClusterResult(topic, topKw,
                        group.stream().map(TicketRecord::id).toList(), group.size()));
            }
        }

        return clusters;
    }

    @SuppressWarnings("unchecked")
    private Mono<List<ClusterResult>> clusterWithLLM(List<TicketRecord> tickets) {
        String ticketList = tickets.stream()
                .map(t -> "- [" + t.id() + "] " + t.title())
                .collect(Collectors.joining("\n"));

        String prompt = """
                Agrupa los siguientes tickets de soporte en clusters según su similitud temática.
                Para cada cluster, proporciona:
                - topic: nombre corto del tema (español, máx 4 palabras)
                - ticket_ids: lista de IDs separados por coma

                Tickets:
                %s

                Responde SOLO con JSON en este formato:
                {"clusters": [{"topic": "...", "ticket_ids": [1,2,3]}]}
                """.formatted(ticketList);

        return webClient.post()
                .uri("/models/gemini-pro:generateContent?key=" + apiKey)
                .bodyValue(Map.of("contents", List.of(
                        Map.of("parts", List.of(Map.of("text", prompt)))))
                )
                .retrieve()
                .bodyToMono(new org.springframework.core.ParameterizedTypeReference<Map<String, Object>>() {})
                .map(this::parseLLMClusters)
                .onErrorResume(e -> Mono.just(clusterLocally(tickets)));
    }

    @SuppressWarnings("unchecked")
    private List<ClusterResult> parseLLMClusters(Map<String, Object> response) {
        try {
            var candidates = (List<Map<String, Object>>) response.get("candidates");
            var content = (Map<String, Object>) candidates.get(0).get("content");
            var parts = (List<Map<String, Object>>) content.get("parts");
            String text = (String) parts.get(0).get("text");

            int start = text.indexOf('{');
            int end = text.lastIndexOf('}') + 1;
            if (start < 0 || end <= start) return List.of();

            String json = text.substring(start, end);
            var mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            var root = mapper.readTree(json);
            var clusters = root.get("clusters");

            List<ClusterResult> results = new ArrayList<>();
            for (var c : clusters) {
                String topic = c.get("topic").asText();
                var ids = c.get("ticket_ids");
                List<Long> ticketIds = new ArrayList<>();
                ids.forEach(id -> ticketIds.add(id.asLong()));
                results.add(new ClusterResult(topic, List.of(), ticketIds, ticketIds.size()));
            }
            return results;
        } catch (Exception e) {
            return List.of();
        }
    }

    private List<String> extractKeywords(String text) {
        if (text == null) return List.of();
        return Arrays.stream(text.toLowerCase()
                .replaceAll("[^a-záéíóúñüa-zA-Z0-9\\s]", " ")
                .split("\\s+"))
                .filter(w -> w.length() > 3)
                .filter(w -> !STOPWORDS.contains(w))
                .distinct()
                .toList();
    }

    private double cosineSimilarity(List<String> a, List<String> b) {
        Set<String> union = new HashSet<>(a);
        union.addAll(b);
        long dot = a.stream().filter(b::contains).count();
        double normA = Math.sqrt(a.size());
        double normB = Math.sqrt(b.size());
        if (normA == 0 || normB == 0) return 0;
        return dot / (normA * normB);
    }

    private String inferTopic(List<String> keywords) {
        return keywords.stream()
                .collect(Collectors.groupingBy(k -> k, Collectors.counting()))
                .entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(e -> e.getKey())
                .orElse("general");
    }

    public record ClusterResult(String topic, List<String> keywords, List<Long> ticketIds, int count) {}
}
