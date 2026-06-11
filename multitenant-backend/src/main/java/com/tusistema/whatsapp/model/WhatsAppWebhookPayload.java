package com.tusistema.whatsapp.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record WhatsAppWebhookPayload(
    String object,
    List<Entry> entry
) {
    public record Entry(String id, List<Change> changes) {}
    public record Change(Value value, String field) {}
    public record Value(
        @JsonProperty("messaging_product") String messagingProduct,
        Metadata metadata,
        List<Contact> contacts,
        List<Message> messages
    ) {}
    public record Metadata(
        @JsonProperty("display_phone_number") String displayPhoneNumber,
        @JsonProperty("phone_number_id") String phoneNumberId
    ) {}
    public record Contact(Profile profile, @JsonProperty("wa_id") String waId) {}
    public record Profile(String name) {}
    public record Message(
        String from,
        String id,
        String timestamp,
        Text text,
        String type,
        Image image,
        Audio audio,
        Document document,
        Video video
    ) {}
    public record Text(String body) {}
    public record Image(String id, String mimeType, String sha256) {}
    public record Audio(String id, String mimeType) {}
    public record Document(String id, String mimeType, String filename) {}
    public record Video(String id, String mimeType) {}
}
