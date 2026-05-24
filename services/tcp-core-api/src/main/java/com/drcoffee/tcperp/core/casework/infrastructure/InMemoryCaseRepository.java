package com.drcoffee.tcperp.core.casework.infrastructure;

import com.drcoffee.tcperp.common.domain.CaseStatus;
import com.drcoffee.tcperp.common.domain.CaseQuoteStatus;
import com.drcoffee.tcperp.core.casework.domain.CaseRecord;
import com.drcoffee.tcperp.core.casework.domain.CaseStatusHistory;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

public class InMemoryCaseRepository {
  private final AtomicLong caseIds = new AtomicLong(1000);
  private final AtomicLong historyIds = new AtomicLong(1);
  private final Map<Long, CaseRecord> cases = new ConcurrentHashMap<>();
  private final List<CaseStatusHistory> histories = new ArrayList<>();

  public CaseRecord create(
      String caseNo,
      Long customerId,
      String customerName,
      Long customerContactId,
      Long productId,
      Long specTemplateId,
      Long salesUserId,
      String productName,
      String productCategory,
      Integer expectedQuantity,
      Integer actualQuantity,
      List<Integer> expectedQuantityCandidates,
      Integer styleCount,
      LocalDate expectedDeliveryDate,
      LocalDate expectedDeliveryStartDate,
      LocalDate expectedDeliveryEndDate,
      String salesGroup) {
    long id = caseIds.incrementAndGet();
    Instant now = Instant.now();
    CaseStatus status = CaseStatus.INQUIRY_DRAFT;
    CaseRecord record =
        new CaseRecord(
            id,
            caseNo,
            customerId,
            customerName,
            customerContactId,
            productId,
            specTemplateId,
            salesUserId,
            null,
            "NEW",
            null,
            null,
            null,
            null,
            null,
            status,
            status.label(),
            CaseQuoteStatus.FIRST_QUOTE_IN_PROGRESS,
            CaseQuoteStatus.FIRST_QUOTE_IN_PROGRESS.label(),
            1,
            productName,
            productCategory,
            expectedQuantity,
            actualQuantity,
            expectedQuantityCandidates == null ? List.of() : List.copyOf(expectedQuantityCandidates),
            styleCount,
            expectedDeliveryDate,
            expectedDeliveryStartDate,
            expectedDeliveryEndDate,
            salesGroup,
            null,
            0,
            null,
            null,
            0,
            0,
            false,
            now,
            now);
    cases.put(id, record);
    return record;
  }

  public List<CaseRecord> list() {
    return cases.values().stream().sorted(Comparator.comparing(CaseRecord::caseId)).toList();
  }

  public CaseRecord get(long caseId) {
    CaseRecord record = cases.get(caseId);
    if (record == null) {
      throw new IllegalArgumentException("案件が見つかりません: " + caseId);
    }
    return record;
  }

  public CaseRecord updateStatus(long caseId, CaseStatus status) {
    CaseRecord current = get(caseId);
    CaseRecord updated =
        new CaseRecord(
            current.caseId(),
            current.caseNo(),
            current.customerId(),
            current.customerName(),
            current.customerContactId(),
            current.productId(),
            current.specTemplateId(),
            current.salesUserId(),
            current.salesUserName(),
            current.caseType(),
            current.sourceCaseId(),
            current.sourceCaseNo(),
            current.reprintRootCaseId(),
            current.reprintRootCaseNo(),
            current.reprintNo(),
            status,
            status.label(),
            current.quoteStatus(),
            current.quoteStatusLabel(),
            current.quoteRoundNo(),
            current.productName(),
            current.productCategory(),
            current.expectedQuantity(),
            current.actualQuantity(),
            current.expectedQuantityCandidates(),
            current.styleCount(),
            current.expectedDeliveryDate(),
            current.expectedDeliveryStartDate(),
            current.expectedDeliveryEndDate(),
            current.salesGroup(),
            current.currentQuoteVersionNo(),
            current.quoteVersionCount(),
            current.latestQuoteNo(),
            current.latestProofNo(),
            current.latestProofRoundNo(),
            current.reproofCount(),
            current.firstProofDone(),
            current.createdAt(),
            Instant.now());
    cases.put(caseId, updated);
    return updated;
  }

  public long nextHistoryId() {
    return historyIds.getAndIncrement();
  }

  public synchronized void appendHistory(CaseStatusHistory history) {
    histories.add(history);
  }
}
