package com.drcoffee.tcperp.platform.domain;

import java.time.Instant;

public record PlatformUser(
    Long userId,
    String userNo,
    String loginId,
    String displayName,
    String roleCode,
    String roleName,
    String effectiveRoleCode,
    String salesStaffCode,
    String salesGroup,
    Long managerUserId,
    String email,
    String department,
    String status,
    Instant createdAt,
    Instant updatedAt) {}
