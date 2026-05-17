package com.drcoffee.tcperp.platform.infrastructure;

import com.drcoffee.tcperp.platform.domain.PlatformRole;
import com.drcoffee.tcperp.platform.domain.PlatformUser;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcPlatformUserRepository {
  private final JdbcTemplate jdbcTemplate;

  public JdbcPlatformUserRepository(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  public List<PlatformRole> listRoles() {
    return jdbcTemplate.query(
        """
        select role_code, role_name, description, effective_role_code
        from platform_roles
        order by
          case role_code
            when 'ADMIN' then 1
            when 'SALES' then 2
            when 'SALES_MANAGER' then 3
            when 'PREPRESS' then 4
            when 'FACTORY' then 5
            else 99
          end
        """,
        this::mapRole);
  }

  public List<PlatformUser> listUsers() {
    return jdbcTemplate.query(
        """
        select u.user_id, u.user_no, u.login_id, u.display_name, u.role_code,
               coalesce(r.role_name, u.role_code) as role_name,
               coalesce(r.effective_role_code, 'ADMIN') as effective_role_code,
               u.sales_staff_code,
               u.sales_group, u.manager_user_id,
               u.email, u.department, u.status, u.created_at, u.updated_at
        from platform_users u
        left join platform_roles r on r.role_code = u.role_code
        order by u.user_id desc
        """,
        this::mapUser);
  }

  public Optional<PlatformUser> findByLoginId(String loginId) {
    List<PlatformUser> users =
        jdbcTemplate.query(
            """
            select u.user_id, u.user_no, u.login_id, u.display_name, u.role_code,
                   coalesce(r.role_name, u.role_code) as role_name,
                   coalesce(r.effective_role_code, 'ADMIN') as effective_role_code,
                   u.sales_staff_code,
                   u.sales_group, u.manager_user_id,
                   u.email, u.department, u.status, u.created_at, u.updated_at
            from platform_users u
            left join platform_roles r on r.role_code = u.role_code
            where u.login_id = ?
            """,
            this::mapUser,
            loginId);
    return users.stream().findFirst();
  }

  public Optional<String> findPasswordHash(String loginId) {
    List<String> hashes =
        jdbcTemplate.query(
            "select password_hash from platform_users where login_id = ? and status = 'ACTIVE'",
            (rs, rowNum) -> rs.getString("password_hash"),
            loginId);
    return hashes.stream().findFirst();
  }

  public PlatformUser createUser(
      String userNo,
      String loginId,
      String displayName,
      String roleCode,
      String salesStaffCode,
      String salesGroup,
      Long managerUserId,
      String email,
      String department,
      String status,
      String password) {
    jdbcTemplate.update(
        """
        insert into platform_users
          (user_no, login_id, display_name, role_code, sales_staff_code, sales_group, manager_user_id,
           email, department, status, password_hash)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        userNo,
        loginId,
        displayName,
        roleCode,
        salesStaffCode,
        salesGroup,
        managerUserId,
        email,
        department,
        status,
        password);
    return findByLoginId(loginId).orElseThrow();
  }

  public void ensureRole(String roleCode) {
    Integer count =
        jdbcTemplate.queryForObject(
            "select count(*) from platform_roles where role_code = ?", Integer.class, roleCode);
    if (count == null || count == 0) {
      throw new IllegalArgumentException("指定されたロールが見つかりません: " + roleCode);
    }
  }

  private PlatformRole mapRole(ResultSet rs, int rowNum) throws SQLException {
    return new PlatformRole(
        rs.getString("role_code"),
        rs.getString("role_name"),
        rs.getString("description"),
        rs.getString("effective_role_code"));
  }

  private PlatformUser mapUser(ResultSet rs, int rowNum) throws SQLException {
    return new PlatformUser(
        rs.getLong("user_id"),
        rs.getString("user_no"),
        rs.getString("login_id"),
        rs.getString("display_name"),
        rs.getString("role_code"),
        rs.getString("role_name"),
        rs.getString("effective_role_code"),
        rs.getString("sales_staff_code"),
        rs.getString("sales_group"),
        nullableLong(rs, "manager_user_id"),
        rs.getString("email"),
        rs.getString("department"),
        rs.getString("status"),
        instant(rs, "created_at"),
        instant(rs, "updated_at"));
  }

  private static Long nullableLong(ResultSet rs, String column) throws SQLException {
    long value = rs.getLong(column);
    return rs.wasNull() ? null : value;
  }

  private static Instant instant(ResultSet rs, String column) throws SQLException {
    Timestamp timestamp = rs.getTimestamp(column);
    return timestamp == null ? null : timestamp.toInstant();
  }
}
