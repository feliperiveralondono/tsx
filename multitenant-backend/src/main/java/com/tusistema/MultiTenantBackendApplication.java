package com.tusistema;

import com.tusistema.integration.ThurniIntegrationConfig;
import com.tusistema.project.infrastructure.storage.StorageProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
@EnableConfigurationProperties({ThurniIntegrationConfig.class, StorageProperties.class})
public class MultiTenantBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(MultiTenantBackendApplication.class, args);
    }
}
