package com.tusistema.survey;

import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Mono;

@Repository
public interface SatisfactionSurveyRepository extends ReactiveMongoRepository<SatisfactionSurvey, String> {
    Mono<SatisfactionSurvey> findByTokenId(String tokenId);
    Mono<Boolean> existsByTicketId(long ticketId);
}
