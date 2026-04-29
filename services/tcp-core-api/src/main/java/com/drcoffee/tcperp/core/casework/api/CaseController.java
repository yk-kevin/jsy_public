package com.drcoffee.tcperp.core.casework.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.core.casework.application.CaseService;
import com.drcoffee.tcperp.core.casework.domain.CaseRecord;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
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
  public List<CaseRecord> list(CurrentUser user) {
    return caseService.list(user);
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
}
