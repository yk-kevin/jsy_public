package com.drcoffee.tcperp.quote;

import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(
    properties = {
      "spring.datasource.url=jdbc:h2:mem:quote;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.flyway.enabled=false"
    })
class TcpQuoteApiApplicationTests {
  @Autowired MockMvc mockMvc;

  @Test
  void healthAndOpenApiAreAvailable() throws Exception {
    mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
    mockMvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
  }

  @Test
  void createsQuoteInstruction() throws Exception {
    mockMvc
        .perform(
            post("/api/quote/v1/instructions")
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
        .andExpect(jsonPath("$.expectedQuantity", is(1000)));
  }
}
