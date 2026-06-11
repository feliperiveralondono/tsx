package com.tusistema.config;

import io.r2dbc.pool.ConnectionPool;
import io.r2dbc.pool.ConnectionPoolConfiguration;
import io.r2dbc.spi.ConnectionFactories;
import io.r2dbc.spi.ConnectionFactory;
import io.r2dbc.spi.ConnectionFactoryOptions;
import org.springframework.boot.autoconfigure.r2dbc.R2dbcProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.r2dbc.connection.R2dbcTransactionManager;
import org.springframework.transaction.ReactiveTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;

import java.time.Duration;

@Configuration
@EnableTransactionManagement
public class R2dbcConfig {

    @Bean
    @Primary
    public ConnectionFactory schemaAwareConnectionFactory(R2dbcProperties properties) {
        ConnectionFactoryOptions baseOptions = ConnectionFactoryOptions.parse(properties.getUrl());
        ConnectionFactoryOptions.Builder builder = baseOptions.mutate();
        if (properties.getUsername() != null) {
            builder.option(ConnectionFactoryOptions.USER, properties.getUsername());
        }
        if (properties.getPassword() != null) {
            builder.option(ConnectionFactoryOptions.PASSWORD, properties.getPassword());
        }
        ConnectionFactory base = ConnectionFactories.find(builder.build());

        ConnectionPoolConfiguration poolConfig = ConnectionPoolConfiguration.builder(base)
                .maxSize(10)
                .maxIdleTime(Duration.ofMinutes(5))
                .build();
        ConnectionPool pool = new ConnectionPool(poolConfig);

        return new SchemaAwareConnectionFactory(pool);
    }

    @Bean
    public ReactiveTransactionManager transactionManager(ConnectionFactory connectionFactory) {
        return new R2dbcTransactionManager(connectionFactory);
    }
}
