package com.drcoffee.tcperp.platform;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.common.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(
    properties = {
      "spring.datasource.url=jdbc:h2:mem:platform;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.flyway.enabled=false"
    })
class TcpPlatformApiApplicationTests {
  @Autowired MockMvc mockMvc;
  @Autowired JdbcTemplate jdbcTemplate;
  @Autowired JwtService jwtService;

  @BeforeEach
  void setUpPlatformSchema() {
    jdbcTemplate.execute("drop table if exists platform_users");
    jdbcTemplate.execute("drop table if exists platform_roles");
    jdbcTemplate.execute(
        """
        create table platform_roles (
          role_code varchar(64) primary key,
          role_name varchar(120) not null,
          description varchar(500),
          effective_role_code varchar(64) not null,
          created_at timestamp not null default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table platform_users (
          user_id bigint auto_increment primary key,
          user_no varchar(64) not null unique,
          login_id varchar(120) not null unique,
          display_name varchar(120) not null,
          role_code varchar(64) not null,
          sales_staff_code varchar(64),
          sales_group varchar(40),
          manager_user_id bigint,
          email varchar(200),
          department varchar(120),
          status varchar(40) not null default 'ACTIVE',
          password_hash varchar(200),
          created_at timestamp not null default current_timestamp,
          updated_at timestamp not null default current_timestamp
        )
        """);
    jdbcTemplate.update(
        """
        insert into platform_roles (role_code, role_name, description, effective_role_code)
        values
          ('ADMIN', 'Admin', 'Phase one full access', 'ADMIN'),
          ('SALES', 'Sales', 'Phase one mapped to admin access', 'ADMIN'),
          ('SALES_MANAGER', 'Sales manager', 'Phase one mapped to admin access', 'ADMIN'),
          ('PREPRESS', 'Prepress', 'Phase one mapped to admin access', 'ADMIN'),
          ('FACTORY', 'Factory', 'Phase one mapped to admin access', 'ADMIN')
        """);
    jdbcTemplate.update(
        """
        insert into platform_users
          (user_no, login_id, display_name, role_code, sales_staff_code, email, department, status, password_hash)
        values
          ('U0001', 'admin', 'Admin User', 'ADMIN', 'U0001', 'admin@tcp.local', 'System', 'ACTIVE', 'admin')
        """);
  }

  @Test
  void healthAndOpenApiAreAvailable() throws Exception {
    mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
    mockMvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
    mockMvc.perform(get("/api/platform/v1/info")).andExpect(status().isOk());
  }

  @Test
  void rolesExposePhaseOneAdminEffectivePermission() throws Exception {
    mockMvc
        .perform(get("/api/platform/v1/roles").header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].roleCode").value("ADMIN"))
        .andExpect(jsonPath("$[1].roleCode").value("SALES"))
        .andExpect(jsonPath("$[1].effectiveRoleCode").value("ADMIN"));
  }

  @Test
  void loginReturnsSessionUser() throws Exception {
    mockMvc
        .perform(
            post("/api/platform/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"loginId\":\"admin\",\"password\":\"admin\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.token", not(nullValue())))
        .andExpect(jsonPath("$.user.loginId").value("admin"))
        .andExpect(jsonPath("$.user.effectiveRoleCode").value("ADMIN"));
  }

  @Test
  void createsAndListsUser() throws Exception {
    mockMvc
        .perform(
            post("/api/platform/v1/users")
                .header("Authorization", bearerToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    """
                    {
                      "userNo": "U0002",
                      "loginId": "sales01",
                      "displayName": "Sales User",
                      "roleCode": "SALES",
                      "salesStaffCode": "S001",
                      "email": "sales01@example.com",
                      "department": "Sales",
                      "password": "admin"
                    }
                    """))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.loginId").value("sales01"))
        .andExpect(jsonPath("$.salesStaffCode").value("S001"))
        .andExpect(jsonPath("$.roleName").value("Sales"));

    mockMvc
        .perform(get("/api/platform/v1/users").header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].loginId").value("sales01"));
  }

  @Test
  void batchCreatesUsersForExcelImport() throws Exception {
    mockMvc
        .perform(
            post("/api/platform/v1/users/batch")
                .header("Authorization", bearerToken())
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    """
                    {
                      "users": [
                        {
                          "userNo": "U0002",
                          "loginId": "sales01",
                          "displayName": "Sales User",
                          "roleCode": "SALES",
                          "salesStaffCode": "S001",
                          "department": "Sales"
                        },
                        {
                          "userNo": "U0003",
                          "loginId": "factory01",
                          "displayName": "Factory User",
                          "roleCode": "FACTORY",
                          "department": "Factory"
                        }
                      ]
                    }
                    """))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.createdCount").value(2))
        .andExpect(jsonPath("$.users[1].effectiveRoleCode").value("ADMIN"));
  }

  private String bearerToken() {
    return "Bearer "
        + jwtService.issue(
            new CurrentUser(1L, "admin", "Admin User", "ADMIN", "ADMIN", "OEM", null));
  }
}
