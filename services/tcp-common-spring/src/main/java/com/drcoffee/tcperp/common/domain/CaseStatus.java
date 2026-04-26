package com.drcoffee.tcperp.common.domain;

public enum CaseStatus {
  INQUIRY_DRAFT("询价草稿"),
  WAITING_SPEC_INPUT("待规格录入"),
  WAITING_ESTIMATE("待概算核价"),
  ESTIMATE_PENDING_APPROVAL("概算报价待审批"),
  ESTIMATE_PENDING_CUSTOMER_CONFIRMATION("概算报价待客户确认"),
  WAITING_ARTWORK("待入稿"),
  ARTWORK_REGISTERED("入稿已登记"),
  PROOF_REQUEST_CREATED("校正依頼已提交"),
  PLATEMAKING_IN_PROGRESS("制版处理中"),
  PROOF_PDF_READY("校正PDF完成"),
  CUSTOMER_PROOF_CONFIRMING("客户校正确认中"),
  REPROOF_REQUIRED("再校正"),
  PROOF_APPROVED("校了"),
  SPEC_CHANGE_RECALCULATION("规格变更待重算"),
  LOST_OR_CANCELLED("失注/取消");

  private final String label;

  CaseStatus(String label) {
    this.label = label;
  }

  public String label() {
    return label;
  }
}
