package com.drcoffee.tcperp.production.api;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/production/v1")
class ProductionInfoController {
  @GetMapping("/info")
  ProductionServiceInfo info() {
    return new ProductionServiceInfo(
        "tcp-production-api",
        List.of("spec", "artwork-data", "proof-request", "plate-release", "production-order"));
  }

  record ProductionServiceInfo(String service, List<String> domains) {}
}
