package com.drcoffee.tcperp.deliveryfinance.api;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/delivery-finance/v1")
class DeliveryFinanceInfoController {
  @GetMapping("/info")
  DeliveryFinanceServiceInfo info() {
    return new DeliveryFinanceServiceInfo(
        "tcp-delivery-finance-api",
        List.of(
            "delivery-plan", "carton-label", "delivery-note", "purchase-data", "aladdin-posting"));
  }

  record DeliveryFinanceServiceInfo(String service, List<String> domains) {}
}
