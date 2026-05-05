package com.drcoffee.tcperp.platform.application;

import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.common.security.JwtService;
import com.drcoffee.tcperp.platform.domain.PlatformRole;
import com.drcoffee.tcperp.platform.domain.PlatformUser;
import com.drcoffee.tcperp.platform.infrastructure.JdbcPlatformUserRepository;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlatformUserService {
  private final JdbcPlatformUserRepository repository;
  private final PasswordEncoder passwordEncoder;
  private final JwtService jwtService;

  public PlatformUserService(
      JdbcPlatformUserRepository repository, PasswordEncoder passwordEncoder, JwtService jwtService) {
    this.repository = repository;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
  }

  public List<PlatformRole> listRoles() {
    return repository.listRoles();
  }

  public List<PlatformUser> listUsers() {
    return repository.listUsers();
  }

  @Transactional
  public PlatformUser createUser(CreateUserCommand command) {
    validate(command);
    repository.ensureRole(command.roleCode());
    String userNo = blankToDefault(command.userNo(), command.loginId());
    String status = blankToDefault(command.status(), "ACTIVE");
    String password = passwordEncoder.encode(blankToDefault(command.password(), "admin"));
    return repository.createUser(
        userNo,
        command.loginId().trim(),
        command.displayName().trim(),
        command.roleCode().trim(),
        blankToNull(command.salesStaffCode()),
        blankToNull(command.salesGroup()),
        command.managerUserId(),
        blankToNull(command.email()),
        blankToNull(command.department()),
        status,
        password);
  }

  @Transactional
  public List<PlatformUser> createUsers(List<CreateUserCommand> commands) {
    return commands.stream().map(this::createUser).toList();
  }

  public LoginResult login(String loginId, String password) {
    if (loginId == null || password == null) {
      throw new IllegalArgumentException("Invalid login id or password");
    }
    PlatformUser user = repository.findByLoginId(loginId.trim()).orElseThrow();
    String hash = repository.findPasswordHash(loginId.trim()).orElseThrow();
    if (!matchesPassword(password, hash)) {
      throw new IllegalArgumentException("Invalid login id or password");
    }
    String token =
        jwtService.issue(
            new CurrentUser(
                user.userId(),
                user.loginId(),
                user.displayName(),
                user.roleCode(),
                user.effectiveRoleCode(),
                user.salesGroup(),
                user.managerUserId()));
    return new LoginResult(token, user);
  }

  public PlatformUser me(String loginId) {
    return repository.findByLoginId(blankToDefault(loginId, "admin")).orElseThrow();
  }

  private static void validate(CreateUserCommand command) {
    if (isBlank(command.loginId())) {
      throw new IllegalArgumentException("loginId is required");
    }
    if (isBlank(command.displayName())) {
      throw new IllegalArgumentException("displayName is required");
    }
    if (isBlank(command.roleCode())) {
      throw new IllegalArgumentException("roleCode is required");
    }
  }

  private static String blankToDefault(String value, String fallback) {
    return isBlank(value) ? fallback : value.trim();
  }

  private static String blankToNull(String value) {
    return isBlank(value) ? null : value.trim();
  }

  private static boolean isBlank(String value) {
    return value == null || value.isBlank();
  }

  private boolean matchesPassword(String rawPassword, String storedHash) {
    if (storedHash == null) {
      return false;
    }
    if (storedHash.startsWith("$2a$") || storedHash.startsWith("$2b$") || storedHash.startsWith("$2y$")) {
      return passwordEncoder.matches(rawPassword, storedHash);
    }
    return storedHash.equals(rawPassword);
  }

  public record CreateUserCommand(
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
      String password) {}

  public record LoginResult(String token, PlatformUser user) {}
}
