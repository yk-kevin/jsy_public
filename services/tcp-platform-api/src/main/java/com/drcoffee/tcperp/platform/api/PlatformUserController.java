package com.drcoffee.tcperp.platform.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.platform.application.PlatformUserService;
import com.drcoffee.tcperp.platform.application.PlatformUserService.CreateUserCommand;
import com.drcoffee.tcperp.platform.application.PlatformUserService.LoginResult;
import com.drcoffee.tcperp.platform.domain.PlatformRole;
import com.drcoffee.tcperp.platform.domain.PlatformUser;
import java.util.Collections;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/platform/v1")
class PlatformUserController {
  private final PlatformUserService service;

  PlatformUserController(PlatformUserService service) {
    this.service = service;
  }

  @GetMapping("/roles")
  List<PlatformRole> roles() {
    return service.listRoles();
  }

  @GetMapping("/users")
  List<PlatformUser> users() {
    return service.listUsers();
  }

  @PostMapping("/users")
  @ResponseStatus(HttpStatus.CREATED)
  PlatformUser createUser(@RequestBody CreateUserRequest request) {
    return service.createUser(request.toCommand());
  }

  @PostMapping("/users/batch")
  @ResponseStatus(HttpStatus.CREATED)
  BatchCreateUsersResponse createUsers(@RequestBody BatchCreateUsersRequest request) {
    List<CreateUserRequest> requests =
        request.users() == null ? Collections.emptyList() : request.users();
    List<PlatformUser> created =
        service.createUsers(requests.stream().map(CreateUserRequest::toCommand).toList());
    return new BatchCreateUsersResponse(created.size(), created);
  }

  @PostMapping("/auth/login")
  LoginResult login(@RequestBody LoginRequest request) {
    return service.login(request.loginId(), request.password());
  }

  @GetMapping("/auth/me")
  PlatformUser me(CurrentUser currentUser) {
    return service.me(currentUser.loginId());
  }

  record CreateUserRequest(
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
    CreateUserCommand toCommand() {
      return new CreateUserCommand(
          userNo, loginId, displayName, roleCode, salesStaffCode, salesGroup, managerUserId, email, department, status, password);
    }
  }

  record BatchCreateUsersRequest(List<CreateUserRequest> users) {}

  record BatchCreateUsersResponse(int createdCount, List<PlatformUser> users) {}

  record LoginRequest(String loginId, String password) {}
}
