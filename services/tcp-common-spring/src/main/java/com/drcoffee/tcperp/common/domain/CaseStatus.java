package com.drcoffee.tcperp.common.domain;

public enum CaseStatus {
  INQUIRY_DRAFT("询价草稿"),
  WAITING_SPEC_INPUT("待规格录入"),
  WAITING_ESTIMATE("待概算核价"),
  ESTIMATE_PENDING_APPROVAL("概算报价待审批"),
  ESTIMATE_PENDING_CUSTOMER_CONFIRMATION("概算报价待客户确认"),
  WAITING_ARTWORK("待入稿"),
  LOST_OR_CANCELLED("失注/取消");

  private final String label;

  CaseStatus(String label) {
    this.label = label;
  }

  public String label() {
    return label;
  }
}
