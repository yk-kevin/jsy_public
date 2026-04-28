package com.drcoffee.tcperp.quote;

import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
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
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(
    properties = {
      "spring.datasource.url=jdbc:h2:mem:quote;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
      "spring.datasource.username=sa",
      "spring.datasource.password="
    })
class TcpQuoteApiApplicationTests {
  @Autowired MockMvc mockMvc;
  @Autowired JwtService jwtService;
  private final ObjectMapper objectMapper = new ObjectMapper();

  @Test
  void healthAndOpenApiAreAvailable() throws Exception {
    mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
    mockMvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
  }

  @Test
  void createsQuoteLoopRecordsAndCustomerConfirmation() throws Exception {
    MvcResult instruction =
        mockMvc
            .perform(
                post("/api/quote/v1/instructions")
                    .header(HttpHeaders.AUTHORIZATION, bearer("ADMIN"))
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseId": 1001,
                          "requestedBy": 1,
                          "productName": "Acrylic stand",
                          "expectedQuantity": 1000,
                          "remark": "initial estimate"
                        }
                        """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.expectedQuantity", is(1000)))
            .andReturn();

    long instructionId =
        objectMapper
            .readTree(instruction.getResponse().getContentAsString())
            .get("quoteInstructionId")
            .asLong();

    MvcResult calculation =
        mockMvc
            .perform(
                post("/api/quote/v1/cost-calculations")
                    .header(HttpHeaders.AUTHORIZATION, bearer("ADMIN"))
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseId": 1001,
                          "quoteInstructionId": %d,
                          "quantityTier": 1000,
                          "salesUnitPrice": 500,
                          "costTotal": 350000
                        }
                        """
                            .formatted(instructionId)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.grossMarginRate", is(0.3)))
            .andReturn();

    long calculationId =
        objectMapper
            .readTree(calculation.getResponse().getContentAsString())
            .get("costCalculationId")
            .asLong();

    MvcResult document =
        mockMvc
            .perform(
                post("/api/quote/v1/quote-documents")
                    .header(HttpHeaders.AUTHORIZATION, bearer("ADMIN"))
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseId": 1001,
                          "costCalculationId": %d,
                          "customerName": "TCP Sample Customer",
                          "productName": "Acrylic stand",
                          "specSummary": "Acrylic stand 3mm / full color print",
                          "quantity": 1000,
                          "unitPrice": 500,
                          "totalAmount": 500000,
                          "remark": "valid for 30 days"
                        }
                        """
                            .formatted(calculationId)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.confirmationToken", not(nullValue())))
            .andReturn();

    JsonNode documentBody = objectMapper.readTree(document.getResponse().getContentAsString());
    String token = documentBody.get("confirmationToken").asText();

    mockMvc
        .perform(get("/api/quote/v1/cases/{caseId}/instructions", 1001).header(HttpHeaders.AUTHORIZATION, bearer("ADMIN")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].quoteInstructionId", is((int) instructionId)));

    mockMvc
        .perform(get("/api/quote/v1/cases/{caseId}/cost-calculations", 1001).header(HttpHeaders.AUTHORIZATION, bearer("ADMIN")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].costCalculationId", is((int) calculationId)));

    mockMvc
        .perform(get("/api/quote/v1/cases/{caseId}/quote-documents", 1001).header(HttpHeaders.AUTHORIZATION, bearer("ADMIN")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].confirmationToken", is(token)));

    mockMvc
        .perform(get("/api/quote/v1/customer-confirmations/{token}", token).header(HttpHeaders.AUTHORIZATION, bearer("ADMIN")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.decision", is("PENDING")))
        .andExpect(jsonPath("$.productName", is("Acrylic stand")));

    mockMvc
        .perform(
            post("/api/quote/v1/customer-confirmations/{token}/responses", token)
                .header(HttpHeaders.AUTHORIZATION, bearer("ADMIN"))
                .contentType("application/json")
                .content(
                    """
                    {
                      "decision": "CONFIRMED",
                      "comment": "approved"
                    }
                    """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.decision", is("CONFIRMED")))
        .andExpect(jsonPath("$.comment", is("approved")));
  }

  @Test
  void blocksLowMarginQuoteDocumentUntilApproved() throws Exception {
    MvcResult instruction =
        mockMvc
            .perform(
                post("/api/quote/v1/instructions")
                    .header(HttpHeaders.AUTHORIZATION, bearer("ADMIN"))
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseId": 1002,
                          "requestedBy": 1,
                          "productName": "Trading card case",
                          "expectedQuantity": 1000,
                          "remark": "low margin sample"
                        }
                        """))
            .andExpect(status().isCreated())
            .andReturn();

    long instructionId =
        objectMapper
            .readTree(instruction.getResponse().getContentAsString())
            .get("quoteInstructionId")
            .asLong();

    MvcResult calculation =
        mockMvc
            .perform(
                post("/api/quote/v1/cost-calculations")
                    .header(HttpHeaders.AUTHORIZATION, bearer("ADMIN"))
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseId": 1002,
                          "quoteInstructionId": %d,
                          "quantityTier": 1000,
                          "salesUnitPrice": 500,
                          "costTotal": 450000
                        }
                        """
                            .formatted(instructionId)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.grossMarginRate", is(0.1)))
            .andReturn();

    long calculationId =
        objectMapper
            .readTree(calculation.getResponse().getContentAsString())
            .get("costCalculationId")
            .asLong();

    String quoteDocumentBody =
        """
        {
          "caseId": 1002,
          "costCalculationId": %d,
          "customerName": "TCP Sample Customer",
          "productName": "Trading card case",
          "specSummary": "PP case / logo print",
          "quantity": 1000,
          "unitPrice": 500,
          "totalAmount": 500000
        }
        """
            .formatted(calculationId);

    mockMvc
        .perform(
            post("/api/quote/v1/quote-documents")
                .header(HttpHeaders.AUTHORIZATION, bearer("ADMIN"))
                .contentType("application/json")
                .content(quoteDocumentBody))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message", is("Low margin quote requires supervisor approval")));

    mockMvc
        .perform(
            post("/api/quote/v1/quote-documents")
                .header(HttpHeaders.AUTHORIZATION, bearer("ADMIN"))
                .contentType("application/json")
                .content(
                    quoteDocumentBody.replace(
                        "\"totalAmount\": 500000",
                        "\"totalAmount\": 500000, \"approvedLowMargin\": true")))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.status", is("PENDING_CUSTOMER_CONFIRMATION")));
  }

  private String bearer(String roleCode) {
    return "Bearer "
        + jwtService.issue(new CurrentUser(1L, "admin", "Admin User", roleCode, roleCode));
  }
}
