package com.drcoffee.tcperp.core.casework.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.core.casework.application.CaseService;
import com.drcoffee.tcperp.core.casework.domain.CaseRecord;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/core/v1/cases")
public class CaseController {
  private final CaseService caseService;

  public CaseController(CaseService caseService) {
    this.caseService = caseService;
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public CaseRecord create(@Valid @RequestBody CreateCaseRequest request) {
    return caseService.create(request);
  }

  @GetMapping
  public List<CaseRecord> list(
      CurrentUser user,
      @RequestParam(value = "statusGroup", required = false) String statusGroup,
      @RequestParam(value = "quoteStatus", required = false) String quoteStatus,
      @RequestParam(value = "caseNo", required = false) String caseNo,
      @RequestParam(value = "customer", required = false) String customer,
      @RequestParam(value = "deliveryStart", required = false) LocalDate deliveryStart,
      @RequestParam(value = "deliveryEnd", required = false) LocalDate deliveryEnd,
      @RequestParam(value = "salesUserId", required = false) Long salesUserId) {
    return caseService.list(
        user, new CaseListFilter(statusGroup, quoteStatus, caseNo, customer, deliveryStart, deliveryEnd, salesUserId));
  }

  @GetMapping("/{caseId}")
  public CaseRecord get(@PathVariable("caseId") long caseId) {
    return caseService.get(caseId);
  }

  @GetMapping("/by-no/{caseNo}")
  public CaseRecord getByNo(@PathVariable("caseNo") String caseNo) {
    return caseService.getByNo(caseNo);
  }

  @PostMapping("/{caseId}/transitions")
  public CaseRecord transition(
      @PathVariable("caseId") long caseId, @Valid @RequestBody TransitionCaseRequest request) {
    return caseService.transition(caseId, request);
  }

  @PutMapping("/{caseId}")
  public CaseRecord update(
      @PathVariable("caseId") long caseId,
      @Valid @RequestBody UpdateCaseRequest request,
      CurrentUser user) {
    return caseService.update(caseId, request, user);
  }

  @PatchMapping("/{caseId}/actual-quantity")
  public CaseRecord updateActualQuantity(
      @PathVariable("caseId") long caseId,
      @Valid @RequestBody UpdateActualQuantityRequest request,
      CurrentUser user) {
    return caseService.updateActualQuantity(caseId, request.actualQuantity(), user);
  }

  @PatchMapping("/{caseId}/production-cost-inputs")
  public CaseRecord syncProductionCostInputs(
      @PathVariable("caseId") long caseId,
      @Valid @RequestBody SyncProductionCostInputsRequest request,
      CurrentUser user) {
    return caseService.syncProductionCostInputs(caseId, request.deliveryQuantity(), request.styleCount(), user);
  }

  @PostMapping("/{caseId}/copy")
  @ResponseStatus(HttpStatus.CREATED)
  public CaseRecord copy(@PathVariable("caseId") long caseId, CurrentUser user) {
    return caseService.copy(caseId, user);
  }

  public record UpdateActualQuantityRequest(@jakarta.validation.constraints.Min(1) Integer actualQuantity) {}

  public record SyncProductionCostInputsRequest(
      @jakarta.validation.constraints.Min(1) Integer deliveryQuantity,
      @jakarta.validation.constraints.Min(1) Integer styleCount) {}
}
