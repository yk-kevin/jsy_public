package com.drcoffee.tcperp.common.api;

import java.time.Instant;
import java.util.List;

public record ApiError(
    String code, String message, List<String> details, String path, Instant timestamp) {
  public static ApiError of(String code, String message, List<String> details, String path) {
    return new ApiError(code, message, details, path, Instant.now());
  }
}
