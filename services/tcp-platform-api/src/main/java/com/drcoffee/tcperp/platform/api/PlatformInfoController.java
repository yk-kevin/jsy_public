package com.drcoffee.tcperp.platform.api;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/platform/v1")
class PlatformInfoController {
  @GetMapping("/info")
  PlatformServiceInfo info() {
    return new PlatformServiceInfo(
        "tcp-platform-api",
        List.of(
            "users", "roles", "customers", "suppliers", "files", "notifications", "audit-logs"));
  }

  record PlatformServiceInfo(String service, List<String> domains) {}
}
