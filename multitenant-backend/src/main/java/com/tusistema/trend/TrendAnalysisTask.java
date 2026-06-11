package com.tusistema.trend;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class TrendAnalysisTask {

    private static final Logger log = LoggerFactory.getLogger(TrendAnalysisTask.class);

    private final TrendAnalysisService trendAnalysisService;

    public TrendAnalysisTask(TrendAnalysisService trendAnalysisService) {
        this.trendAnalysisService = trendAnalysisService;
    }

    @Scheduled(cron = "0 0 6 * * ?")
    public void runDailyAnalysis() {
        log.info("Starting daily trend analysis for all tenants...");

        trendAnalysisService.analyzeTenant("demo")
                .doOnSuccess(v -> log.info("Daily trend analysis completed"))
                .doOnError(e -> log.error("Daily trend analysis failed", e))
                .subscribe();
    }
}
