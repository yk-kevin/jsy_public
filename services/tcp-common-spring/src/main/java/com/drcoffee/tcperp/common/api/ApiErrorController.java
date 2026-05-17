package com.drcoffee.tcperp.common.api;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ApiErrorController implements ErrorController {
  @RequestMapping("/error")
  ResponseEntity<Map<String, Object>> error(HttpServletRequest request) {
    int status = status(request);
    String message = message(status);
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("message", message);
    body.put("timestamp", Instant.now().toString());
    body.put("status", status);
    body.put("error", message);
    body.put("path", path(request));
    return ResponseEntity.status(status).body(body);
  }

  private static int status(HttpServletRequest request) {
    Object value = request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE);
    if (value instanceof Integer statusCode) {
      return statusCode;
    }
    return HttpStatus.INTERNAL_SERVER_ERROR.value();
  }

  private static String path(HttpServletRequest request) {
    Object value = request.getAttribute(RequestDispatcher.ERROR_REQUEST_URI);
    return value instanceof String requestUri ? requestUri : request.getRequestURI();
  }

  private static String message(int status) {
    return switch (status) {
      case 400 -> "入力内容を確認してください。";
      case 401 -> "ログイン情報が確認できません。";
      case 403 -> "この操作を行う権限がありません。";
      case 404 -> "指定された API が見つかりません。";
      case 405 -> "この操作は許可されていません。";
      case 409 -> "処理が競合しました。最新状態を確認してください。";
      default -> status >= 500 ? "サーバー処理中にエラーが発生しました。" : "リクエストを処理できませんでした。";
    };
  }
}
