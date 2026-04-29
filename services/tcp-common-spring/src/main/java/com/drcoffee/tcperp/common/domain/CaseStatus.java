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
  PROOF_SAMPLE_IN_PROGRESS("校正品制作中"),
  PROOF_SAMPLE_SHIPPED("校正品已発送"),
  PROOF_SAMPLE_RECEIVING("校正品受入・客户反馈待登记"),
  CUSTOMER_PROOF_CONFIRMING("客户校正确认中"),
  REPROOF_REQUIRED("再校正"),
  PROOF_APPROVED("校了"),
  SPEC_CHANGE_RECALCULATION("规格变更待重算"),
  WAITING_PLATE_RELEASE("待下版"),
  PLATE_RELEASED_BOM_LOCKED("已下版/BOM已锁定"),
  WAITING_PRODUCTION_ORDER("待生产下达"),
  PRODUCTION_INSTRUCTION_SENT("生産連絡済み"),
  PRODUCTION_IN_PROGRESS("生产中"),
  PRODUCTION_COMPLETED("生産完了"),
  SHIPPED("已出荷"),
  RECEIVED("已入荷"),
  WAITING_FINAL_ESTIMATE("待最終見積"),
  FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK("最終見積待客户反馈登记"),
  CUSTOMER_ORDER_NOT_RECEIVED("顧客発注書未受领"),
  WAITING_PURCHASE_POSTING("待仕入计上"),
  SALES_DATA_NOT_IMPORTED("売上数据未取込"),
  POSTED("已计上"),
  COMPLETED("已完结"),
  LOST_OR_CANCELLED("失注/取消");

  private final String label;

  CaseStatus(String label) {
    this.label = label;
  }

  public String label() {
    return label;
  }

  public static CaseStatus fromStoredValue(String value) {
    if ("ROUGH_QUOTE_PENDING_CUSTOMER_FEEDBACK".equals(value)) {
      return ESTIMATE_PENDING_CUSTOMER_CONFIRMATION;
    }
    return CaseStatus.valueOf(value);
  }
}
