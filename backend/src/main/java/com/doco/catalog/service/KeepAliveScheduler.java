package com.doco.catalog.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

/**
 * Periodic keep-alive ping to prevent Render free-tier instances from
 * spinning down after 15 minutes of HTTP inactivity.
 */
@Service
@ConditionalOnProperty(name = "app.keep-alive.enabled", havingValue = "true")
public class KeepAliveScheduler {

    private static final Logger log = LoggerFactory.getLogger(KeepAliveScheduler.class);

    private final RestClient restClient;
    private final String keepAliveUrl;

    public KeepAliveScheduler(
            RestClient externalApiRestClient,
            @Value("${app.keep-alive.url:https://doco-wrx6.onrender.com/actuator/health}") String keepAliveUrl
    ) {
        this.restClient = externalApiRestClient;
        this.keepAliveUrl = keepAliveUrl;
    }

    @Scheduled(
            initialDelayString = "${app.keep-alive.interval-ms:840000}",
            fixedRateString = "${app.keep-alive.interval-ms:840000}"
    )
    public void pingHealthEndpoint() {
        try {
            restClient.get()
                    .uri(keepAliveUrl)
                    .retrieve()
                    .toBodilessEntity();
            log.debug("Keep-alive ping succeeded: {}", keepAliveUrl);
        } catch (Exception ex) {
            log.warn("Keep-alive ping failed for {}: {}", keepAliveUrl, ex.getMessage());
        }
    }
}
