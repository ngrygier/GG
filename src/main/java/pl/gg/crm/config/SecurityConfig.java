package pl.gg.crm.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authorization.AuthenticatedAuthorizationManager;
import org.springframework.security.authorization.AuthorityAuthorizationManager;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.authorization.AuthorizationManagers;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.BearerTokenAuthenticationEntryPoint;
import org.springframework.security.oauth2.server.resource.web.access.BearerTokenAccessDeniedHandler;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import pl.gg.crm.security.authority.AuthorityMapper;
import org.springframework.security.core.userdetails.UserDetailsService;

/**
 * Główna konfiguracja Spring Security dla bezstanowego REST API.
 *
 * <p>Uwierzytelnianie odbywa się wyłącznie przez token Bearer (JWT RS256) w nagłówku
 * {@code Authorization}. Dopóki w kontekście nie ma beana {@link JwtDecoder}
 * (brak skonfigurowanego klucza publicznego), Resource Server nie jest włączany,
 * a wszystkie niepubliczne endpointy odpowiadają 401 (fail-closed).
 */
@Slf4j
@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private static final String[] PUBLIC_ENDPOINTS = {
            "/api/public/**",
            // TODO(LOGIN): kolejne endpointy modułu logowania (np. odświeżanie tokenu przez cookie) dopisywać tutaj.
            "/auth/login",
            // Strona błędów Spring Boot - bez tego wyjątek na publicznym endpoincie kończyłby się 401 zamiast właściwym statusem.
            "/error"
    };

    static final String PASSWORD_CHANGE_ENDPOINT = "/auth/change-password";

    /**
     * Uwierzytelniony użytkownik, który nie musi już zmienić hasła tymczasowego. Token konta z hasłem tymczasowym
     * niesie {@link AuthorityMapper#PASSWORD_CHANGE_REQUIRED} i do czasu zmiany hasła dostaje 403 na każdym innym endpoincie.
     */
    private static final AuthorizationManager<RequestAuthorizationContext> AUTHENTICATED_WITHOUT_PENDING_PASSWORD_CHANGE =
            AuthorizationManagers.allOf(
                    AuthenticatedAuthorizationManager.authenticated(),
                    AuthorizationManagers.not(AuthorityAuthorizationManager.hasAuthority(AuthorityMapper.PASSWORD_CHANGE_REQUIRED)));

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration
    ) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider(
            UserDetailsService userDetailsService,
            PasswordEncoder passwordEncoder
    ) {
        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(userDetailsService);

        provider.setPasswordEncoder(passwordEncoder);

        return provider;
    }
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                   ObjectProvider<JwtDecoder> jwtDecoderProvider,
                                                   JwtAuthenticationConverter jwtAuthenticationConverter,
                                                   DaoAuthenticationProvider authenticationProvider) throws Exception {
        http
                .cors(Customizer.withDefaults())
                // CSRF wyłączony świadomie: API jest bezstanowe, access token jest wysyłany jawnie w nagłówku
                // Authorization (przeglądarka nie dołącza go automatycznie jak cookie), więc atak CSRF nie ma
                // czego wykorzystać. Wyjątek: refresh token w cookie (/auth/**) - chroni go SameSite=Strict,
                // CORS z listą originów i wymagania opisane w SECURITY.md.
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .requestCache(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .authenticationProvider(authenticationProvider)
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(new BearerTokenAuthenticationEntryPoint())
                        .accessDeniedHandler(new BearerTokenAccessDeniedHandler()))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(PUBLIC_ENDPOINTS).permitAll()
                        // Jedyny endpoint dostępny z tokenem wydanym dla hasła tymczasowego.
                        .requestMatchers(HttpMethod.POST, PASSWORD_CHANGE_ENDPOINT).authenticated()
                        .anyRequest().access(AUTHENTICATED_WITHOUT_PENDING_PASSWORD_CHANGE));

        configureJwtResourceServer(http, jwtDecoderProvider.getIfAvailable(), jwtAuthenticationConverter);
        return http.build();
    }

    /**
     * Punkt rozszerzenia JWT. Resource Server jest włączany tylko wtedy, gdy istnieje {@link JwtDecoder} -
     * {@link pl.gg.crm.security.jwt.JwtSecurityConfig} tworzy go po skonfigurowaniu kluczy publicznych
     * ({@code crm.security.jwt.public-keys[...]}).
     */
    private void configureJwtResourceServer(HttpSecurity http,
                                            JwtDecoder jwtDecoder,
                                            JwtAuthenticationConverter jwtAuthenticationConverter) throws Exception {
        if (jwtDecoder == null) {
            // TODO(JWT): usunąć tę gałąź, gdy klucz publiczny RSA będzie zawsze konfigurowany we wszystkich środowiskach.
            log.warn("No JwtDecoder configured (crm.security.jwt.public-keys is empty) - JWT authentication is disabled, "
                    + "every non-public endpoint will respond with 401.");
            return;
        }
        http.oauth2ResourceServer(oauth2 -> oauth2
                .authenticationEntryPoint(new BearerTokenAuthenticationEntryPoint())
                .accessDeniedHandler(new BearerTokenAccessDeniedHandler())
                .jwt(jwt -> jwt
                        .decoder(jwtDecoder)
                        .jwtAuthenticationConverter(jwtAuthenticationConverter)));
    }
}
