package com.doco.catalog.controller;

import com.doco.catalog.domain.entity.CatalogOverride;
import com.doco.catalog.repository.CatalogOverrideRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Synchronizes live stock, prices, hidden SKUs, and owner-uploaded pieces
 * between the admin panel and all public visitors with zero caching lag.
 */
@RestController
public class CatalogLiveStateController {

    private final CatalogOverrideRepository overrideRepository;
    private final ObjectMapper objectMapper;

    public CatalogLiveStateController(
            CatalogOverrideRepository overrideRepository,
            ObjectMapper objectMapper
    ) {
        this.overrideRepository = overrideRepository;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/api/v1/catalog/live-state")
    public ResponseEntity<Map<String, Object>> getLiveState() {
        List<CatalogOverride> all = overrideRepository.findAll();
        all.sort(Comparator.comparing(CatalogOverride::getUpdatedAt, Comparator.nullsLast(Comparator.reverseOrder())));

        Map<String, Map<String, Object>> overrides = new LinkedHashMap<>();
        List<String> hiddenSkus = new ArrayList<>();
        List<JsonNode> customProducts = new ArrayList<>();

        for (CatalogOverride entry : all) {
            if (entry.isHidden()) {
                hiddenSkus.add(entry.getSku());
            }
            if (entry.getStock() != null || entry.getPriceMxn() != null || (entry.getSizeLabel() != null && !entry.getSizeLabel().isBlank())) {
                Map<String, Object> ov = new LinkedHashMap<>();
                if (entry.getStock() != null) ov.put("stock", entry.getStock());
                if (entry.getPriceMxn() != null) ov.put("priceMxn", entry.getPriceMxn());
                if (entry.getSizeLabel() != null && !entry.getSizeLabel().isBlank()) ov.put("sizeLabel", entry.getSizeLabel());
                overrides.put(entry.getSku(), ov);
            }
            if (entry.getCustomProductJson() != null && !entry.getCustomProductJson().isBlank() && !entry.isHidden()) {
                try {
                    customProducts.add(objectMapper.readTree(entry.getCustomProductJson()));
                } catch (Exception ignored) {
                    // Skip malformed JSON rows gracefully
                }
            }
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("overrides", overrides);
        body.put("hiddenSkus", hiddenSkus);
        body.put("customProducts", customProducts);
        body.put("serverTime", Instant.now().toEpochMilli());

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore().mustRevalidate())
                .header("Pragma", "no-cache")
                .body(body);
    }

    @PutMapping("/api/v1/admin/live-state/overrides/{sku}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<Map<String, Object>> upsertOverride(
            @PathVariable String sku,
            @RequestBody Map<String, Object> payload
    ) {
        String cleanSku = sanitizeSku(sku);
        CatalogOverride entity = overrideRepository.findById(cleanSku).orElseGet(() -> new CatalogOverride(cleanSku));

        if (payload.containsKey("stock") && payload.get("stock") instanceof Number n) {
            entity.setStock(Math.max(0, n.intValue()));
        }
        if (payload.containsKey("priceMxn") && payload.get("priceMxn") instanceof Number n) {
            entity.setPriceMxn(Math.max(0, n.intValue()));
        }
        if (payload.containsKey("sizeLabel") && payload.get("sizeLabel") instanceof String s && !s.isBlank()) {
            String cleanSize = s.trim().toUpperCase().replaceAll("[^A-Z0-9 /.-]", "");
            if (cleanSize.length() > 16) cleanSize = cleanSize.substring(0, 16);
            if (!cleanSize.isBlank()) {
                entity.setSizeLabel(cleanSize);
            }
        }
        entity.setUpdatedAt(Instant.now());
        overrideRepository.save(entity);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("sku", cleanSku);
        res.put("stock", entity.getStock() != null ? entity.getStock() : -1);
        res.put("priceMxn", entity.getPriceMxn() != null ? entity.getPriceMxn() : -1);
        res.put("sizeLabel", entity.getSizeLabel() != null ? entity.getSizeLabel() : "");
        res.put("synced", true);
        return ResponseEntity.ok(res);
    }

    @PutMapping("/api/v1/admin/live-state/hidden/{sku}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<Map<String, Object>> hideSku(@PathVariable String sku) {
        String cleanSku = sanitizeSku(sku);
        CatalogOverride entity = overrideRepository.findById(cleanSku).orElseGet(() -> new CatalogOverride(cleanSku));
        entity.setHidden(true);
        entity.setUpdatedAt(Instant.now());
        overrideRepository.save(entity);
        return ResponseEntity.ok(Map.of("sku", cleanSku, "hidden", true));
    }

    @DeleteMapping("/api/v1/admin/live-state/hidden")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<Map<String, Object>> restoreAllHidden() {
        List<CatalogOverride> all = overrideRepository.findAll();
        for (CatalogOverride entity : all) {
            if (entity.isHidden()) {
                entity.setHidden(false);
                entity.setUpdatedAt(Instant.now());
            }
        }
        overrideRepository.saveAll(all);
        return ResponseEntity.ok(Map.of("restored", true));
    }

    @PostMapping("/api/v1/admin/live-state/custom-products")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<Map<String, Object>> saveCustomProduct(@RequestBody JsonNode productNode) {
        if (productNode == null || !productNode.hasNonNull("sku")) {
            return ResponseEntity.badRequest().body(Map.of("error", "SKU requerido"));
        }
        String cleanSku = sanitizeSku(productNode.get("sku").asText());
        CatalogOverride entity = overrideRepository.findById(cleanSku).orElseGet(() -> new CatalogOverride(cleanSku));
        entity.setHidden(false);
        if (productNode.hasNonNull("stock")) {
            entity.setStock(Math.max(0, productNode.get("stock").asInt()));
        }
        if (productNode.hasNonNull("priceMxn")) {
            entity.setPriceMxn(Math.max(0, productNode.get("priceMxn").asInt()));
        }
        entity.setCustomProductJson(productNode.toString());
        entity.setUpdatedAt(Instant.now());
        overrideRepository.save(entity);
        return ResponseEntity.ok(Map.of("sku", cleanSku, "synced", true));
    }

    @DeleteMapping("/api/v1/admin/live-state/custom-products/{sku}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<Map<String, Object>> deleteCustomProduct(@PathVariable String sku) {
        String cleanSku = sanitizeSku(sku);
        overrideRepository.findById(cleanSku).ifPresent(entity -> {
            entity.setCustomProductJson(null);
            entity.setHidden(true);
            entity.setUpdatedAt(Instant.now());
            overrideRepository.save(entity);
        });
        return ResponseEntity.ok(Map.of("sku", cleanSku, "deleted", true));
    }

    private String sanitizeSku(String raw) {
        return raw == null ? "" : raw.trim().toUpperCase().replaceAll("[^A-Z0-9_-]", "");
    }
}
