package com.drcoffee.tcperp.quote;

import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.common.security.JwtService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.util.List;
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
      "spring.datasource.url=jdbc:h2:mem:quote;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
      "spring.datasource.username=sa",
      "spring.datasource.password="
    })
class TcpQuoteApiApplicationTests {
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
  void createsQuoteLoopRecordsAndCustomerConfirmation() throws Exception {
    MvcResult instruction =
        mockMvc
            .perform(
                post("/api/quote/v1/instructions")
                    .header("Authorization", bearerToken())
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
                    .header("Authorization", bearerToken())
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
                    .header("Authorization", bearerToken())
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
        .perform(
            get("/api/quote/v1/cases/{caseId}/instructions", 1001)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].quoteInstructionId", is((int) instructionId)));

    mockMvc
        .perform(
            get("/api/quote/v1/cases/{caseId}/cost-calculations", 1001)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].costCalculationId", is((int) calculationId)));

    mockMvc
        .perform(
            get("/api/quote/v1/cases/{caseId}/quote-documents", 1001)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].confirmationToken", is(token)));

    mockMvc
        .perform(
            get("/api/quote/v1/customer-confirmations/{token}", token)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.decision", is("PENDING")))
        .andExpect(jsonPath("$.productName", is("Acrylic stand")));

    mockMvc
        .perform(
            post("/api/quote/v1/customer-confirmations/{token}/responses", token)
                .header("Authorization", bearerToken())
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
                    .header("Authorization", bearerToken())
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
                    .header("Authorization", bearerToken())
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
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(quoteDocumentBody))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message", is("低粗利の見積には上長承認が必要です。")));

    mockMvc
        .perform(
            post("/api/quote/v1/quote-documents")
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    quoteDocumentBody.replace(
                        "\"totalAmount\": 500000",
                        "\"totalAmount\": 500000, \"approvedLowMargin\": true")))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.status", is("PENDING_CUSTOMER_CONFIRMATION")));
  }

  @Test
  void sampleFeedbackCreatesProofSampleItemsFromCaseStyleCount() throws Exception {
    long caseId = 3901;
    insertCase(caseId, "QF-TEST-PROOF-3901", 4);

    mockMvc
        .perform(
            post("/api/quote/v1/quote-feedback")
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "caseId": 3901,
                      "decision": "sample",
                      "comment": "顧客が校正サンプルを希望"
                    }
                    """))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.caseBrief.status", is("PROOF_REQUEST_CREATED")));

    Long proofRequestId =
        jdbcTemplate.queryForObject(
            "select proof_request_id from production_proof_requests where case_id = ?",
            Long.class,
            caseId);
    assertNotNull(proofRequestId);
    assertEquals(
        4,
        jdbcTemplate.queryForObject(
            "select design_count from production_proof_requests where proof_request_id = ?",
            Integer.class,
            proofRequestId));
    List<String> itemNames =
        jdbcTemplate.queryForList(
            """
            select item_name
            from production_proof_sample_items
            where proof_request_id = ?
            order by sort_order
            """,
            String.class,
            proofRequestId);
    assertEquals(List.of("柄1", "柄2", "柄3", "柄4"), itemNames);
  }

  @Test
  void createsGridWorkbookAndRecalculatesCells() throws Exception {
    long caseId = 3001;
    insertCase(caseId, "QF-TEST-GRID-3001");

    JsonNode templates =
        readJson(
            mockMvc
                .perform(get("/api/quote/v1/cost-grid-templates").header("Authorization", bearerToken()))
                .andExpect(status().isOk())
                .andReturn());
    JsonNode acrylicTemplate = findByLong(templates, "templateVersionId", 1L);
    assertEquals("原価計算 Excelテンプレート", acrylicTemplate.get("templateName").asText());
    assertEquals("PUBLISHED", acrylicTemplate.get("status").asText());
    assertEquals("PUBLIC", acrylicTemplate.get("visibility").asText());

    long firstVersionId = currentQuoteVersionId(caseId);
    setQuantityTiers(caseId, 2500, 5000, 7500);
    JsonNode workbook = createGridWorkbook(caseId, firstVersionId);
    long workbookId = workbook.get("id").asLong();

    assertEquals(caseId, workbook.get("caseId").asLong());
    assertEquals(firstVersionId, workbook.get("quoteVersionId").asLong());
    assertTrue(hasSheet(workbook, "7500"));
    assertTrue(hasSheet(workbook, "5000"));
    assertTrue(hasSheet(workbook, "2500"));
    assertFalse(hasSheet(workbook, "16200"));
    assertFalse(hasSheet(workbook, "10800"));
    assertFalse(hasSheet(workbook, "5400"));
    assertFalse(hasSheet(workbook, "本体(※8面に変更)"));
    assertFalse(hasSheetRole(workbook, "helper_calculator"));
    assertFalse(hasSheetRole(workbook, "spec_template"));
    assertFalse(hasSheetRole(workbook, "style_detail_template"));
    assertFalse(hasSheetRole(workbook, "content_template"));
    assertTrue(hasSheet(workbook, "御見積書"));
    JsonNode quantitySheet = sheetByRole(workbook, "cost_quantity");
    JsonNode suppliedMaterialColumn = findByText(quantitySheet.get("columns"), "sourceField", "suppliedMaterialFlag");
    assertEquals("支給資材", suppliedMaterialColumn.get("label").asText());
    assertEquals("boolean", suppliedMaterialColumn.get("valueType").asText());
    assertCellMissing(workbook, "7500", "L10");
    assertCellValue(workbook, "7500", "AS13", "false");
    assertCellValue(workbook, "7500", "AC13", "7500");
    assertCellValue(workbook, "7500", "B13", "本体");
    assertCellValue(workbook, "7500", "D13", "透明アクリル3mm厚");
    assertCellValue(workbook, "7500", "G13", "200×120");
    assertCellValue(workbook, "7500", "J13", "UVインクジェット4C＋白 / 0C");
    assertCellValue(workbook, "7500", "Q13", "レーザーカット / トメ付き");
    assertCellValue(workbook, "7500", "D16", "カード210g/㎡");
    assertCellValue(workbook, "7500", "Q16", "断裁 / 裏スリット");
    assertCellValue(workbook, "7500", "D17", "コピー用紙");
    assertCellValue(workbook, "7500", "D19", "OPP #40 クリアヘッダー袋 CH-17");
    assertCellMissing(workbook, "7500", "Y1");
    assertCellHasValueWithoutError(workbook, "7500", "AJ43");
    assertCellHasValueWithoutError(workbook, "7500", "AA43");
    assertCellMissing(workbook, "7500", "AH1");
    assertEquals(
        4,
        jdbcTemplate.queryForObject(
            """
            select count(*)
            from platform_parts
            where part_code in ('PART-BODY', 'PART-BACKING', 'PART-INSTRUCTION', 'PART-OPP')
            """,
            Integer.class));
    assertEquals(
        4,
        jdbcTemplate.queryForObject(
            """
            select count(*)
            from platform_materials
            where material_code in ('MAT-ACRYLIC-3MM', 'MAT-CARD-210G', 'MAT-COPY-PAPER', 'MAT-OPP-40')
            """,
            Integer.class));

    mockMvc
        .perform(
            post("/api/quote/v1/cases/{caseId}/quote-versions/{versionId}/grid-workbook", caseId, firstVersionId)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content("{\"templateVersionId\":1}"))
        .andExpect(status().isConflict());

    JsonNode recalculated =
        patchCells(
            workbookId,
            """
            {
              "cells": [
                { "sheetName": "7500", "cellRef": "AF13", "rawValue": "230" }
              ]
            }
            """);
    assertCellMissing(recalculated, "7500", "L10");
    assertCellMissing(recalculated, "7500", "Y1");
    assertCellValue(recalculated, "7500", "AC13", "7500");
    assertCellValue(recalculated, "7500", "AH13", "1725000");
    assertCellHasValueWithoutError(recalculated, "7500", "AJ43");
    assertCellHasValueWithoutError(recalculated, "7500", "AA43");
    assertCellMissing(recalculated, "7500", "AH1");

    JsonNode unsupportedFunction =
        patchCells(
            workbookId,
            """
            { "cells": [{ "sheetName": "7500", "cellRef": "AF13", "formulaText": "=UNKNOWN(1)" }] }
            """);
    assertCellErrorContains(unsupportedFunction, "7500", "AF13", "対応していない関数です");

    JsonNode divisionByZero =
        patchCells(
            workbookId,
            """
            { "cells": [{ "sheetName": "7500", "cellRef": "AF13", "formulaText": "=1/0" }] }
            """);
    assertCellErrorContains(divisionByZero, "7500", "AF13", "0で割る計算はできません。");

    JsonNode restored =
        patchCells(
            workbookId,
            """
            { "cells": [{ "sheetName": "7500", "cellRef": "AF13", "rawValue": "230", "formulaText": null }] }
            """);
    assertCellValue(restored, "7500", "AF13", "230");
    assertCellValue(restored, "7500", "AH13", "1725000");

    int initial7500Rows = detailRowCount(restored, "7500");
    int initial5000Rows = detailRowCount(restored, "5000");
    JsonNode rowAdded = addGridRow(workbookId, "7500");
    assertEquals(initial7500Rows + 1, detailRowCount(rowAdded, "7500"));
    assertEquals(initial5000Rows, detailRowCount(rowAdded, "5000"));
    String addedRowKey = lastDetailRow(rowAdded, "7500").get("rowKey").asText();
    JsonNode rowDeleted = deleteGridRow(workbookId, "7500", addedRowKey);
    assertEquals(initial7500Rows, detailRowCount(rowDeleted, "7500"));
    assertEquals(initial5000Rows, detailRowCount(rowDeleted, "5000"));

    JsonNode rowAddedForSync = addGridRow(workbookId, "7500");
    String syncedRowKey = lastDetailRow(rowAddedForSync, "7500").get("rowKey").asText();
    assertFalse(hasRow(rowAddedForSync, "5000", syncedRowKey));
    JsonNode syncedRows = syncGridRows(workbookId, "7500");
    assertTrue(hasRow(syncedRows, "5000", syncedRowKey));

    JsonNode suppliedMaterialFlagged =
        patchCells(
            workbookId,
            """
            { "cells": [{ "sheetName": "7500", "cellRef": "AS13", "rawValue": "true" }] }
            """);
    assertCellValue(suppliedMaterialFlagged, "7500", "AS13", "true");
  }

  @Test
  void movicAcrylicTemplateCalculatesAmountOnInitialCreate() throws Exception {
    long caseId = 3011;
    insertCase(caseId, "QF-TEST-MOVIC-3011");
    long firstVersionId = currentQuoteVersionId(caseId);
    setQuantityTiers(caseId, 1000, 2000);
    Long movicTemplateVersionId =
        jdbcTemplate.queryForObject(
            "select template_version_id from quote_cost_grid_template_versions where version_no = 'v11-movic'",
            Long.class);

    JsonNode workbook = createGridWorkbook(caseId, firstVersionId, movicTemplateVersionId);

    assertCellValue(workbook, "1000", "AC13", "1000");
    assertCellValue(workbook, "1000", "AF13", "227");
    assertCellValue(workbook, "1000", "AH13", "227000");
    assertCellValue(workbook, "1000", "AH43", "241500");
    assertSheetHasNoCellErrors(workbook, "1000");
    assertCellValue(workbook, "2000", "AH13", "454000");
    assertSheetHasNoCellErrors(workbook, "2000");
  }

  @Test
  void copiesGridWorkbookAndQuoteDraftAcrossQuoteRounds() throws Exception {
    long caseId = 3002;
    insertCase(caseId, "QF-TEST-ROUND-3002");
    long firstVersionId = currentQuoteVersionId(caseId);
    JsonNode firstWorkbook = createGridWorkbook(caseId, firstVersionId);
    long firstWorkbookId = firstWorkbook.get("id").asLong();

    JsonNode changedFirstWorkbook =
        patchCells(
            firstWorkbookId,
            """
            {
              "cells": [
                { "sheetName": "16200", "cellRef": "AF13", "rawValue": "230" }
              ]
            }
            """);
    assertCellValue(changedFirstWorkbook, "16200", "AH13", "3726000");

    String firstDraft =
        """
        {
          "caseId": %d,
          "quoteVersionId": %d,
          "status": "DRAFT",
          "displayProductName": "Copied grid product",
          "bodySpecText": "Round one body spec",
          "remarks": "round one draft",
          "recipient": { "name": "Buyer", "email": "buyer@example.com", "department": "Sales" },
          "lines": [
            { "enabled": true, "spec": "16200 sheet", "quantity": 16200, "unitPrice": 355 }
          ]
        }
        """
            .formatted(caseId, firstVersionId);
    mockMvc
        .perform(
            put("/api/quote/v1/cases/{caseId}/quote-draft", caseId)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(firstDraft))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.quoteVersionId", is((int) firstVersionId)));

    mockMvc
        .perform(
            post("/api/quote/v1/cases/{caseId}/quote-draft/generate", caseId)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(firstDraft))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.quoteDocumentId", not(nullValue())))
        .andExpect(jsonPath("$.quoteNo", not(nullValue())));

    JsonNode secondVersion =
        readJson(
            mockMvc
                .perform(
                    post("/api/quote/v1/cases/{caseId}/quote-versions", caseId)
                        .header("Authorization", bearerToken())
                        .contentType("application/json")
                        .content(
                            """
                            { "sourceVersionId": %d, "changeSummary": "条件変更" }
                            """
                                .formatted(firstVersionId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("現行")))
                .andReturn());
    long secondVersionId = secondVersion.get("quoteVersionId").asLong();

    JsonNode versions = quoteVersions(caseId);
    assertEquals("現行", findByLong(versions, "quoteVersionId", secondVersionId).get("status").asText());
    assertEquals("履歴", findByLong(versions, "quoteVersionId", firstVersionId).get("status").asText());

    JsonNode readonlyFirst = gridWorkbookByVersion(caseId, firstVersionId);
    assertTrue(readonlyFirst.get("readonly").asBoolean());

    JsonNode copiedSecond = gridWorkbookByVersion(caseId, secondVersionId);
    long secondWorkbookId = copiedSecond.get("id").asLong();
    assertFalse(copiedSecond.get("readonly").asBoolean());
    assertCellValue(copiedSecond, "16200", "AF13", "230");
    assertCellValue(copiedSecond, "16200", "AH13", "3726000");

    JsonNode updatedSecond =
        patchCells(
            secondWorkbookId,
            """
            { "cells": [{ "sheetName": "16200", "cellRef": "AF13", "rawValue": "240" }] }
            """);
    assertCellValue(updatedSecond, "16200", "AH13", "3888000");

    JsonNode unchangedFirst = gridWorkbookByVersion(caseId, firstVersionId);
    assertCellValue(unchangedFirst, "16200", "AH13", "3726000");

    mockMvc
        .perform(
            patch("/api/quote/v1/grid-workbooks/{workbookId}/cells", firstWorkbookId)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    { "cells": [{ "sheetName": "16200", "cellRef": "AF13", "rawValue": "410" }] }
                    """))
        .andExpect(status().isBadRequest())
        .andExpect(
            result -> assertEquals("過去の見積ラウンドは参照専用です。", result.getResponse().getErrorMessage()));

    JsonNode currentDraft =
        readJson(
            mockMvc
                .perform(get("/api/quote/v1/cases/{caseId}/quote-draft", caseId).header("Authorization", bearerToken()))
                .andExpect(status().isOk())
                .andReturn());
    assertEquals(secondVersionId, currentDraft.get("quoteVersionId").asLong());
    assertEquals("Copied grid product", currentDraft.get("displayProductName").asText());
    assertTrue(currentDraft.get("quoteDocumentId").isNull());
    assertTrue(currentDraft.get("quoteNo").isNull());
  }

  @Test
  void generatesGridQuoteDocumentAndPublishesSavedTemplate() throws Exception {
    long caseId = 3003;
    insertCase(caseId, "QF-TEST-TEMPLATE-3003");
    long firstVersionId = currentQuoteVersionId(caseId);
    JsonNode firstWorkbook = createGridWorkbook(caseId, firstVersionId);
    long firstWorkbookId = firstWorkbook.get("id").asLong();
    patchCells(
        firstWorkbookId,
        """
        {
          "cells": [
            { "sheetName": "16200", "cellRef": "AF13", "rawValue": "230" }
          ]
        }
        """);

    JsonNode secondVersion =
        readJson(
            mockMvc
                .perform(
                    post("/api/quote/v1/cases/{caseId}/quote-versions", caseId)
                        .header("Authorization", bearerToken())
                        .contentType("application/json")
                        .content("{\"sourceVersionId\":%d,\"changeSummary\":\"条件変更\"}".formatted(firstVersionId)))
                .andExpect(status().isOk())
                .andReturn());
    long secondVersionId = secondVersion.get("quoteVersionId").asLong();
    JsonNode secondWorkbook = gridWorkbookByVersion(caseId, secondVersionId);
    long secondWorkbookId = secondWorkbook.get("id").asLong();

    JsonNode document =
        readJson(
            mockMvc
                .perform(
                    post("/api/quote/v1/grid-workbooks/{workbookId}/quote-document", secondWorkbookId)
                        .header("Authorization", bearerToken())
                        .contentType("application/json")
                        .content("{\"sheetName\":\"16200\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.caseId", is((int) caseId)))
                .andExpect(jsonPath("$.quantity", is(16200)))
                .andReturn());
    assertTrue(document.get("unitPrice").decimalValue().compareTo(BigDecimal.ZERO) > 0);
    assertTrue(document.get("totalAmount").decimalValue().compareTo(BigDecimal.ZERO) > 0);
    Long storedVersionId =
        jdbcTemplate.queryForObject(
            "select quote_version_id from quote_documents where quote_document_id = ?",
            Long.class,
            document.get("quoteDocumentId").asLong());
    assertEquals(secondVersionId, storedVersionId.longValue());

    JsonNode draftTemplate =
        readJson(
            mockMvc
                .perform(
                    post("/api/quote/v1/grid-workbooks/{workbookId}/save-as-template", secondWorkbookId)
                        .header("Authorization", salesBearerToken())
                        .contentType("application/json")
                        .content(
                            """
                            {
                              "templateName": "個人テンプレートテスト",
                              "productType": "アクリルスタンド"
                            }
                            """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.templateName", is("個人テンプレートテスト")))
                .andExpect(jsonPath("$.status", is("DRAFT")))
                .andExpect(jsonPath("$.visibility", is("PRIVATE")))
                .andExpect(jsonPath("$.parentTemplateVersionId", is(1)))
                .andReturn());
    long draftTemplateId = draftTemplate.get("templateVersionId").asLong();
    String otherSalesToken = bearerTokenFor(3L, "test-sales-2", "Other Sales", "SALES", "SALES");

    assertTrue(templateListContains(salesBearerToken(), draftTemplateId));
    assertTrue(templateListContains(bearerToken(), draftTemplateId));
    assertFalse(templateListContains(otherSalesToken, draftTemplateId));

    JsonNode draftDetail =
        readJson(
            mockMvc
                .perform(
                    get("/api/quote/v1/cost-grid-templates/{templateVersionId}", draftTemplateId)
                        .header("Authorization", salesBearerToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.template.status", is("DRAFT")))
                .andReturn());
    assertTemplateCellFormula(draftDetail, "数量テンプレート", "AH13", "=AC13*AF13");
    assertEquals(0, draftDetail.get("mappings").size());

    long draftSheetId = draftDetail.get("sheets").get(0).get("id").asLong();
    long bodyUnitPriceCellId = templateCell(draftDetail, "数量テンプレート", "AF13").get("id").asLong();
    JsonNode editedDraftDetail =
        readJson(
            mockMvc
                .perform(
                    patch("/api/quote/v1/cost-grid-templates/{templateVersionId}", draftTemplateId)
                        .header("Authorization", salesBearerToken())
                        .contentType("application/json")
                        .content(
                            """
                            {
                              "templateName": "編集済みテンプレート",
                              "productType": "アクリルスタンド",
                              "versionNo": "draft",
                              "visibility": "PRIVATE",
                              "sheets": [
                                {
                                  "id": %d,
                                  "cells": [
                                    {
                                      "id": %d,
                                      "cellRole": "input",
                                      "valueType": "money",
                                      "defaultValue": "399",
                                      "editable": true,
                                      "sensitive": false
                                    }
                                  ]
                                }
                              ]
                            }
                            """
                                .formatted(draftSheetId, bodyUnitPriceCellId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.template.templateName", is("編集済みテンプレート")))
                .andExpect(jsonPath("$.template.status", is("DRAFT")))
                .andReturn());
    JsonNode editedBodyUnitPriceCell = templateCell(editedDraftDetail, "数量テンプレート", "AF13");
    assertEquals("399", editedBodyUnitPriceCell.get("defaultValue").asText());
    assertFalse(editedBodyUnitPriceCell.get("sensitive").asBoolean());

    mockMvc
        .perform(
            get("/api/quote/v1/cost-grid-templates/{templateVersionId}", draftTemplateId)
                .header("Authorization", otherSalesToken))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(
            post("/api/quote/v1/cost-grid-templates/{templateVersionId}/publish", draftTemplateId)
                .header("Authorization", salesBearerToken()))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(
            post("/api/quote/v1/grid-workbooks/{workbookId}/save-as-template", firstWorkbookId)
                .header("Authorization", salesBearerToken())
                .contentType("application/json")
                .content("{\"templateName\":\"Readonly template\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(
            result -> assertEquals("過去の見積ラウンドは参照専用です。", result.getResponse().getErrorMessage()));

    mockMvc
        .perform(
            post("/api/quote/v1/cost-grid-templates/{templateVersionId}/publish", draftTemplateId)
                .header("Authorization", managerBearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status", is("PUBLISHED")))
        .andExpect(jsonPath("$.visibility", is("PUBLIC")));

    mockMvc
        .perform(
            post("/api/quote/v1/cost-grid-templates/{templateVersionId}/publish", draftTemplateId)
                .header("Authorization", bearerToken()))
        .andExpect(status().isBadRequest())
        .andExpect(
            result -> assertEquals("公開できるのは草稿テンプレートのみです。", result.getResponse().getErrorMessage()));

    assertTrue(templateListContains(salesBearerToken(), draftTemplateId));
    assertTrue(templateListContains(otherSalesToken, draftTemplateId));
    mockMvc
        .perform(
            get("/api/quote/v1/cost-grid-templates/{templateVersionId}", draftTemplateId)
                .header("Authorization", otherSalesToken))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.template.status", is("PUBLISHED")));

    JsonNode copiedDraft =
        readJson(
            mockMvc
                .perform(
                    patch("/api/quote/v1/cost-grid-templates/{templateVersionId}", draftTemplateId)
                        .header("Authorization", otherSalesToken)
                        .contentType("application/json")
                        .content("{\"templateName\":\"公開版から草稿保存\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.template.templateName", is("公開版から草稿保存")))
                .andExpect(jsonPath("$.template.status", is("DRAFT")))
                .andExpect(jsonPath("$.template.visibility", is("PRIVATE")))
                .andExpect(jsonPath("$.template.parentTemplateVersionId", is((int) draftTemplateId)))
                .andReturn());
    assertTrue(templateListContains(otherSalesToken, copiedDraft.get("template").get("templateVersionId").asLong()));

    JsonNode adminDraft =
        readJson(
            mockMvc
                .perform(
                    post("/api/quote/v1/grid-workbooks/{workbookId}/save-as-template", secondWorkbookId)
                        .header("Authorization", bearerToken())
                        .contentType("application/json")
                        .content("{\"templateName\":\"Admin draft template\",\"productType\":\"Acrylic\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("DRAFT")))
                .andReturn());
    mockMvc
        .perform(
            post("/api/quote/v1/grid-workbooks/{workbookId}/save-as-template", secondWorkbookId)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content("{\"templateName\":\"Admin draft template\",\"productType\":\"Acrylic\"}"))
        .andExpect(status().isConflict());
    mockMvc
        .perform(
            patch(
                    "/api/quote/v1/cost-grid-templates/{templateVersionId}",
                    copiedDraft.get("template").get("templateVersionId").asLong())
                .header("Authorization", otherSalesToken)
                .contentType("application/json")
                .content("{\"templateName\":\"Admin draft template\"}"))
        .andExpect(status().isConflict());
    mockMvc
        .perform(
            post("/api/quote/v1/cost-grid-templates/{templateVersionId}/publish", adminDraft.get("templateVersionId").asLong())
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status", is("PUBLISHED")))
        .andExpect(jsonPath("$.visibility", is("PUBLIC")));
  }

  private void insertCase(long caseId, String caseNo) {
    insertCase(caseId, caseNo, 3);
  }

  private void insertCase(long caseId, String caseNo, int styleCount) {
    jdbcTemplate.update(
        """
        insert into core_cases
          (case_id, case_no, customer_id, customer_name, sales_user_id, status, product_name,
           product_category, expected_quantity, expected_delivery_date, style_count)
        values (?, ?, 1, 'Grid Test Customer', 1, 'ROUGH_QUOTE_PENDING_COSTING',
                'アクリルスタンド', 'アクリルスタンド', 16200, DATE '2026-05-20', ?)
        """,
        caseId,
        caseNo,
        styleCount);
  }

  private JsonNode readJson(MvcResult result) throws Exception {
    return objectMapper.readTree(result.getResponse().getContentAsString());
  }

  private JsonNode quoteVersions(long caseId) throws Exception {
    return readJson(
        mockMvc
            .perform(get("/api/quote/v1/cases/{caseId}/quote-versions", caseId).header("Authorization", bearerToken()))
            .andExpect(status().isOk())
            .andReturn());
  }

  private long currentQuoteVersionId(long caseId) throws Exception {
    JsonNode versions = quoteVersions(caseId);
    assertFalse(versions.isEmpty());
    JsonNode current = findByText(versions, "status", "現行");
    assertEquals("V1.0", current.get("versionNo").asText());
    return current.get("quoteVersionId").asLong();
  }

  private void setQuantityTiers(long caseId, int... quantities) throws Exception {
    String body =
        "{\"quantities\":["
            + java.util.Arrays.stream(quantities)
                .mapToObj(String::valueOf)
                .collect(java.util.stream.Collectors.joining(","))
            + "]}";
    mockMvc
        .perform(
            put("/api/quote/v1/cases/{caseId}/quantity-tiers", caseId)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(body))
        .andExpect(status().isOk());
  }

  private JsonNode createGridWorkbook(long caseId, long quoteVersionId) throws Exception {
    return createGridWorkbook(caseId, quoteVersionId, 1L);
  }

  private JsonNode createGridWorkbook(long caseId, long quoteVersionId, long templateVersionId) throws Exception {
    return readJson(
        mockMvc
            .perform(
                post("/api/quote/v1/cases/{caseId}/quote-versions/{versionId}/grid-workbook", caseId, quoteVersionId)
                    .header("Authorization", bearerToken())
                    .contentType("application/json")
                    .content("{\"templateVersionId\":" + templateVersionId + "}"))
            .andExpect(status().isOk())
            .andReturn());
  }

  private JsonNode gridWorkbookByVersion(long caseId, long quoteVersionId) throws Exception {
    return readJson(
        mockMvc
            .perform(
                get("/api/quote/v1/cases/{caseId}/quote-versions/{versionId}/grid-workbook", caseId, quoteVersionId)
                    .header("Authorization", bearerToken()))
            .andExpect(status().isOk())
            .andReturn());
  }

  private JsonNode patchCells(long workbookId, String body) throws Exception {
    return readJson(
        mockMvc
            .perform(
                patch("/api/quote/v1/grid-workbooks/{workbookId}/cells", workbookId)
                    .header("Authorization", bearerToken())
                    .contentType("application/json")
                    .content(body))
            .andExpect(status().isOk())
            .andReturn());
  }

  private JsonNode addGridRow(long workbookId, String sheetName) throws Exception {
    return readJson(
        mockMvc
            .perform(
                post("/api/quote/v1/grid-workbooks/{workbookId}/rows", workbookId)
                    .header("Authorization", bearerToken())
                    .contentType("application/json")
                    .content("{\"sheetName\":\"" + sheetName + "\"}"))
            .andExpect(status().isOk())
            .andReturn());
  }

  private JsonNode deleteGridRow(long workbookId, String sheetName, String rowKey) throws Exception {
    return readJson(
        mockMvc
            .perform(
                delete("/api/quote/v1/grid-workbooks/{workbookId}/rows", workbookId)
                    .header("Authorization", bearerToken())
                    .contentType("application/json")
                    .content("{\"sheetName\":\"" + sheetName + "\",\"rowKey\":\"" + rowKey + "\"}"))
            .andExpect(status().isOk())
            .andReturn());
  }

  private JsonNode syncGridRows(long workbookId, String sourceSheetName) throws Exception {
    return readJson(
        mockMvc
            .perform(
                post("/api/quote/v1/grid-workbooks/{workbookId}/quantity-sheets/sync-rows", workbookId)
                    .header("Authorization", bearerToken())
                    .contentType("application/json")
                    .content("{\"sourceSheetName\":\"" + sourceSheetName + "\"}"))
            .andExpect(status().isOk())
            .andReturn());
  }

  private boolean templateListContains(String token, long templateVersionId) throws Exception {
    JsonNode templates =
        readJson(
            mockMvc
                .perform(get("/api/quote/v1/cost-grid-templates").header("Authorization", token))
                .andExpect(status().isOk())
                .andReturn());
    for (JsonNode template : templates) {
      if (template.get("templateVersionId").asLong() == templateVersionId) {
        return true;
      }
    }
    return false;
  }

  private JsonNode findByLong(JsonNode array, String field, long value) {
    for (JsonNode item : array) {
      if (item.has(field) && item.get(field).asLong() == value) {
        return item;
      }
    }
    throw new AssertionError("Missing item where " + field + " = " + value + ": " + array);
  }

  private JsonNode findByText(JsonNode array, String field, String value) {
    for (JsonNode item : array) {
      if (item.has(field) && value.equals(item.get(field).asText())) {
        return item;
      }
    }
    throw new AssertionError("Missing item where " + field + " = " + value + ": " + array);
  }

  private boolean hasSheet(JsonNode workbook, String sheetName) {
    for (JsonNode sheet : workbook.get("sheets")) {
      if (sheetName.equals(sheet.get("sheetName").asText())) {
        return true;
      }
    }
    return false;
  }

  private JsonNode sheetByName(JsonNode workbook, String sheetName) {
    for (JsonNode sheet : workbook.get("sheets")) {
      if (sheetName.equals(sheet.get("sheetName").asText())) {
        return sheet;
      }
    }
    throw new AssertionError("Missing sheet " + sheetName + ": " + workbook);
  }

  private int detailRowCount(JsonNode workbook, String sheetName) {
    int count = 0;
    for (JsonNode row : sheetByName(workbook, sheetName).get("rows")) {
      if (!"summary".equals(row.get("rowKey").asText())) {
        count++;
      }
    }
    return count;
  }

  private JsonNode lastDetailRow(JsonNode workbook, String sheetName) {
    JsonNode last = null;
    for (JsonNode row : sheetByName(workbook, sheetName).get("rows")) {
      if (!"summary".equals(row.get("rowKey").asText())) {
        if (last == null || row.get("rowNo").asInt() >= last.get("rowNo").asInt()) {
          last = row;
        }
      }
    }
    if (last == null) {
      throw new AssertionError("Missing detail rows for " + sheetName + ": " + workbook);
    }
    return last;
  }

  private boolean hasRow(JsonNode workbook, String sheetName, String rowKey) {
    for (JsonNode row : sheetByName(workbook, sheetName).get("rows")) {
      if (rowKey.equals(row.get("rowKey").asText())) {
        return true;
      }
    }
    return false;
  }

  private boolean hasSheetRole(JsonNode workbook, String sheetRole) {
    for (JsonNode sheet : workbook.get("sheets")) {
      if (sheetRole.equals(sheet.get("sheetRole").asText())) {
        return true;
      }
    }
    return false;
  }

  private JsonNode sheetByRole(JsonNode workbook, String sheetRole) {
    for (JsonNode sheet : workbook.get("sheets")) {
      if (sheetRole.equals(sheet.get("sheetRole").asText())) {
        return sheet;
      }
    }
    throw new AssertionError("Missing sheet where sheetRole = " + sheetRole + ": " + workbook);
  }

  private JsonNode cell(JsonNode workbook, String sheetName, String cellRef) {
    for (JsonNode sheet : workbook.get("sheets")) {
      if (!sheetName.equals(sheet.get("sheetName").asText())) {
        continue;
      }
      for (JsonNode cell : sheet.get("cells")) {
        if (cellRef.equals(cell.get("cellRef").asText())) {
          return cell;
        }
      }
    }
    throw new AssertionError("Missing cell " + sheetName + "!" + cellRef);
  }

  private JsonNode templateCell(JsonNode detail, String sheetName, String cellRef) {
    for (JsonNode sheet : detail.get("sheets")) {
      if (!sheetName.equals(sheet.get("sheetName").asText())) {
        continue;
      }
      for (JsonNode cell : sheet.get("cells")) {
        if (cellRef.equals(cell.get("cellRef").asText())) {
          return cell;
        }
      }
    }
    throw new AssertionError("Missing template cell " + sheetName + "!" + cellRef);
  }

  private void assertCellMissing(JsonNode workbook, String sheetName, String cellRef) {
    for (JsonNode sheet : workbook.get("sheets")) {
      if (!sheetName.equals(sheet.get("sheetName").asText())) {
        continue;
      }
      for (JsonNode cell : sheet.get("cells")) {
        assertFalse(cellRef.equals(cell.get("cellRef").asText()), "Unexpected cell " + sheetName + "!" + cellRef);
      }
      return;
    }
    throw new AssertionError("Missing sheet " + sheetName);
  }

  private void assertCellValue(JsonNode workbook, String sheetName, String cellRef, String expectedValue) {
    JsonNode cell = cell(workbook, sheetName, cellRef);
    assertEquals(expectedValue, cell.get("calculatedValue").asText());
    assertNoCellError(cell);
  }

  private void assertCellHasValueWithoutError(JsonNode workbook, String sheetName, String cellRef) {
    JsonNode cell = cell(workbook, sheetName, cellRef);
    assertNotNull(cell.get("calculatedValue"));
    assertFalse(cell.get("calculatedValue").asText().isBlank());
    assertNoCellError(cell);
  }

  private void assertSheetHasNoCellErrors(JsonNode workbook, String sheetName) {
    JsonNode sheet = sheetByName(workbook, sheetName);
    for (JsonNode cell : sheet.get("cells")) {
      assertNoCellError(cell);
    }
  }

  private void assertCellErrorContains(JsonNode workbook, String sheetName, String cellRef, String expectedError) {
    JsonNode error = cell(workbook, sheetName, cellRef).get("errorMessage");
    assertNotNull(error);
    assertTrue(error.asText().contains(expectedError), error.asText());
  }

  private void assertTemplateCellFormula(JsonNode detail, String sheetName, String cellRef, String expectedFormula) {
    assertEquals(expectedFormula, templateCell(detail, sheetName, cellRef).get("formulaText").asText());
  }

  private void assertNoCellError(JsonNode cell) {
    JsonNode error = cell.get("errorMessage");
    assertTrue(error == null || error.isNull() || error.asText().isBlank(), cell.toString());
  }

  private String bearerToken() {
    return bearerTokenFor(1L, "test-admin", "Test Admin", "ADMIN", "ADMIN");
  }

  private String salesBearerToken() {
    return bearerTokenFor(2L, "test-sales", "Test Sales", "SALES", "SALES");
  }

  private String managerBearerToken() {
    return bearerTokenFor(4L, "test-manager", "Test Manager", "SALES_MANAGER", "SALES_MANAGER");
  }

  private String bearerTokenFor(long userId, String userNo, String displayName, String roleCode, String roleName) {
    return "Bearer "
        + jwtService.issue(
            new CurrentUser(userId, userNo, displayName, roleCode, roleName, "OEM", null));
  }
}
