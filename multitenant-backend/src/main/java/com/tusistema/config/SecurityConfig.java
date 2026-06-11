package com.tusistema.config;

import com.tusistema.auth.JWTAuthenticationConverter;
import com.tusistema.auth.JWTReactiveAuthenticationManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableReactiveMethodSecurity;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.SecurityWebFiltersOrder;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.security.web.server.authentication.AuthenticationWebFilter;
import org.springframework.security.web.server.context.NoOpServerSecurityContextRepository;
import org.springframework.http.HttpStatus;

@Configuration
@EnableWebFluxSecurity
@EnableReactiveMethodSecurity
public class SecurityConfig {

    private final JWTAuthenticationConverter jwtAuthenticationConverter;
    private final JWTReactiveAuthenticationManager jwtAuthManager;

    public SecurityConfig(
            JWTAuthenticationConverter jwtAuthenticationConverter,
            JWTReactiveAuthenticationManager jwtAuthManager
    ) {
        this.jwtAuthenticationConverter = jwtAuthenticationConverter;
        this.jwtAuthManager = jwtAuthManager;
    }

    @Bean
    public SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity http) {
        var authFilter = new AuthenticationWebFilter(jwtAuthManager);
        authFilter.setServerAuthenticationConverter(jwtAuthenticationConverter);

        return http
            .authorizeExchange(exchanges -> exchanges
                .pathMatchers("/auth/login").permitAll()
                .pathMatchers(HttpMethod.PATCH, "/api/v1/users/activate").permitAll()
                .pathMatchers(HttpMethod.POST, "/api/v1/auth/forgot-password").permitAll()
                .pathMatchers(HttpMethod.PATCH, "/api/v1/auth/reset-password").permitAll()
                .pathMatchers("/api/tenants").permitAll()
                .pathMatchers("/api/tenants/{slug}/config").permitAll()
                .pathMatchers(HttpMethod.POST, "/api/tenants/{slug}/logo").hasRole("SUPER_ADMIN")
                .pathMatchers("/logos/**").permitAll()
                .pathMatchers("/attachments/**").permitAll()
                .pathMatchers(HttpMethod.GET, "/api/v1/platform/config").permitAll()
                .pathMatchers(HttpMethod.POST, "/api/v1/platform/logo").hasRole("SUPER_ADMIN")
                .pathMatchers(HttpMethod.POST, "/api/v1/platform/icon").hasRole("SUPER_ADMIN")
                .pathMatchers(HttpMethod.GET, "/api/v1/whatsapp/webhook").permitAll()
                .pathMatchers(HttpMethod.POST, "/api/v1/whatsapp/webhook").permitAll()
                .pathMatchers("/api/v1/surveys/submit").permitAll()
                .pathMatchers("/api/v1/user/**").hasAnyRole("USER", "AGENTE", "SUPERVISOR", "ADMIN", "SUPER_ADMIN")
                .pathMatchers("/api/v1/agent/**").hasAnyRole("AGENTE", "SUPERVISOR", "ADMIN", "ADMIN_EMPRESA", "SUPER_ADMIN")
                .pathMatchers("/api/v1/tasks/**").hasAnyRole("PM", "PO", "DEVELOPER", "ADMIN_EMPRESA")
                .pathMatchers("/api/v1/admin/users/**").hasAnyRole("ADMIN", "ADMIN_EMPRESA", "PM", "SUPER_ADMIN")
                .pathMatchers("/api/v1/surveys/validate-token").permitAll()
                .pathMatchers("/api/public/**").permitAll()
                .pathMatchers("/api/v1/email/inbound").permitAll()
                .pathMatchers("/api/v1/whatsapp/settings/**").hasAnyRole("ADMIN", "ADMIN_EMPRESA", "SUPER_ADMIN", "ADMIN_TENANT")
                .pathMatchers("/api/v1/email-settings/**").hasAnyRole("ADMIN", "ADMIN_EMPRESA", "SUPER_ADMIN", "ADMIN_TENANT")
                .pathMatchers("/actuator/health/**").permitAll()
                .pathMatchers("/actuator/info").permitAll()
                .pathMatchers("/admin/tenants/provision/stream/**").permitAll()
                .pathMatchers("/api/v1/admin/tenants/provision/stream/**").permitAll()
                .pathMatchers("/api/v1/ai/**").hasAnyRole("AGENTE", "SUPERVISOR", "ADMIN_TENANT")
                .pathMatchers("/api/v1/trends/**").hasAnyRole("AGENTE", "SUPERVISOR", "ADMIN_TENANT")
                .pathMatchers("/api/v1/admin/consumption/**").hasAnyRole("ADMIN_EMPRESA", "SUPER_ADMIN")
                .pathMatchers("/api/v1/admin/**").hasRole("SUPER_ADMIN")
                .pathMatchers(HttpMethod.POST, "/api/v1/users/invite").hasRole("SUPER_ADMIN")
                .pathMatchers(HttpMethod.POST, "/admin/tenants").hasRole("SUPER_ADMIN")
                .pathMatchers("/admin/**").hasRole("SUPER_ADMIN")
                .anyExchange().authenticated()
            )
            .addFilterAt(authFilter, SecurityWebFiltersOrder.AUTHENTICATION)
            .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
            .formLogin(ServerHttpSecurity.FormLoginSpec::disable)
            .csrf(ServerHttpSecurity.CsrfSpec::disable)
            .exceptionHandling(exceptionHandling -> exceptionHandling
                .authenticationEntryPoint((exchange, ex) -> {
                    exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
                    return exchange.getResponse().setComplete();
                })
                .accessDeniedHandler((exchange, denied) -> {
                    exchange.getResponse().setStatusCode(HttpStatus.FORBIDDEN);
                    return exchange.getResponse().setComplete();
                })
            )
            .securityContextRepository(NoOpServerSecurityContextRepository.getInstance())
            .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }
}
