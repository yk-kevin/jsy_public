package com.drcoffee.tcperp.common.domain;

public enum CaseQuoteStatus {
  FIRST_QUOTE_IN_PROGRESS("首轮报价中"),
  REQUOTE_IN_PROGRESS("再报价中"),
  FINAL_QUOTE_IN_PROGRESS("最终报价中"),
  QUOTE_CONFIRMED("报价已确定"),
  QUOTE_TERMINATED("报价终止");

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
