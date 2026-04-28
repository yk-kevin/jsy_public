package com.drcoffee.tcperp.common.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class JwtService {
  private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
  private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();
  private final ObjectMapper objectMapper;
  private final String secret;
  private final long ttlSeconds;

  public JwtService(
      ObjectMapper objectMapper,
      @Value("${tcp-erp.jwt.secret:${TCP_ERP_JWT_SECRET:local-dev-secret-change-me}}")
          String secret,
      @Value("${tcp-erp.jwt.ttl-seconds:${TCP_ERP_JWT_TTL_SECONDS:28800}}") long ttlSeconds) {
    this.objectMapper = objectMapper;
    this.secret = secret;
    this.ttlSeconds = ttlSeconds;
  }

  public String issue(CurrentUser user) {
    try {
      Map<String, Object> header = Map.of("alg", "HS256", "typ", "JWT");
      Map<String, Object> payload = new LinkedHashMap<>();
      payload.put("sub", user.loginId());
      payload.put("userId", user.userId());
      payload.put("displayName", user.displayName());
      payload.put("roleCode", user.roleCode());
      payload.put("effectiveRoleCode", user.effectiveRoleCode());
      payload.put("salesGroup", user.salesGroup());
      payload.put("managerUserId", user.managerUserId());
      payload.put("iat", Instant.now().getEpochSecond());
      payload.put("exp", Instant.now().plusSeconds(ttlSeconds).getEpochSecond());
      String unsigned =
          encode(objectMapper.writeValueAsBytes(header))
              + "."
              + encode(objectMapper.writeValueAsBytes(payload));
      return unsigned + "." + sign(unsigned);
    } catch (Exception caught) {
      throw new IllegalStateException("Failed to issue JWT", caught);
    }
  }

  public CurrentUser verify(String token) {
    try {
      String[] parts = token.split("\\.");
      if (parts.length != 3) {
        throw new IllegalArgumentException("Malformed token");
      }
      String unsigned = parts[0] + "." + parts[1];
      if (!constantTimeEquals(sign(unsigned), parts[2])) {
        throw new IllegalArgumentException("Invalid token signature");
      }
      Map<String, Object> payload =
          objectMapper.readValue(URL_DECODER.decode(parts[1]), new TypeReference<>() {});
      long exp = number(payload.get("exp")).longValue();
      if (Instant.now().getEpochSecond() > exp) {
        throw new IllegalArgumentException("Expired token");
      }
      return new CurrentUser(
          number(payload.get("userId")).longValue(),
          string(payload.get("sub")),
          string(payload.get("displayName")),
          string(payload.get("roleCode")),
          string(payload.get("effectiveRoleCode")),
          string(payload.get("salesGroup")),
          nullableLong(payload.get("managerUserId")));
    } catch (RuntimeException caught) {
      throw caught;
    } catch (Exception caught) {
      throw new IllegalArgumentException("Invalid token", caught);
    }
  }

  private String sign(String unsigned) throws Exception {
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
    return encode(mac.doFinal(unsigned.getBytes(StandardCharsets.UTF_8)));
  }

  private static String encode(byte[] bytes) {
    return URL_ENCODER.encodeToString(bytes);
  }

  private static boolean constantTimeEquals(String left, String right) {
    byte[] a = left.getBytes(StandardCharsets.UTF_8);
    byte[] b = right.getBytes(StandardCharsets.UTF_8);
    if (a.length != b.length) {
      return false;
    }
    int result = 0;
    for (int i = 0; i < a.length; i++) {
      result |= a[i] ^ b[i];
    }
    return result == 0;
  }

  private static Number number(Object value) {
    if (value instanceof Number number) {
      return number;
    }
    return Long.parseLong(String.valueOf(value));
  }

  private static String string(Object value) {
    return value == null ? "" : String.valueOf(value);
  }

  private static Long nullableLong(Object value) {
    if (value == null) {
      return null;
    }
    String text = String.valueOf(value);
    return text.isBlank() || "null".equals(text) ? null : Long.parseLong(text);
  }
}
