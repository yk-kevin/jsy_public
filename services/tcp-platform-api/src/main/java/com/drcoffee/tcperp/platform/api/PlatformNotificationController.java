package com.drcoffee.tcperp.platform.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/platform/v1/notifications")
class PlatformNotificationController {
  private final JdbcTemplate jdbcTemplate;

  PlatformNotificationController(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @GetMapping
  List<NotificationDto> list(
      CurrentUser user, @RequestParam(value = "unreadOnly", defaultValue = "false") boolean unreadOnly) {
    String unreadWhere = unreadOnly ? " and read_at is null" : "";
    return jdbcTemplate.query(
        """
        select notification_id, title, body, business_object_type, business_object_id,
               jump_path, read_at, created_at
        from platform_notifications
        where recipient_user_id = ?
        %s
        order by case when read_at is null then 0 else 1 end, notification_id desc
        limit 50
        """
            .formatted(unreadWhere),
        this::notification,
        user.userId());
  }

  @GetMapping("/unread-count")
  UnreadCountDto unreadCount(CurrentUser user) {
    Long count =
        jdbcTemplate.queryForObject(
            "select count(*) from platform_notifications where recipient_user_id = ? and read_at is null",
            Long.class,
            user.userId());
    return new UnreadCountDto(count == null ? 0 : count);
  }

  @PostMapping("/{notificationId}/read")
  NotificationDto markRead(@PathVariable("notificationId") long notificationId, CurrentUser user) {
    int updated =
        jdbcTemplate.update(
            """
            update platform_notifications
            set read_at = coalesce(read_at, current_timestamp)
            where notification_id = ? and recipient_user_id = ?
            """,
            notificationId,
            user.userId());
    if (updated == 0) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "通知が見つかりません。");
    }
    return get(notificationId, user.userId());
  }

  @PostMapping("/read-all")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void markAllRead(CurrentUser user) {
    jdbcTemplate.update(
        """
        update platform_notifications
        set read_at = coalesce(read_at, current_timestamp)
        where recipient_user_id = ? and read_at is null
        """,
        user.userId());
  }

  private NotificationDto get(long notificationId, long userId) {
    return jdbcTemplate.queryForObject(
        """
        select notification_id, title, body, business_object_type, business_object_id,
               jump_path, read_at, created_at
        from platform_notifications
        where notification_id = ? and recipient_user_id = ?
        """,
        this::notification,
        notificationId,
        userId);
  }

  private NotificationDto notification(ResultSet rs, int rowNum) throws SQLException {
    return new NotificationDto(
        rs.getLong("notification_id"),
        rs.getString("title"),
        rs.getString("body"),
        rs.getString("business_object_type"),
        rs.getString("business_object_id"),
        rs.getString("jump_path"),
        rs.getTimestamp("read_at") == null ? null : rs.getTimestamp("read_at").toLocalDateTime().toString(),
        rs.getTimestamp("created_at").toLocalDateTime().toString());
  }

  record NotificationDto(
      long notificationId,
      String title,
      String body,
      String businessObjectType,
      String businessObjectId,
      String jumpPath,
      String readAt,
      String createdAt) {}

  record UnreadCountDto(long unreadCount) {}
}
