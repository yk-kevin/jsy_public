package com.drcoffee.tcperp.core.casework.application;

import com.drcoffee.tcperp.common.domain.CaseStatus;
import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.core.casework.api.CaseListFilter;
import com.drcoffee.tcperp.core.casework.api.CreateCaseRequest;
import com.drcoffee.tcperp.core.casework.api.TransitionCaseRequest;
import com.drcoffee.tcperp.core.casework.api.UpdateCaseRequest;
import com.drcoffee.tcperp.core.casework.domain.CaseRecord;
import com.drcoffee.tcperp.core.casework.domain.CaseStatusHistory;
import com.drcoffee.tcperp.core.casework.infrastructure.JdbcCaseRepository;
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
        List.of(
            CaseStatus.WAITING_ARTWORK,
            CaseStatus.PROOF_REQUEST_CREATED,
            CaseStatus.SPEC_CHANGE_RECALCULATION,
            CaseStatus.LOST_OR_CANCELLED));
    ALLOWED_TRANSITIONS.put(CaseStatus.WAITING_ARTWORK, List.of(CaseStatus.ARTWORK_REGISTERED));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.ARTWORK_REGISTERED, List.of(CaseStatus.PROOF_REQUEST_CREATED));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.PROOF_REQUEST_CREATED, List.of(CaseStatus.PLATEMAKING_IN_PROGRESS));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.PLATEMAKING_IN_PROGRESS, List.of(CaseStatus.PROOF_PDF_READY));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.PROOF_PDF_READY, List.of(CaseStatus.CUSTOMER_PROOF_CONFIRMING));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.CUSTOMER_PROOF_CONFIRMING,
        List.of(
            CaseStatus.PROOF_SAMPLE_RECEIVING,
            CaseStatus.PROOF_APPROVED,
            CaseStatus.REPROOF_REQUIRED,
            CaseStatus.SPEC_CHANGE_RECALCULATION));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.PROOF_SAMPLE_RECEIVING,
        List.of(
            CaseStatus.PROOF_APPROVED,
            CaseStatus.REPROOF_REQUIRED,
            CaseStatus.SPEC_CHANGE_RECALCULATION));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.REPROOF_REQUIRED, List.of(CaseStatus.PROOF_REQUEST_CREATED));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.SPEC_CHANGE_RECALCULATION, List.of(CaseStatus.WAITING_ESTIMATE));
    ALLOWED_TRANSITIONS.put(CaseStatus.PROOF_APPROVED, List.of(CaseStatus.WAITING_PLATE_RELEASE));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.WAITING_PLATE_RELEASE, List.of(CaseStatus.PLATE_RELEASED_BOM_LOCKED));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.PLATE_RELEASED_BOM_LOCKED, List.of(CaseStatus.WAITING_PRODUCTION_ORDER));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.WAITING_PRODUCTION_ORDER, List.of(CaseStatus.PRODUCTION_IN_PROGRESS));
    ALLOWED_TRANSITIONS.put(CaseStatus.PRODUCTION_IN_PROGRESS, List.of(CaseStatus.SHIPPED));
    ALLOWED_TRANSITIONS.put(CaseStatus.SHIPPED, List.of(CaseStatus.RECEIVED));
    ALLOWED_TRANSITIONS.put(CaseStatus.RECEIVED, List.of(CaseStatus.WAITING_FINAL_ESTIMATE));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.WAITING_FINAL_ESTIMATE,
        List.of(CaseStatus.FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK,
        List.of(CaseStatus.CUSTOMER_ORDER_NOT_RECEIVED, CaseStatus.LOST_OR_CANCELLED));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.CUSTOMER_ORDER_NOT_RECEIVED, List.of(CaseStatus.SALES_DATA_NOT_IMPORTED));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.SALES_DATA_NOT_IMPORTED,
        List.of(CaseStatus.WAITING_PURCHASE_POSTING, CaseStatus.POSTED));
    ALLOWED_TRANSITIONS.put(CaseStatus.WAITING_PURCHASE_POSTING, List.of(CaseStatus.POSTED));
    ALLOWED_TRANSITIONS.put(CaseStatus.POSTED, List.of(CaseStatus.COMPLETED));
  }

  private final JdbcCaseRepository repository;

  public CaseService(JdbcCaseRepository repository) {
    this.repository = repository;
  }

  public CaseRecord create(CreateCaseRequest request) {
    CaseRecord created =
        repository.create(
            request.caseNo(),
            request.customerId(),
            request.customerName(),
            request.customerContactId(),
            request.salesUserId(),
            request.productName(),
            request.productCategory(),
            request.expectedQuantity(),
            request.actualQuantity(),
            request.expectedQuantityCandidates(),
            request.styleCount(),
            request.expectedDeliveryDate(),
            request.expectedDeliveryStartDate(),
            request.expectedDeliveryEndDate(),
            request.salesGroup());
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

  public List<CaseRecord> list(CurrentUser user) {
    return list(user, new CaseListFilter(null, null, null, null, null, null, null));
  }

  public List<CaseRecord> list(CurrentUser user, CaseListFilter filter) {
    return repository.list(user, filter);
  }

  public CaseRecord get(long caseId) {
    return repository.get(caseId);
  }

  public CaseRecord getByNo(String caseNo) {
    return repository.getByNo(caseNo);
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

  public CaseRecord update(long caseId, UpdateCaseRequest request, CurrentUser user) {
    CaseRecord current = repository.get(caseId);
    if (current.status() != CaseStatus.INQUIRY_DRAFT
        && current.status() != CaseStatus.WAITING_SPEC_INPUT
        && current.status() != CaseStatus.WAITING_ESTIMATE) {
      throw new IllegalArgumentException("Only draft or early estimate cases can be updated");
    }
    CaseRecord updated = repository.update(caseId, request, user);
    repository.appendHistory(
        new CaseStatusHistory(
            repository.nextHistoryId(),
            caseId,
            user == null ? request.salesUserId() : user.userId(),
            current.status(),
            updated.status(),
            "case updated",
            "case",
            String.valueOf(caseId),
            request.remark(),
            Instant.now()));
    return updated;
  }

  public CaseRecord updateActualQuantity(long caseId, Integer actualQuantity, CurrentUser user) {
    CaseRecord current = repository.get(caseId);
    CaseRecord updated = repository.updateActualQuantity(caseId, actualQuantity);
    repository.appendHistory(
        new CaseStatusHistory(
            repository.nextHistoryId(),
            caseId,
            user == null ? updated.salesUserId() : user.userId(),
            current.status(),
            updated.status(),
            "actual quantity updated",
            "case",
            String.valueOf(caseId),
            actualQuantity == null ? "真实数量 cleared" : "真实数量: " + actualQuantity,
            Instant.now()));
    return updated;
  }

  public CaseRecord syncProductionCostInputs(long caseId, Integer deliveryQuantity, Integer styleCount, CurrentUser user) {
    if (deliveryQuantity == null || deliveryQuantity <= 0) {
      throw new IllegalArgumentException("Delivery quantity is required");
    }
    CaseRecord current = repository.get(caseId);
    CaseRecord updated = repository.syncProductionCostInputs(caseId, deliveryQuantity, styleCount);
    repository.appendHistory(
        new CaseStatusHistory(
            repository.nextHistoryId(),
            caseId,
            user == null ? updated.salesUserId() : user.userId(),
            current.status(),
            updated.status(),
            "production cost inputs synced",
            "case",
            String.valueOf(caseId),
            styleCount == null
                ? "deliveryQuantity=" + deliveryQuantity
                : "deliveryQuantity=" + deliveryQuantity + ", styleCount=" + styleCount,
            Instant.now()));
    return updated;
  }

  public CaseRecord copy(long caseId, CurrentUser user) {
    CaseRecord copied = repository.copy(caseId, user);
    repository.appendHistory(
        new CaseStatusHistory(
            repository.nextHistoryId(),
            copied.caseId(),
            user == null ? copied.salesUserId() : user.userId(),
            null,
            copied.status(),
            "case copied",
            "case",
            String.valueOf(caseId),
            "Copied from " + caseId,
            Instant.now()));
    return copied;
  }
}
