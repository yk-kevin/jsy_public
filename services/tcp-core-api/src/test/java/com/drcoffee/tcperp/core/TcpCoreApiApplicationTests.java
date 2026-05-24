package com.drcoffee.tcperp.core;

import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.common.security.JwtService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(
    properties = {
      "spring.datasource.url=jdbc:h2:mem:core;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
      "spring.datasource.username=sa",
      "spring.datasource.password="
    })
class TcpCoreApiApplicationTests {
  @Autowired MockMvc mockMvc;
  @Autowired JwtService jwtService;
  @Autowired JdbcTemplate jdbcTemplate;
  private final ObjectMapper objectMapper = new ObjectMapper();

  @Test
  void healthAndOpenApiAreAvailable() throws Exception {
    mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
    mockMvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
  }

  @Test
  void readsLegacyRoughQuoteCustomerFeedbackStatus() throws Exception {
    jdbcTemplate.update(
        """
        insert into core_cases
          (case_id, case_no, customer_name, sales_user_id, status, product_name, product_category)
        values (9901, 'TEST-LEGACY-STATUS', 'Legacy Customer', 1,
                'ROUGH_QUOTE_PENDING_CUSTOMER_FEEDBACK', 'Legacy Product', 'legacy')
        """);

    mockMvc
        .perform(get("/api/core/v1/cases/{caseId}", 9901).header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status", is("ESTIMATE_PENDING_CUSTOMER_CONFIRMATION")))
        .andExpect(jsonPath("$.statusLabel", is("概算見積顧客確認待ち")));
  }

  @Test
  void createsCasePersistsAndSupportsGuardedTransitions() throws Exception {
    MvcResult created =
        mockMvc
            .perform(
                post("/api/core/v1/cases")
                    .header("Authorization", bearerToken())
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseNo": "TEST-CORE-001",
                          "customerName": "TCP Sample Customer",
                          "salesUserId": 1,
                          "productName": "Acrylic stand",
                          "productCategory": "acrylic",
                          "expectedQuantity": 1000,
                          "styleCount": 3
                        }
                        """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status", is("INQUIRY_DRAFT")))
            .andExpect(jsonPath("$.quoteStatus", is("FIRST_QUOTE_IN_PROGRESS")))
            .andExpect(jsonPath("$.quoteStatusLabel", is("初回見積中")))
            .andExpect(jsonPath("$.quoteRoundNo", is(1)))
            .andExpect(jsonPath("$.styleCount", is(3)))
            .andReturn();

    JsonNode body = objectMapper.readTree(created.getResponse().getContentAsString());
    long caseId = body.get("caseId").asLong();

    mockMvc
        .perform(get("/api/core/v1/cases/{caseId}", caseId).header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.customerName", is("TCP Sample Customer")));

    mockMvc
        .perform(
            get("/api/core/v1/cases")
                .header("Authorization", bearerToken())
                .param("caseStatus", "INQUIRY_DRAFT"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].status", is("INQUIRY_DRAFT")));

    mockMvc
        .perform(
            post("/api/core/v1/cases/{caseId}/transitions", caseId)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "actorUserId": 1,
                      "targetStatus": "WAITING_ARTWORK",
                      "reason": "invalid jump"
                    }
                    """))
        .andExpect(status().isBadRequest());

    mockMvc
        .perform(
            post("/api/core/v1/cases/{caseId}/transitions", caseId)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "actorUserId": 1,
                      "targetStatus": "WAITING_SPEC_INPUT",
                      "reason": "spec registration starts"
                    }
                    """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status", is("WAITING_SPEC_INPUT")));
  }

  @Test
  void supportsArtworkAndProofTransitions() throws Exception {
    MvcResult created =
        mockMvc
            .perform(
                post("/api/core/v1/cases")
                    .header("Authorization", bearerToken())
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseNo": "TEST-CORE-002",
                          "customerName": "TCP Proof Customer",
                          "salesUserId": 1,
                          "productName": "Acrylic key holder",
                          "productCategory": "acrylic",
                          "expectedQuantity": 500,
                          "styleCount": 2
                        }
                        """))
            .andExpect(status().isCreated())
            .andReturn();

    long caseId =
        objectMapper.readTree(created.getResponse().getContentAsString()).get("caseId").asLong();

    String[] targets = {
      "WAITING_SPEC_INPUT",
      "WAITING_ESTIMATE",
      "ESTIMATE_PENDING_CUSTOMER_CONFIRMATION",
      "WAITING_ARTWORK",
      "ARTWORK_REGISTERED",
      "PROOF_REQUEST_CREATED",
      "PLATEMAKING_IN_PROGRESS",
      "PROOF_PDF_READY",
      "CUSTOMER_PROOF_CONFIRMING",
      "PROOF_APPROVED"
    };

    for (String target : targets) {
      mockMvc
          .perform(
              post("/api/core/v1/cases/{caseId}/transitions", caseId)
                  .header("Authorization", bearerToken())
                  .contentType("application/json")
                  .content(
                      """
                      {
                        "actorUserId": 1,
                        "targetStatus": "%s",
                        "reason": "test transition"
                      }
                      """
                          .formatted(target)))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.status", is(target)));
    }
  }

  @Test
  void rejectsCaseCreationWithoutStyleCount() throws Exception {
    mockMvc
        .perform(
            post("/api/core/v1/cases")
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "caseNo": "TEST-CORE-NO-STYLE",
                      "customerName": "TCP Sample Customer",
                      "salesUserId": 1,
                      "productName": "Acrylic stand",
                      "productCategory": "acrylic",
                      "expectedQuantity": 1000
                    }
                    """))
        .andExpect(status().isBadRequest());
  }

  private String bearerToken() {
    return "Bearer "
        + jwtService.issue(
            new CurrentUser(1L, "test-admin", "Test Admin", "ADMIN", "ADMIN", "OEM", null));
  }
}
