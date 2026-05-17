package com.drcoffee.tcperp.deliveryfinance.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.deliveryfinance.api.SalesPostingService.SalesPostingDto;
import com.drcoffee.tcperp.deliveryfinance.api.SalesPostingService.SalesPostingInput;
import com.drcoffee.tcperp.deliveryfinance.api.SalesPostingService.SalesPostingPaymentInput;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/delivery-finance/v1/sales-postings")
class SalesPostingController {
  private final SalesPostingService salesPostingService;

  SalesPostingController(SalesPostingService salesPostingService) {
    this.salesPostingService = salesPostingService;
  }

  @GetMapping("/{caseId}")
  SalesPostingDto get(@PathVariable("caseId") long caseId) {
    return salesPostingService.getOrCreate(caseId);
  }

  @PutMapping("/{caseId}")
  SalesPostingDto save(
      @PathVariable("caseId") long caseId,
      @RequestBody(required = false) SalesPostingInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER", "FINANCE", "ACCOUNTING");
    return salesPostingService.save(caseId, input);
  }

  @PostMapping("/{caseId}/confirm-payment")
  SalesPostingDto confirmPayment(
      @PathVariable("caseId") long caseId,
      @RequestBody(required = false) SalesPostingPaymentInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER", "FINANCE", "ACCOUNTING");
    return salesPostingService.confirmPayment(caseId, input, user);
  }

  @PostMapping("/{caseId}/finalize")
  SalesPostingDto finalizePosting(@PathVariable("caseId") long caseId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER", "FINANCE", "ACCOUNTING");
    return salesPostingService.finalizePosting(caseId, user);
  }

  private void requireRole(CurrentUser user, String... roles) {
    String role = user == null ? null : user.roleCode();
    for (String allowed : roles) {
      if (allowed.equals(role)) {
        return;
      }
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "この操作を行う権限がありません。");
  }
}
