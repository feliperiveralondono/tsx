package com.tusistema.gateway.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "app.gateway")
public class GatewayProperties {

    private List<String> domainSuffixes = List.of(".tsxsoftlond.com");

    public List<String> getDomainSuffixes() {
        return domainSuffixes;
    }

    public void setDomainSuffixes(List<String> domainSuffixes) {
        this.domainSuffixes = domainSuffixes;
    }
}
