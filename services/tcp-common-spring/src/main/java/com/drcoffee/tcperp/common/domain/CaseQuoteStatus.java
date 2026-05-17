package com.drcoffee.tcperp.common.domain;

public enum CaseQuoteStatus {
  FIRST_QUOTE_IN_PROGRESS("初回見積中"),
  REQUOTE_IN_PROGRESS("再見積中"),
  FINAL_QUOTE_IN_PROGRESS("最終見積中"),
  QUOTE_CONFIRMED("見積確定済み"),
  QUOTE_TERMINATED("見積終了");

  private final String label;

  CaseQuoteStatus(String label) {
    this.label = label;
  }

  public String label() {
    return label;
  }

  public static CaseQuoteStatus fromStoredValue(String value) {
    if (value == null || value.isBlank()) {
      return null;
    }
    return CaseQuoteStatus.valueOf(value);
  }
}
