package com.drcoffee.tcperp.platform.domain;

public record PlatformRole(
    String roleCode, String roleName, String description, String effectiveRoleCode) {}
