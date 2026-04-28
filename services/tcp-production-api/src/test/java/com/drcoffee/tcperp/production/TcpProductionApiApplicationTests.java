package com.drcoffee.tcperp.production;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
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

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(
    properties = {
      "spring.datasource.url=jdbc:h2:mem:production;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
      "spring.datasource.username=sa",
      "spring.datasource.password="
    })
class TcpProductionApiApplicationTests {
  @Autowired MockMvc mockMvc;
  @Autowired JwtService jwtService;
  private final ObjectMapper objectMapper = new ObjectMapper();

  @Test
  void healthAndOpenApiAreAvailable() throws Exception {
    mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
    mockMvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
    mockMvc.perform(get("/api/production/v1/info")).andExpect(status().isOk());
  }

  @Test
  void createsArtworkProofRequestAssetAndCustomerConfirmation() throws Exception {
    var artwork =
        mockMvc
            .perform(
                post("/api/production/v1/artwork-data")
                    .header(HttpHeaders.AUTHORIZATION, bearer("ADMIN"))
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseId": 1001,
                          "productName": "Acrylic stand",
                          "designCount": 18,
                          "expectedQuantity": 12690,
                          "artworkDataUrl": "smb://tcp/artwork/MV260146",
                          "proofColorNotes": "MIMAKI JAPAN CMY+25",
                          "customerComment": "校正色と数量メモ"
                        }
                        """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.artworkDataUrl", is("smb://tcp/artwork/MV260146")))
            .andReturn();

    long artworkId =
        objectMapper.readTree(artwork.getResponse().getContentAsString()).get("artworkDataId").asLong();

    var proofRequest =
        mockMvc
            .perform(
                post("/api/production/v1/proof-requests")
                    .header(HttpHeaders.AUTHORIZATION, bearer("ADMIN"))
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseId": 1001,
                          "artworkDataId": %d,
                          "managementNo": "MV260146",
                          "requestDate": "2026-03-02",
                          "assigneeName": "長谷川",
                          "productName": "Acrylic stand",
                          "partSizesText": "パーツ① 90mm x 200mm",
                          "designCount": 18,
                          "plannedDeliveryDate": "2026-03-04",
                          "plannedQuantity": "12,690pcs程度",
                          "machineMode": "MIMAKIカラー/JAPANカラー",
                          "requiredQuantity": "18種×2パターン×各5部",
                          "proofSpecNotes": "白版逃げ 0.1mm / プライマー有り"
                        }
                        """
                            .formatted(artworkId)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.managementNo", is("MV260146")))
            .andReturn();

    long proofRequestId =
        objectMapper
            .readTree(proofRequest.getResponse().getContentAsString())
            .get("proofRequestId")
            .asLong();

    var proofAsset =
        mockMvc
            .perform(
                post("/api/production/v1/proof-assets")
                    .header(HttpHeaders.AUTHORIZATION, bearer("ADMIN"))
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseId": 1001,
                          "proofRequestId": %d,
                          "versionNo": 1,
                          "proofPdfUrl": "smb://tcp/proof/MV260146/v1.pdf",
                          "proofDataUrl": "smb://tcp/proof/MV260146/data"
                        }
                        """
                            .formatted(proofRequestId)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.confirmationToken", not(nullValue())))
            .andReturn();

    JsonNode assetBody = objectMapper.readTree(proofAsset.getResponse().getContentAsString());
    long proofAssetId = assetBody.get("proofAssetId").asLong();
    String token = assetBody.get("confirmationToken").asText();

    mockMvc
        .perform(get("/api/production/v1/cases/{caseId}/artwork-data", 1001).header(HttpHeaders.AUTHORIZATION, bearer("ADMIN")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].artworkDataId", is((int) artworkId)));

    mockMvc
        .perform(get("/api/production/v1/cases/{caseId}/proof-requests", 1001).header(HttpHeaders.AUTHORIZATION, bearer("ADMIN")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].proofRequestId", is((int) proofRequestId)));

    mockMvc
        .perform(get("/api/production/v1/cases/{caseId}/proof-assets", 1001).header(HttpHeaders.AUTHORIZATION, bearer("ADMIN")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].proofAssetId", is((int) proofAssetId)));

    mockMvc
        .perform(get("/api/production/v1/proof-confirmations/{token}", token).header(HttpHeaders.AUTHORIZATION, bearer("ADMIN")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.decision", is("PENDING")))
        .andExpect(jsonPath("$.productName", is("Acrylic stand")));

    mockMvc
        .perform(
            post("/api/production/v1/proof-confirmations/{token}/responses", token)
                .header(HttpHeaders.AUTHORIZATION, bearer("ADMIN"))
                .contentType("application/json")
                .content(
                    """
                    {
                      "decision": "APPROVED",
                      "comment": "校了"
                    }
                    """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.decision", is("APPROVED")))
        .andExpect(jsonPath("$.comment", is("校了")));
  }

  private String bearer(String roleCode) {
    return "Bearer "
        + jwtService.issue(new CurrentUser(1L, "admin", "Admin User", roleCode, roleCode));
  }
}
