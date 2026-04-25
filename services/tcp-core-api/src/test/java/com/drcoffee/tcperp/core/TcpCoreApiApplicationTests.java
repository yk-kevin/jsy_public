package com.drcoffee.tcperp.core;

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
      "spring.datasource.url=jdbc:h2:mem:core;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.flyway.enabled=false"
    })
class TcpCoreApiApplicationTests {
  @Autowired MockMvc mockMvc;

  @Test
  void healthAndOpenApiAreAvailable() throws Exception {
    mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
    mockMvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
  }

  @Test
  void createsCaseInInquiryDraftStatus() throws Exception {
    mockMvc
        .perform(
            post("/api/core/v1/cases")
                .contentType("application/json")
                .content(
                    """
                    {
                      "customerName": "TCP Sample Customer",
                      "salesUserId": 1,
                      "productName": "Acrylic stand",
                      "productCategory": "acrylic",
                      "expectedQuantity": 1000
                    }
                    """))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.status", is("INQUIRY_DRAFT")));
  }
}
