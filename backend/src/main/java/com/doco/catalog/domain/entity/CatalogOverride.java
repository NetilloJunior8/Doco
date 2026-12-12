package com.doco.catalog.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

/**
 * Persists real-time admin overrides (stock, price, deleted/hidden flag, and
 * owner-uploaded custom garments) so every public visitor immediately sees
 * live inventory and pricing changes in sync.
 */
@Entity
@Table(name = "catalog_overrides")
public class CatalogOverride {

    @Id
    @Column(name = "sku", length = 64, nullable = false)
    private String sku;

    @Column(name = "stock")
    private Integer stock;

    @Column(name = "price_mxn")
    private Integer priceMxn;

    @Column(name = "size_label", length = 32)
    private String sizeLabel;

    @Column(name = "hidden", nullable = false)
    private boolean hidden = false;

    @Column(name = "custom_product_json", columnDefinition = "TEXT")
    private String customProductJson;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public CatalogOverride() {
    }

    public CatalogOverride(String sku) {
        this.sku = sku;
        this.updatedAt = Instant.now();
    }

    public String getSku() {
        return sku;
    }

    public void setSku(String sku) {
        this.sku = sku;
    }

    public Integer getStock() {
        return stock;
    }

    public void setStock(Integer stock) {
        this.stock = stock;
    }

    public Integer getPriceMxn() {
        return priceMxn;
    }

    public void setPriceMxn(Integer priceMxn) {
        this.priceMxn = priceMxn;
    }

    public String getSizeLabel() {
        return sizeLabel;
    }

    public void setSizeLabel(String sizeLabel) {
        this.sizeLabel = sizeLabel;
    }

    public boolean isHidden() {
        return hidden;
    }

    public void setHidden(boolean hidden) {
        this.hidden = hidden;
    }

    public String getCustomProductJson() {
        return customProductJson;
    }

    public void setCustomProductJson(String customProductJson) {
        this.customProductJson = customProductJson;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
