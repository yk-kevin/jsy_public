package com.drcoffee.tcperp.core.casework.application;

import com.drcoffee.tcperp.common.domain.CaseStatus;
import com.drcoffee.tcperp.core.casework.api.CreateCaseRequest;
import com.drcoffee.tcperp.core.casework.api.TransitionCaseRequest;
import com.drcoffee.tcperp.core.casework.domain.CaseRecord;
import com.drcoffee.tcperp.core.casework.domain.CaseStatusHistory;
import com.drcoffee.tcperp.core.casework.infrastructure.InMemoryCaseRepository;
import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class CaseService {
  private static final Map<CaseStatus, List<CaseStatus>> ALLOWED_TRANSITIONS =
      new EnumMap<>(CaseStatus.class);

  static {
    ALLOWED_TRANSITIONS.put(CaseStatus.INQUIRY_DRAFT, List.of(CaseStatus.WAITING_SPEC_INPUT));
    ALLOWED_TRANSITIONS.put(CaseStatus.WAITING_SPEC_INPUT, List.of(CaseStatus.WAITING_ESTIMATE));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.WAITING_ESTIMATE,
        List.of(
            CaseStatus.ESTIMATE_PENDING_APPROVAL,
            CaseStatus.ESTIMATE_PENDING_CUSTOMER_CONFIRMATION));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.ESTIMATE_PENDING_APPROVAL,
        List.of(CaseStatus.ESTIMATE_PENDING_CUSTOMER_CONFIRMATION));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.ESTIMATE_PENDING_CUSTOMER_CONFIRMATION,
        List.of(CaseStatus.WAITING_ARTWORK, CaseStatus.LOST_OR_CANCELLED));
  }

  private final InMemoryCaseRepository repository;

  public CaseService(InMemoryCaseRepository repository) {
    this.repository = repository;
  }

  public CaseRecord create(CreateCaseRequest request) {
    CaseRecord created =
        repository.create(
            request.customerId(),
            request.customerName(),
            request.salesUserId(),
            request.productName(),
            request.productCategory(),
            request.expectedQuantity(),
            request.expectedDeliveryDate());
    repository.appendHistory(
        new CaseStatusHistory(
            repository.nextHistoryId(),
            created.caseId(),
            request.salesUserId(),
            null,
            created.status(),
            "case created",
            null,
            null,
            null,
            Instant.now()));
    return created;
  }

  public List<CaseRecord> list() {
    return repository.list();
  }

  public CaseRecord get(long caseId) {
    return repository.get(caseId);
  }

  public CaseRecord transition(long caseId, TransitionCaseRequest request) {
    CaseRecord current = repository.get(caseId);
    List<CaseStatus> targets = ALLOWED_TRANSITIONS.getOrDefault(current.status(), List.of());
    if (!targets.contains(request.targetStatus())) {
      throw new IllegalArgumentException(
          "Cannot transition case "
              + caseId
              + " from "
              + current.status()
              + " to "
              + request.targetStatus());
    }
    CaseRecord updated = repository.updateStatus(caseId, request.targetStatus());
    repository.appendHistory(
        new CaseStatusHistory(
            repository.nextHistoryId(),
            caseId,
            request.actorUserId(),
            current.status(),
            request.targetStatus(),
            request.reason(),
            request.relatedDocumentType(),
            request.relatedDocumentId(),
            request.remark(),
            Instant.now()));
    return updated;
  }
}
