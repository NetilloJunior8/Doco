package com.doco.catalog.repository;

import com.doco.catalog.domain.entity.CatalogOverride;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CatalogOverrideRepository extends JpaRepository<CatalogOverride, String> {
}
