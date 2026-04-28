package com.drcoffee.tcperp.common.security;

public record CurrentUser(
    Long userId,
    String loginId,
    String displayName,
    String roleCode,
    String effectiveRoleCode,
    String salesGroup,
    Long managerUserId) {}
