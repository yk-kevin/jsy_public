package com.drcoffee.tcperp.common.domain;

public enum CaseStatus {
  INQUIRY_DRAFT("問い合わせ下書き"),
  WAITING_SPEC_INPUT("仕様入力待ち"),
  WAITING_ESTIMATE("概算原価確認待ち"),
  ESTIMATE_PENDING_APPROVAL("概算見積承認待ち"),
  ESTIMATE_PENDING_CUSTOMER_CONFIRMATION("概算見積顧客確認待ち"),
  WAITING_ARTWORK("入稿待ち"),
  ARTWORK_REGISTERED("入稿登録済み"),
  PROOF_REQUEST_CREATED("校正依頼準備中"),
  PLATEMAKING_IN_PROGRESS("制版処理中"),
  PROOF_PDF_READY("校正PDF完成"),
  PROOF_SAMPLE_IN_PROGRESS("校正品制作中"),
  PROOF_SAMPLE_SHIPPED("校正品発送済み"),
  PROOF_SAMPLE_RECEIVING("校正品受入・フィードバック登録中"),
  CUSTOMER_PROOF_CONFIRMING("顧客校正確認中"),
  REPROOF_REQUIRED("再校正必要"),
  PROOF_APPROVED("校了"),
  SPEC_CHANGE_RECALCULATION("仕様変更・再計算待ち"),
  WAITING_PLATE_RELEASE("下版待ち"),
  PLATE_RELEASED_BOM_LOCKED("下版済み/BOMロック済み"),
  WAITING_PRODUCTION_ORDER("生産指示待ち"),
  PRODUCTION_INSTRUCTION_SENT("生産連絡済み"),
  PRODUCTION_IN_PROGRESS("生産中"),
  PRODUCTION_COMPLETED("生産完了"),
  SHIPPED("出荷済み"),
  RECEIVED("入荷済み"),
  WAITING_FINAL_ESTIMATE("最終見積待ち"),
  FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK("最終見積顧客確認待ち"),
  CUSTOMER_ORDER_NOT_RECEIVED("顧客発注書未受領"),
  WAITING_PURCHASE_POSTING("仕入計上待ち"),
  SALES_DATA_NOT_IMPORTED("売上データ未取込"),
  POSTED("計上済み"),
  COMPLETED("完結済み"),
  LOST_OR_CANCELLED("失注/キャンセル");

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
