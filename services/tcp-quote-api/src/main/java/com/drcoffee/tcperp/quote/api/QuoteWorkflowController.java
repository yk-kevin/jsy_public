package com.drcoffee.tcperp.quote.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/quote/v1")
class QuoteWorkflowController {
  private final JdbcTemplate jdbcTemplate;
  private final QuotePdfService pdfService;

  QuoteWorkflowController(JdbcTemplate jdbcTemplate, QuotePdfService pdfService) {
    this.jdbcTemplate = jdbcTemplate;
    this.pdfService = pdfService;
  }

  @GetMapping("/cases/{caseId}/estimate-detail")
  EstimateDetailDto estimateDetail(@PathVariable("caseId") long caseId, CurrentUser user) {
    CaseBriefDto brief = caseBrief(caseId);
    QuoteVersionDto current = currentVersion(caseId);
    return new EstimateDetailDto(
        brief,
        versions(caseId),
        current,
        tiers(current.quoteVersionId()),
        canViewCosts(user) ? costs(current.quoteVersionId()) : List.of(),
        quoteDocuments(caseId),
        feedback(caseId));
  }

  @GetMapping("/cost-templates")
  List<CostTemplateDto> listCostTemplates() {
    return jdbcTemplate.query(
        """
        select cost_template_id, template_name, product_type, is_default, status
        from quote_cost_templates
        where status = 'ACTIVE'
        order by is_default desc, cost_template_id
        """,
        (rs, rowNum) ->
            new CostTemplateDto(
                rs.getLong("cost_template_id"),
                rs.getString("template_name"),
                rs.getString("product_type"),
                rs.getBoolean("is_default"),
                rs.getString("status")));
  }

  @GetMapping("/cost-grid-templates")
  List<GridTemplateDto> listCostGridTemplates(CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    return jdbcTemplate.query(
        """
        select template_version_id, template_name, product_type, version_no, status, visibility,
               owner_user_id, parent_template_version_id, created_at, updated_at
        from quote_cost_grid_template_versions
        where (status = 'PUBLISHED' and visibility = 'PUBLIC')
           or owner_user_id = ?
           or ? in ('ADMIN', 'SALES_MANAGER')
        order by case when status = 'PUBLISHED' then 0 else 1 end, template_version_id desc
        """,
        this::gridTemplate,
        user == null ? null : user.userId(),
        user == null ? null : user.roleCode());
  }

  @GetMapping("/cost-grid-templates/{templateVersionId}")
  GridTemplateDetailDto costGridTemplateDetail(
      @PathVariable("templateVersionId") long templateVersionId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    GridTemplateDto template = gridTemplateById(templateVersionId);
    requireGridTemplateReadable(template, user);
    return gridTemplateDetail(template);
  }

  @PatchMapping("/cost-grid-templates/{templateVersionId}")
  GridTemplateDetailDto updateCostGridTemplate(
      @PathVariable("templateVersionId") long templateVersionId,
      @RequestBody(required = false) UpdateGridTemplateInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    GridTemplateDto template = gridTemplateById(templateVersionId);
    requireGridTemplateReadable(template, user);
    long targetTemplateVersionId = templateVersionId;
    if ("DRAFT".equals(template.status())) {
      requireGridTemplateEditable(template, user);
    } else {
      targetTemplateVersionId = copyGridTemplateToDraft(templateVersionId, input, user);
    }
    updateGridTemplateDraft(targetTemplateVersionId, input);
    return gridTemplateDetail(gridTemplateById(targetTemplateVersionId));
  }

  @GetMapping("/cases/{caseId}/quote-versions")
  List<QuoteVersionDto> quoteVersions(@PathVariable("caseId") long caseId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    currentVersion(caseId);
    return versions(caseId);
  }

  @PostMapping("/cases/{caseId}/quote-versions")
  QuoteVersionDto createQuoteVersion(
      @PathVariable("caseId") long caseId, @RequestBody(required = false) CreateQuoteVersionInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    QuoteVersionDto source =
        input != null && input.sourceVersionId() != null
            ? versionById(input.sourceVersionId())
            : currentVersion(caseId);
    if (quoteVersionCaseId(source.quoteVersionId()) != caseId) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Source quote version belongs to another case");
    }
    int nextNo = versions(caseId).size() + 1;
    String versionNo =
        input != null && input.versionNo() != null && !input.versionNo().isBlank()
            ? input.versionNo()
            : "V" + nextNo + ".0";
    jdbcTemplate.update("update quote_versions set status = '履歴' where case_id = ?", caseId);
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into quote_versions
                    (case_id, version_no, status, changed_by, change_summary)
                  values (?, ?, '現行', ?, ?)
                  """,
                  new String[] {"quote_version_id"});
          statement.setLong(1, caseId);
          statement.setString(2, versionNo);
          statement.setString(3, user == null ? "system" : user.displayName());
          statement.setString(4, defaultString(input == null ? null : input.changeSummary(), "新しい見積ラウンド"));
          return statement;
        },
        keyHolder);
    long newVersionId = keyHolder.getKey().longValue();
    copyVersionRows(source.quoteVersionId(), newVersionId);
    copyLatestQuoteDraft(source.quoteVersionId(), caseId, newVersionId, user);
    markCaseGridWorkbooksReadonly(caseId);
    copyLatestGridWorkbook(source.quoteVersionId(), caseId, newVersionId, user);
    return versionById(newVersionId);
  }

  @PostMapping("/cases/{caseId}/quote-versions/{quoteVersionId}/lock")
  QuoteVersionDto lockQuoteVersion(
      @PathVariable("caseId") long caseId, @PathVariable("quoteVersionId") long quoteVersionId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    if (quoteVersionCaseId(quoteVersionId) != caseId) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quote version belongs to another case");
    }
    jdbcTemplate.update(
        """
        update quote_cost_grid_workbooks
        set readonly_flag = true, status = 'LOCKED', updated_at = current_timestamp
        where case_id = ? and quote_version_id = ?
        """,
        caseId,
        quoteVersionId);
    return versionById(quoteVersionId);
  }

  @PutMapping("/cases/{caseId}/quantity-tiers")
  List<QuantityTierDto> setQuantityTiers(
      @PathVariable("caseId") long caseId, @RequestBody SetQuantityTiersInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    List<Integer> quantities = normalizeQuantities(input == null ? null : input.quantities());
    if (quantities.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity candidates are required");
    }
    QuoteVersionDto current = currentVersion(caseId);
    jdbcTemplate.update(
        "delete from quote_quantity_tiers where case_id = ? and quote_version_id = ?",
        caseId,
        current.quoteVersionId());
    for (Integer quantity : quantities) {
      jdbcTemplate.update(
          """
          insert into quote_quantity_tiers
            (quote_version_id, case_id, quantity, unit_price, amount, previous_diff_rate)
          values (?, ?, ?, 0, 0, null)
          """,
          current.quoteVersionId(),
          caseId,
          quantity);
    }
    return tiers(current.quoteVersionId());
  }

  @GetMapping("/cases/{caseId}/quote-versions/{versionId}/grid-workbook")
  GridWorkbookDto gridWorkbookByVersion(
      @PathVariable("caseId") long caseId, @PathVariable("versionId") long versionId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    Long workbookId = gridWorkbookIdByVersion(caseId, versionId);
    if (workbookId == null) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Grid workbook not found");
    }
    return gridWorkbook(workbookId);
  }

  @PostMapping("/cases/{caseId}/quote-versions/{versionId}/grid-workbook")
  GridWorkbookDto createGridWorkbook(
      @PathVariable("caseId") long caseId,
      @PathVariable("versionId") long versionId,
      @RequestBody CreateGridWorkbookInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    if (gridWorkbookIdByVersion(caseId, versionId) != null) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Grid workbook already exists for this quote version");
    }
    long templateVersionId = input == null || input.templateVersionId() == null ? 1L : input.templateVersionId();
    long workbookId = createGridWorkbookFromTemplate(caseId, versionId, templateVersionId, false, user);
    recalculateGridWorkbook(workbookId);
    return gridWorkbook(workbookId);
  }

  @GetMapping("/grid-workbooks/{workbookId}")
  GridWorkbookDto gridWorkbookEndpoint(@PathVariable("workbookId") long workbookId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    return gridWorkbook(workbookId);
  }

  @PatchMapping("/grid-workbooks/{workbookId}/cells")
  GridWorkbookDto updateGridWorkbookCells(
      @PathVariable("workbookId") long workbookId, @RequestBody UpdateGridCellsInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    if (gridWorkbook(workbookId).readonly()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "History quote round is read only");
    }
    if (input != null && input.cells() != null) {
      for (GridCellUpdateInput cell : input.cells()) {
        updateGridCell(workbookId, cell);
      }
    }
    recalculateGridWorkbook(workbookId);
    return gridWorkbook(workbookId);
  }

  @PostMapping("/grid-workbooks/{workbookId}/rows")
  GridWorkbookDto addGridWorkbookRow(
      @PathVariable("workbookId") long workbookId, @RequestBody GridWorkbookRowMutationInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    if (gridWorkbook(workbookId).readonly()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "History quote round is read only");
    }
    addStyleDetailWorkbookRow(workbookId, input);
    recalculateGridWorkbook(workbookId);
    return gridWorkbook(workbookId);
  }

  @DeleteMapping("/grid-workbooks/{workbookId}/rows")
  GridWorkbookDto deleteGridWorkbookRow(
      @PathVariable("workbookId") long workbookId, @RequestBody GridWorkbookRowMutationInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    if (gridWorkbook(workbookId).readonly()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "History quote round is read only");
    }
    deleteStyleDetailWorkbookRow(workbookId, input);
    recalculateGridWorkbook(workbookId);
    return gridWorkbook(workbookId);
  }

  @PostMapping("/grid-workbooks/{workbookId}/save-as-template")
  GridTemplateDto saveGridWorkbookAsTemplate(
      @PathVariable("workbookId") long workbookId, @RequestBody SaveGridTemplateInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    long templateId = copyGridWorkbookToTemplate(workbookId, input, user);
    return gridTemplateById(templateId);
  }

  @PostMapping("/cost-grid-templates/{templateVersionId}/publish")
  GridTemplateDto publishGridTemplate(@PathVariable("templateVersionId") long templateVersionId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    GridTemplateDto template = gridTemplateById(templateVersionId);
    if (!"DRAFT".equals(template.status())) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only draft templates can be published");
    }
    jdbcTemplate.update(
        """
        update quote_cost_grid_template_versions
        set status = 'PUBLISHED', visibility = 'PUBLIC', published_by = ?, published_at = current_timestamp,
            updated_at = current_timestamp
        where template_version_id = ?
        """,
        user == null ? null : user.userId(),
        templateVersionId);
    return gridTemplateById(templateVersionId);
  }

  @PostMapping("/grid-workbooks/{workbookId}/quote-document")
  QuoteDocumentDto generateQuoteDocumentFromGridWorkbook(
      @PathVariable("workbookId") long workbookId, @RequestBody GenerateGridQuoteDocumentInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    recalculateGridWorkbook(workbookId);
    GridWorkbookHeader header = gridWorkbookHeader(workbookId);
    CaseBriefDto brief = caseBrief(header.caseId());
    String sheetName = defaultString(input == null ? null : input.sheetName(), firstQuantitySheetName(workbookId));
    int quantity = readGridNumber(workbookId, sheetName, "L10").intValue();
    BigDecimal unitPrice = readGridNumber(workbookId, sheetName, "L1");
    BigDecimal totalAmount = readGridNumber(workbookId, sheetName, "Y1");
    String token = "grid-quote-" + workbookId + "-" + System.currentTimeMillis();
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into quote_documents
                    (case_id, quote_version_id, cost_calc_id, customer_name, product_name, spec_summary,
                     quantity, unit_price, total_amount, status, confirmation_token, remark)
                  values (?, ?, 0, ?, ?, ?, ?, ?, ?, 'PENDING_CUSTOMER_CONFIRMATION', ?, ?)
                  """,
                  new String[] {"quote_document_id"});
          statement.setLong(1, brief.caseId());
          statement.setLong(2, header.quoteVersionId());
          statement.setString(3, brief.customerName());
          statement.setString(4, brief.productName());
          statement.setString(5, "Grid workbook " + sheetName);
          statement.setInt(6, quantity);
          statement.setBigDecimal(7, unitPrice);
          statement.setBigDecimal(8, totalAmount);
          statement.setString(9, token);
          statement.setString(10, "概算見積書");
          return statement;
        },
        keyHolder);
    jdbcTemplate.update(
        "insert into quote_confirmations (confirmation_token, quote_document_id, case_id, decision) values (?, ?, ?, 'PENDING')",
        token,
        keyHolder.getKey().longValue(),
        brief.caseId());
    updateCaseStatus(brief.caseId(), "ESTIMATE_PENDING_CUSTOMER_CONFIRMATION", "Grid概算見積書生成");
    return quoteDocuments(brief.caseId()).getFirst();
  }

  @GetMapping("/cases/{caseId}/cost-workbook")
  CaseCostWorkbookDto caseCostWorkbook(@PathVariable("caseId") long caseId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    Long workbookId = costWorkbookIdByCase(caseId);
    if (workbookId == null) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Cost workbook not found");
    }
    return costWorkbook(workbookId, user);
  }

  @PostMapping("/cases/{caseId}/cost-workbook/parse")
  CaseCostWorkbookDto parseCostWorkbook(
      @PathVariable("caseId") long caseId, @RequestBody ParseCostWorkbookInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    long workbookId = ensureCostWorkbook(caseId, input == null ? null : input.templateId(), user);
    jdbcTemplate.update(
        "update quote_cost_workbooks set status = 'parsed', updated_by = ?, updated_at = current_timestamp where cost_workbook_id = ?",
        user == null ? null : user.userId(),
        workbookId);
    return costWorkbook(workbookId, user);
  }

  @PostMapping(value = "/cases/{caseId}/cost-workbook/excel", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  CaseCostWorkbookDto uploadCostExcel(
      @PathVariable("caseId") long caseId,
      @RequestParam("file") MultipartFile file,
      @RequestParam(value = "templateId", required = false) Long templateId,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    long workbookId = ensureCostWorkbook(caseId, templateId, user);
    BusinessFileDto fileRecord =
        insertBusinessFile(
            "cost_workbook",
            String.valueOf(workbookId),
            caseId,
            "cost_excel",
            file.getOriginalFilename() == null ? "cost-workbook.xlsx" : file.getOriginalFilename(),
            file.getSize(),
            file.getContentType() == null ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : file.getContentType(),
            "uploaded",
            user,
            "原価計算 Excel アップロード");
    jdbcTemplate.update(
        """
        update quote_cost_workbooks
        set source_file_id = ?, status = 'parsed', updated_by = ?, updated_at = current_timestamp
        where cost_workbook_id = ?
        """,
        fileRecord.id(),
        user == null ? null : user.userId(),
        workbookId);
    return costWorkbook(workbookId, user);
  }

  @PutMapping("/cost-workbooks/{workbookId}")
  CaseCostWorkbookDto saveCostWorkbook(
      @PathVariable("workbookId") long workbookId, @RequestBody CaseCostWorkbookDto workbook, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    jdbcTemplate.update(
        "update quote_cost_workbooks set status = ?, updated_by = ?, updated_at = current_timestamp where cost_workbook_id = ?",
        defaultString(workbook.status(), "saved"),
        user == null ? null : user.userId(),
        workbookId);
    if (workbook.sheets() != null) {
      for (CostSheetDto sheet : workbook.sheets()) {
        updateSheetFromDto(sheet);
        if (sheet.rows() != null) {
          for (CostRowDto row : sheet.rows()) {
            updateRowFromDto(row);
          }
        }
      }
    }
    return costWorkbook(workbookId, user);
  }

  @PostMapping("/cost-workbooks/{workbookId}/recalculate")
  CaseCostWorkbookDto recalculateCostWorkbook(
      @PathVariable("workbookId") long workbookId,
      @RequestBody(required = false) RecalculateCostWorkbookInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    List<Long> sheetIds =
        jdbcTemplate.query(
            "select cost_sheet_id from quote_cost_sheets where cost_workbook_id = ? order by sort_order, cost_sheet_id",
            (rs, rowNum) -> rs.getLong("cost_sheet_id"),
            workbookId);
    if (sheetIds.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Cost workbook not found");
    }
    for (Long sheetId : sheetIds) {
      recalculateSheet(sheetId);
    }
    jdbcTemplate.update(
        "update quote_cost_workbooks set status = 'calculated', updated_by = ?, updated_at = current_timestamp where cost_workbook_id = ?",
        user == null ? null : user.userId(),
        workbookId);
    return costWorkbook(workbookId, user);
  }

  @PostMapping("/cost-workbooks/{workbookId}/templates")
  CostTemplateDto saveAsCostTemplate(@PathVariable("workbookId") long workbookId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    CaseCostWorkbookDto workbook = costWorkbook(workbookId, user);
    String templateName = "ケース " + workbook.caseId() + " 原価計算テンプレート " + System.currentTimeMillis();
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into quote_cost_templates (template_name, product_type, is_default, status)
                  values (?, ?, false, 'ACTIVE')
                  """,
                  new String[] {"cost_template_id"});
          statement.setString(1, templateName);
          statement.setString(2, null);
          return statement;
        },
        keyHolder);
    return jdbcTemplate.queryForObject(
        """
        select cost_template_id, template_name, product_type, is_default, status
        from quote_cost_templates
        where cost_template_id = ?
        """,
        (rs, rowNum) ->
            new CostTemplateDto(
                rs.getLong("cost_template_id"),
                rs.getString("template_name"),
                rs.getString("product_type"),
                rs.getBoolean("is_default"),
                rs.getString("status")),
        keyHolder.getKey().longValue());
  }

  @PostMapping("/cost-workbooks/{workbookId}/export")
  BusinessFileDto exportCostWorkbook(
      @PathVariable("workbookId") long workbookId,
      @RequestBody(required = false) ExportCostWorkbookInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    CaseCostWorkbookDto workbook = costWorkbook(workbookId, user);
    String suffix = input != null && input.sheetId() != null ? "_sheet_" + input.sheetId() : "";
    return insertBusinessFile(
        "cost_workbook",
        String.valueOf(workbookId),
        workbook.caseId(),
        "cost_excel",
        "原価計算書_" + workbook.caseId() + suffix + ".xlsx",
        0,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "generated",
        user,
        "原価計算 Excel 出力");
  }

  @PostMapping("/cost-sheets/{sheetId}/copy")
  CaseCostWorkbookDto copyCostSheet(
      @PathVariable("sheetId") long sheetId, @RequestBody CopyCostSheetInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    Long workbookId = workbookIdBySheet(sheetId);
    jdbcTemplate.update("delete from quote_cost_sheet_rows where cost_sheet_id = ?", sheetId);
    List<CostRowDto> sourceRows = rows(input.sourceSheetId(), true);
    int sort = 1;
    for (CostRowDto row : sourceRows) {
      insertRow(sheetId, row, sort++);
    }
    jdbcTemplate.update(
        "update quote_cost_sheets set status = '編集中', updated_at = current_timestamp where cost_sheet_id = ?",
        sheetId);
    recalculateSheet(sheetId);
    return costWorkbook(workbookId, user);
  }

  @PatchMapping("/cost-sheets/{sheetId}/rows/{rowId}")
  CaseCostWorkbookDto updateCostSheetCell(
      @PathVariable("sheetId") long sheetId,
      @PathVariable("rowId") long rowId,
      @RequestBody UpdateCostCellInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    if ("supplierPriceId".equals(input.field())) {
      applySupplierPrice(sheetId, rowId, asLong(input.value()));
      recalculateSheet(sheetId);
      return costWorkbook(workbookIdBySheet(sheetId), user);
    }
    String column = costRowColumn(input.field());
    Object value = input.value();
    jdbcTemplate.update(
        "update quote_cost_sheet_rows set " + column + " = ?, updated_at = current_timestamp where cost_row_id = ? and cost_sheet_id = ?",
        value,
        rowId,
        sheetId);
    if ("orderQuantity".equals(input.field()) || "unitCost".equals(input.field())) {
      jdbcTemplate.update(
          """
          update quote_cost_sheet_rows
          set amount = order_quantity * unit_cost, updated_at = current_timestamp
          where cost_row_id = ? and cost_sheet_id = ?
          """,
          rowId,
          sheetId);
      recalculateSheet(sheetId);
    }
    return costWorkbook(workbookIdBySheet(sheetId), user);
  }

  @PostMapping("/cost-workbooks/{workbookId}/quote-document")
  QuoteDocumentDto generateEstimateQuoteFromWorkbook(
      @PathVariable("workbookId") long workbookId, @RequestBody GenerateQuoteDocumentInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    CaseCostWorkbookDto workbook = costWorkbook(workbookId, user);
    Long sheetId = input == null || input.sheetId() == null ? recommendedSheetId(workbookId) : input.sheetId();
    CostSheetDto sheet = sheet(sheetId, false);
    CaseBriefDto brief = caseBrief(input == null || input.caseId() == null ? workbook.caseId() : input.caseId());
    String token = "quote-" + workbookId + "-" + sheet.quantity() + "-" + System.currentTimeMillis();
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into quote_documents
                    (case_id, quote_version_id, cost_calc_id, customer_name, product_name, spec_summary, quantity,
                     unit_price, total_amount, status, confirmation_token, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_CUSTOMER_CONFIRMATION', ?, ?)
                  """,
                  new String[] {"quote_document_id"});
          statement.setLong(1, brief.caseId());
          statement.setLong(2, currentVersion(brief.caseId()).quoteVersionId());
          statement.setLong(3, 0);
          statement.setString(4, brief.customerName());
          statement.setString(5, brief.productName());
          statement.setString(6, "数量別原価計算から生成");
          statement.setInt(7, sheet.quantity());
          statement.setBigDecimal(8, sheet.summary().unitPrice());
          statement.setBigDecimal(9, sheet.summary().salesTotal());
          statement.setString(10, token);
          statement.setString(11, "概算見積書");
          return statement;
        },
        keyHolder);
    jdbcTemplate.update(
        "insert into quote_confirmations (confirmation_token, quote_document_id, case_id, decision) values (?, ?, ?, 'PENDING')",
        token,
        keyHolder.getKey().longValue(),
        brief.caseId());
    updateCaseStatus(brief.caseId(), "ESTIMATE_PENDING_CUSTOMER_CONFIRMATION", "概算見積書生成");
    return quoteDocuments(brief.caseId()).getFirst();
  }

  @PostMapping("/quote-feedback")
  @ResponseStatus(HttpStatus.CREATED)
  EstimateDetailDto registerQuoteFeedback(@RequestBody QuoteFeedbackInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    jdbcTemplate.update(
        """
        insert into quote_customer_feedback
          (case_id, quote_document_id, decision, comment, registered_by)
        values (?, ?, ?, ?, ?)
        """,
        input.caseId(),
        input.quoteDocumentId(),
        input.decision(),
        input.comment(),
        user == null ? null : user.userId());
    if ("sample".equals(input.decision())) {
      updateCaseStatus(input.caseId(), "WAITING_ARTWORK", "概算確認・サンプル作成へ");
    } else if ("change".equals(input.decision())) {
      duplicateLatestVersion(input.caseId(), user == null ? "営業" : user.displayName());
      updateCaseStatus(input.caseId(), "SPEC_CHANGE_RECALCULATION", "数量/条件変更");
    } else if ("lost".equals(input.decision())) {
      updateCaseStatus(input.caseId(), "LOST_OR_CANCELLED", "拒否/保留");
    }
    return estimateDetail(input.caseId(), user);
  }

  @PostMapping("/quote-documents/{quoteDocumentId}/pdf")
  BusinessFileDto generateQuotePdf(
      @PathVariable("quoteDocumentId") long quoteDocumentId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    QuoteDocumentPdfData data = quoteDocumentPdfData(quoteDocumentId);
    BigDecimal tax = data.totalAmount().multiply(BigDecimal.valueOf(0.1));
    BigDecimal total = data.totalAmount().add(tax);
    List<String> lines = new ArrayList<>();
    lines.add("見積番号: " + quoteDocumentId);
    lines.add("見積日: " + LocalDate.now());
    lines.add("顧客名: " + data.customerName());
    lines.add("商品名: " + data.productName());
    lines.add("数量档: " + defaultString(data.quantity() == null ? null : data.quantity().toString(), "-"));
    lines.add("単価: " + money(data.unitPrice()));
    lines.add("金額: " + money(data.totalAmount()));
    lines.add("小計: " + money(data.totalAmount()));
    lines.add("消費税: " + money(tax));
    lines.add("合計: " + money(total));
    lines.add("納期: " + defaultString(data.deliveryDate(), "-"));
    lines.add("支払条件: " + defaultString(data.paymentTerms(), "-"));
    lines.add("有効期限: " + LocalDate.now().plusDays(30));
    lines.add("備考: " + defaultString(data.remark(), "概算見積です"));
    byte[] pdf = pdfService.generate("御見積書（概算）", lines);
    String fileName = "見積書_概算_%s.pdf".formatted(quoteDocumentId);
    return insertBusinessFile(
        "estimate_quote",
        String.valueOf(quoteDocumentId),
        data.caseId(),
        "quote_pdf",
        fileName,
        pdf.length,
        user,
        "概算見積書 PDF 生成");
  }

  @GetMapping("/cases/{caseId}/quote-draft")
  QuoteDocumentDraftDto quoteDocumentDraft(@PathVariable("caseId") long caseId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    QuoteVersionDto current = currentVersion(caseId);
    List<QuoteDocumentDraftDto> drafts = quoteDraftsByCase(caseId, current.quoteVersionId());
    if (!drafts.isEmpty()) {
      return drafts.getFirst();
    }
    return transientQuoteDraft(caseId, current.quoteVersionId());
  }

  @GetMapping("/cases/{caseId}/quote-versions/{quoteVersionId}/quote-draft")
  QuoteDocumentDraftDto quoteDocumentDraftByVersion(
      @PathVariable("caseId") long caseId,
      @PathVariable("quoteVersionId") long quoteVersionId,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    if (quoteVersionCaseId(quoteVersionId) != caseId) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quote version belongs to another case");
    }
    List<QuoteDocumentDraftDto> drafts = quoteDraftsByCase(caseId, quoteVersionId);
    if (!drafts.isEmpty()) {
      return drafts.getFirst();
    }
    return transientQuoteDraft(caseId, quoteVersionId);
  }

  @PutMapping("/cases/{caseId}/quote-draft")
  QuoteDocumentDraftDto saveQuoteDocumentDraft(
      @PathVariable("caseId") long caseId, @RequestBody QuoteDocumentDraftDto draft, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    long draftId = saveQuoteDraftInternal(caseId, draft, user);
    return quoteDraftById(draftId);
  }

  @PostMapping("/cases/{caseId}/quote-draft/generate")
  QuoteDocumentDraftDto generateQuoteDocumentFromDraft(
      @PathVariable("caseId") long caseId, @RequestBody QuoteDocumentDraftDto draft, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    long draftId = saveQuoteDraftInternal(caseId, draft, user);
    QuoteDocumentDraftDto saved = quoteDraftById(draftId);
    CaseBriefDto brief = caseBrief(caseId);
    List<QuoteLineDto> enabledLines = saved.lines().stream().filter(line -> Boolean.TRUE.equals(line.enabled())).toList();
    BigDecimal totalAmount =
        enabledLines.stream()
            .map(line -> line.amount() == null ? BigDecimal.ZERO : line.amount())
            .reduce(BigDecimal.ZERO, BigDecimal::add);
    QuoteLineDto firstLine = enabledLines.isEmpty() ? null : enabledLines.getFirst();
    String token = "quote-draft-" + draftId + "-" + System.currentTimeMillis();
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into quote_documents
                    (case_id, quote_version_id, cost_calc_id, customer_name, product_name, spec_summary,
                     quantity, unit_price, total_amount, status, confirmation_token, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_CUSTOMER_CONFIRMATION', ?, ?)
                  """,
                  new String[] {"quote_document_id"});
          statement.setLong(1, caseId);
          statement.setObject(2, saved.quoteVersionId());
          statement.setLong(3, 0);
          statement.setString(4, brief.customerName());
          statement.setString(5, defaultString(saved.displayProductName(), brief.productName()));
          statement.setString(6, defaultString(saved.bodySpecText(), saved.displayProductName()));
          statement.setObject(7, firstLine == null ? null : firstLine.quantity());
          statement.setBigDecimal(8, firstLine == null ? null : firstLine.unitPrice());
          statement.setBigDecimal(9, totalAmount);
          statement.setString(10, token);
          statement.setString(11, saved.remarks());
          return statement;
        },
        keyHolder);
    long quoteDocumentId = keyHolder.getKey().longValue();
    jdbcTemplate.update(
        "insert into quote_confirmations (confirmation_token, quote_document_id, case_id, decision) values (?, ?, ?, 'PENDING')",
        token,
        quoteDocumentId,
        caseId);
    jdbcTemplate.update(
        """
        update quote_document_drafts
        set quote_document_id = ?, quote_no = ?, status = 'GENERATED',
            quote_date = coalesce(quote_date, current_date), updated_by = ?, updated_at = current_timestamp
        where quote_draft_id = ?
        """,
        quoteDocumentId,
        String.valueOf(quoteDocumentId),
        user == null ? null : user.userId(),
        draftId);
    updateCaseStatus(caseId, "ESTIMATE_PENDING_CUSTOMER_CONFIRMATION", "Estimate quote generated");
    return quoteDraftById(draftId);
  }

  @PostMapping("/quote-drafts/{quoteDraftId}/excel")
  BusinessFileDto exportQuoteDraftExcel(@PathVariable("quoteDraftId") long quoteDraftId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    QuoteDocumentDraftDto draft = quoteDraftById(quoteDraftId);
    byte[] bytes = quoteDraftText(draft).getBytes(StandardCharsets.UTF_8);
    return insertBusinessFile(
        "quote_draft",
        String.valueOf(quoteDraftId),
        draft.caseId(),
        "quote_excel",
        "quote-draft-" + quoteDraftId + ".xlsx",
        bytes.length,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "generated",
        user,
        "Estimate quote Excel generated");
  }

  @PostMapping("/quote-drafts/{quoteDraftId}/pdf")
  BusinessFileDto exportQuoteDraftPdf(@PathVariable("quoteDraftId") long quoteDraftId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    QuoteDocumentDraftDto draft = quoteDraftById(quoteDraftId);
    byte[] pdf = pdfService.generate("Estimate quote", quoteDraftTextLines(draft));
    return insertBusinessFile(
        "quote_draft",
        String.valueOf(quoteDraftId),
        draft.caseId(),
        "quote_pdf",
        "quote-draft-" + quoteDraftId + ".pdf",
        pdf.length,
        user,
        "Estimate quote PDF generated");
  }

  @PostMapping("/quote-drafts/{quoteDraftId}/send")
  QuoteSendHistoryDto sendQuoteToCustomer(
      @PathVariable("quoteDraftId") long quoteDraftId, @RequestBody SendQuoteInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    QuoteDocumentDraftDto draft = quoteDraftById(quoteDraftId);
    String recipientEmail = defaultString(input == null ? null : input.recipientEmail(), draft.recipient().email());
    if (recipientEmail == null || recipientEmail.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Recipient email is required");
    }
    jdbcTemplate.update(
        """
        insert into quote_document_send_history
          (quote_draft_id, quote_document_id, recipient_name, recipient_email, attachment_type, send_method, sent_by, remark)
        values (?, ?, ?, ?, ?, 'EMAIL', ?, ?)
        """,
        quoteDraftId,
        draft.quoteDocumentId(),
        defaultString(input == null ? null : input.recipientName(), draft.recipient().name()),
        recipientEmail,
        defaultString(input == null ? null : input.attachmentType(), "PDF"),
        user == null ? null : user.displayName(),
        "Send record registered");
    return sendHistory(quoteDraftId).getFirst();
  }

  @GetMapping("/quote-drafts/{quoteDraftId}/send-history")
  List<QuoteSendHistoryDto> listQuoteSendHistory(@PathVariable("quoteDraftId") long quoteDraftId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    quoteDraftById(quoteDraftId);
    return sendHistory(quoteDraftId);
  }

  @GetMapping("/cases/{caseId}/final-estimate")
  FinalEstimateDto finalEstimate(@PathVariable("caseId") long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select f.final_estimate_id, f.case_id, c.case_no, c.customer_name, c.product_name,
               f.production_route, f.shipping_scheduled_date, f.status, f.final_quantity,
               f.unit_price, f.subtotal_amount, f.tax_amount, f.total_amount, f.remark
        from quote_final_estimates f
        join core_cases c on c.case_id = f.case_id
        where f.case_id = ?
        order by f.final_estimate_id desc
        limit 1
        """,
        this::finalEstimate,
        caseId);
  }

  @PostMapping("/final-estimates/{finalEstimateId}/send")
  FinalEstimateDto sendFinalEstimate(@PathVariable("finalEstimateId") long finalEstimateId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    jdbcTemplate.update(
        "update quote_final_estimates set status = '顧客確認待ち', updated_at = current_timestamp where final_estimate_id = ?",
        finalEstimateId);
    Long caseId =
        jdbcTemplate.queryForObject(
            "select case_id from quote_final_estimates where final_estimate_id = ?",
            Long.class,
            finalEstimateId);
    updateCaseStatus(caseId, "FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK", "最終見積送信");
    return finalEstimate(caseId);
  }

  @PostMapping("/final-quotes/{caseId}/pdf")
  BusinessFileDto generateFinalQuotePdf(@PathVariable("caseId") long caseId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    FinalQuotePdfData data = finalQuotePdfData(caseId);
    List<String> lines = new ArrayList<>();
    lines.add("案件番号: " + data.caseNo());
    lines.add("見積日: " + LocalDate.now());
    lines.add("顧客名: " + data.customerName());
    lines.add("商品名: " + data.productName());
    lines.add("最終数量: " + data.finalQuantity());
    lines.add("単価: " + money(data.unitPrice()));
    lines.add("金額: " + money(data.subtotalAmount()));
    lines.add("消費税: " + money(data.taxAmount()));
    lines.add("合計: " + money(data.totalAmount()));
    lines.add("出荷日: " + defaultString(data.shippingScheduledDate(), "-"));
    lines.add("納品先: " + defaultString(data.deliveryDestination(), data.customerName()));
    lines.add("支払条件: " + defaultString(data.paymentTerms(), "-"));
    lines.add("備考: " + defaultString(data.remark(), "最終見積です"));
    byte[] pdf = pdfService.generate("最終御見積書", lines);
    String fileName = "最終見積_%s.pdf".formatted(data.caseNo());
    return insertBusinessFile(
        "final_quote",
        String.valueOf(caseId),
        caseId,
        "final_quote_pdf",
        fileName,
        pdf.length,
        user,
        "最終見積 PDF 生成");
  }

  @PostMapping("/final-feedback")
  @ResponseStatus(HttpStatus.CREATED)
  FinalEstimateDto registerFinalFeedback(@RequestBody FinalFeedbackInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    jdbcTemplate.update(
        """
        insert into quote_final_feedback
          (final_estimate_id, case_id, decision, comment, registered_by)
        values (?, ?, ?, ?, ?)
        """,
        input.finalEstimateId(),
        input.caseId(),
        input.decision(),
        input.comment(),
        user == null ? null : user.userId());
    if ("confirmed".equals(input.decision())) {
      updateCaseStatus(input.caseId(), "CUSTOMER_ORDER_NOT_RECEIVED", "最終見積確認");
    } else if ("hold".equals(input.decision())) {
      updateCaseStatus(input.caseId(), "LOST_OR_CANCELLED", "最終見積拒否/保留");
    }
    return finalEstimate(input.caseId());
  }

  private CaseBriefDto caseBrief(long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select case_id, case_no, customer_name, product_name, product_category, status,
               expected_quantity, expected_delivery_date
        from core_cases
        where case_id = ?
        """,
        (rs, rowNum) ->
            new CaseBriefDto(
                rs.getLong("case_id"),
                rs.getString("case_no"),
                rs.getString("customer_name"),
                rs.getString("product_name"),
                rs.getString("product_category"),
                rs.getString("status"),
                rs.getObject("expected_quantity", Integer.class),
                rs.getDate("expected_delivery_date") == null
                    ? null
                    : rs.getDate("expected_delivery_date").toLocalDate().toString()),
        caseId);
  }

  private List<QuoteVersionDto> versions(long caseId) {
    return jdbcTemplate.query(
        """
        select quote_version_id, version_no, status, changed_by, change_summary, created_at
        from quote_versions
        where case_id = ?
        order by quote_version_id desc
        """,
        this::version,
        caseId);
  }

  private QuoteVersionDto currentVersion(long caseId) {
    List<QuoteVersionDto> records = versions(caseId);
    if (records.isEmpty()) {
      KeyHolder keyHolder = new GeneratedKeyHolder();
      jdbcTemplate.update(
          connection -> {
            var statement =
                connection.prepareStatement(
                    """
                    insert into quote_versions
                      (case_id, version_no, status, changed_by, change_summary)
                    values (?, 'V1.0', '現行', 'system', '初回自動作成')
                    """,
                    new String[] {"quote_version_id"});
            statement.setLong(1, caseId);
            return statement;
          },
          keyHolder);
      return versions(caseId).getFirst();
    }
    return records.stream().filter(v -> "現行".equals(v.status())).findFirst().orElse(records.getFirst());
  }

  private QuoteVersionDto versionById(long quoteVersionId) {
    return jdbcTemplate.queryForObject(
        """
        select quote_version_id, version_no, status, changed_by, change_summary, created_at
        from quote_versions
        where quote_version_id = ?
        """,
        this::version,
        quoteVersionId);
  }

  private long quoteVersionCaseId(long quoteVersionId) {
    Long caseId =
        jdbcTemplate.queryForObject(
            "select case_id from quote_versions where quote_version_id = ?", Long.class, quoteVersionId);
    if (caseId == null) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Quote version not found");
    }
    return caseId;
  }

  private List<Integer> normalizeQuantities(List<Integer> quantities) {
    if (quantities == null) {
      return List.of();
    }
    LinkedHashSet<Integer> normalized = new LinkedHashSet<>();
    for (Integer quantity : quantities) {
      if (quantity != null && quantity > 0) {
        normalized.add(quantity);
      }
    }
    return normalized.stream().sorted().toList();
  }

  private List<Integer> costWorkbookQuantities(long caseId) {
    QuoteVersionDto current = currentVersion(caseId);
    return quantitiesForVersionWithCaseFallback(caseId, current.quoteVersionId());
  }

  private List<Integer> gridWorkbookQuantities(long caseId, long quoteVersionId) {
    return quantitiesForVersionWithCaseFallback(caseId, quoteVersionId);
  }

  private List<Integer> quantitiesForVersionWithCaseFallback(long caseId, long quoteVersionId) {
    List<Integer> quantities =
        jdbcTemplate.query(
            """
            select distinct quantity
            from quote_quantity_tiers
            where case_id = ? and quote_version_id = ?
            order by quantity
            """,
            (rs, rowNum) -> rs.getInt("quantity"),
            caseId,
            quoteVersionId);
    if (!quantities.isEmpty()) {
      return quantities;
    }
    Integer expectedQuantity = caseExpectedQuantity(caseId);
    return expectedQuantity == null || expectedQuantity <= 0 ? List.of() : List.of(expectedQuantity);
  }

  private Integer caseExpectedQuantity(long caseId) {
    List<Integer> quantities =
        jdbcTemplate.query(
            "select expected_quantity from core_cases where case_id = ?",
            (rs, rowNum) -> rs.getObject("expected_quantity", Integer.class),
            caseId);
    return quantities.isEmpty() ? null : quantities.getFirst();
  }

  private void copyVersionRows(long sourceVersionId, long targetVersionId) {
    jdbcTemplate.update(
        """
        insert into quote_quantity_tiers
          (quote_version_id, case_id, quantity, unit_price, amount, previous_diff_rate)
        select ?, case_id, quantity, unit_price, amount, previous_diff_rate
        from quote_quantity_tiers
        where quote_version_id = ?
        """,
        targetVersionId,
        sourceVersionId);
    jdbcTemplate.update(
        """
        insert into quote_cost_items
          (quote_version_id, case_id, item_category, vendor_name, amount, note, sort_order)
        select ?, case_id, item_category, vendor_name, amount, note, sort_order
        from quote_cost_items
        where quote_version_id = ?
        """,
        targetVersionId,
        sourceVersionId);
  }

  private void copyLatestQuoteDraft(long sourceVersionId, long caseId, long targetVersionId, CurrentUser user) {
    List<Long> ids =
        jdbcTemplate.query(
            """
            select quote_draft_id
            from quote_document_drafts
            where case_id = ? and (quote_version_id = ? or quote_version_id is null)
            order by case when quote_version_id is null then 1 else 0 end, quote_draft_id desc
            limit 1
            """,
            (rs, rowNum) -> rs.getLong("quote_draft_id"),
            caseId,
            sourceVersionId);
    if (ids.isEmpty()) {
      return;
    }
    long sourceDraftId = ids.getFirst();
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into quote_document_drafts
                    (case_id, quote_version_id, quote_document_id, quote_no, status, quote_date,
                     valid_until_text, delivery_date_text, delivery_place_text, payment_terms_text,
                     tax_note_text, display_product_name, body_spec_text, backing_spec_text,
                     assembly_method_text, remarks, recipient_name, recipient_email, recipient_department,
                     created_by, updated_by)
                  select ?, ?, null, null, 'DRAFT', null,
                         valid_until_text, delivery_date_text, delivery_place_text, payment_terms_text,
                         tax_note_text, display_product_name, body_spec_text, backing_spec_text,
                         assembly_method_text, remarks, recipient_name, recipient_email, recipient_department,
                         ?, ?
                  from quote_document_drafts
                  where quote_draft_id = ?
                  """,
                  new String[] {"quote_draft_id"});
          statement.setLong(1, caseId);
          statement.setLong(2, targetVersionId);
          statement.setObject(3, user == null ? null : user.userId());
          statement.setObject(4, user == null ? null : user.userId());
          statement.setLong(5, sourceDraftId);
          return statement;
        },
        keyHolder);
    long targetDraftId = keyHolder.getKey().longValue();
    jdbcTemplate.update(
        """
        insert into quote_document_draft_lines
          (quote_draft_id, source_sheet_id, enabled, spec, quantity, unit_price, amount, sort_order)
        select ?, source_sheet_id, enabled, spec, quantity, unit_price, amount, sort_order
        from quote_document_draft_lines
        where quote_draft_id = ?
        """,
        targetDraftId,
        sourceDraftId);
  }

  private List<QuantityTierDto> tiers(long quoteVersionId) {
    return jdbcTemplate.query(
        """
        select quantity_tier_id, quantity, unit_price, amount, previous_diff_rate
        from quote_quantity_tiers
        where quote_version_id = ?
        order by quantity
        """,
        (rs, rowNum) ->
            new QuantityTierDto(
                rs.getLong("quantity_tier_id"),
                rs.getInt("quantity"),
                rs.getBigDecimal("unit_price"),
                rs.getBigDecimal("amount"),
                rs.getString("previous_diff_rate")),
        quoteVersionId);
  }

  private List<CostItemDto> costs(long quoteVersionId) {
    return jdbcTemplate.query(
        """
        select cost_item_id, item_category, vendor_name, amount, note
        from quote_cost_items
        where quote_version_id = ?
        order by sort_order, cost_item_id
        """,
        (rs, rowNum) ->
            new CostItemDto(
                rs.getLong("cost_item_id"),
                rs.getString("item_category"),
                rs.getString("vendor_name"),
                rs.getBigDecimal("amount"),
                rs.getString("note")),
        quoteVersionId);
  }

  private List<QuoteDocumentDto> quoteDocuments(long caseId) {
    return jdbcTemplate.query(
        """
        select quote_document_id, case_id, quote_version_id, customer_name, product_name, quantity, unit_price,
               total_amount, status, confirmation_token, remark, created_at
        from quote_documents
        where case_id = ?
        order by quote_document_id desc
        """,
        (rs, rowNum) ->
            new QuoteDocumentDto(
                rs.getLong("quote_document_id"),
                rs.getLong("case_id"),
                rs.getObject("quote_version_id", Long.class),
                rs.getString("customer_name"),
                rs.getString("product_name"),
                rs.getObject("quantity", Integer.class),
                rs.getBigDecimal("unit_price"),
                rs.getBigDecimal("total_amount"),
                rs.getString("status"),
                rs.getString("confirmation_token"),
                rs.getString("remark")),
        caseId);
  }

  private List<QuoteDocumentDraftDto> quoteDraftsByCase(long caseId, long quoteVersionId) {
    return jdbcTemplate.query(
        """
        select quote_draft_id, case_id, quote_version_id, quote_document_id, quote_no, status, quote_date,
               valid_until_text, delivery_date_text, delivery_place_text, payment_terms_text,
               tax_note_text, display_product_name, body_spec_text, backing_spec_text,
               assembly_method_text, remarks, recipient_name, recipient_email, recipient_department
        from quote_document_drafts
        where case_id = ? and quote_version_id = ?
        order by quote_draft_id desc
        """,
        this::quoteDraft,
        caseId,
        quoteVersionId);
  }

  private QuoteDocumentDraftDto quoteDraftById(long quoteDraftId) {
    List<QuoteDocumentDraftDto> drafts =
        jdbcTemplate.query(
            """
            select quote_draft_id, case_id, quote_version_id, quote_document_id, quote_no, status, quote_date,
                   valid_until_text, delivery_date_text, delivery_place_text, payment_terms_text,
                   tax_note_text, display_product_name, body_spec_text, backing_spec_text,
                   assembly_method_text, remarks, recipient_name, recipient_email, recipient_department
            from quote_document_drafts
            where quote_draft_id = ?
            """,
            this::quoteDraft,
            quoteDraftId);
    if (drafts.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Quote draft not found");
    }
    return drafts.getFirst();
  }

  private QuoteDocumentDraftDto quoteDraft(ResultSet rs, int rowNum) throws SQLException {
    long draftId = rs.getLong("quote_draft_id");
    Long quoteDocumentId = rs.getObject("quote_document_id", Long.class);
    return new QuoteDocumentDraftDto(
        draftId,
        rs.getLong("case_id"),
        rs.getObject("quote_version_id", Long.class),
        quoteDocumentId,
        rs.getString("quote_no"),
        rs.getString("status"),
        rs.getDate("quote_date") == null ? null : rs.getDate("quote_date").toLocalDate().toString(),
        rs.getString("valid_until_text"),
        rs.getString("delivery_date_text"),
        rs.getString("delivery_place_text"),
        rs.getString("payment_terms_text"),
        rs.getString("tax_note_text"),
        rs.getString("display_product_name"),
        rs.getString("body_spec_text"),
        rs.getString("backing_spec_text"),
        rs.getString("assembly_method_text"),
        rs.getString("remarks"),
        quoteDraftLines(draftId),
        new QuoteRecipientDto(rs.getString("recipient_name"), rs.getString("recipient_email"), rs.getString("recipient_department")),
        sendHistory(draftId));
  }

  private QuoteDocumentDraftDto transientQuoteDraft(long caseId, long quoteVersionId) {
    CaseBriefDto brief = caseBrief(caseId);
    List<QuoteDocumentDto> documents = quoteDocuments(caseId);
    QuoteDocumentDto latest = documents.isEmpty() ? null : documents.getFirst();
    return new QuoteDocumentDraftDto(
        null,
        caseId,
        quoteVersionId,
        latest == null ? null : latest.quoteDocumentId(),
        latest == null ? null : String.valueOf(latest.quoteDocumentId()),
        latest == null ? "DRAFT" : latest.status(),
        null,
        null,
        null,
        null,
        null,
        null,
        brief.productName(),
        null,
        null,
        null,
        latest == null ? null : latest.remark(),
        quoteLinesFromCostWorkbook(caseId),
        new QuoteRecipientDto(null, null, null),
        List.of());
  }

  private List<QuoteLineDto> quoteLinesFromCostWorkbook(long caseId) {
    return jdbcTemplate.query(
        """
        select s.cost_sheet_id, s.quantity, s.unit_price, s.sales_total, s.pattern_breakdown_text
        from quote_cost_workbooks w
        join quote_cost_sheets s on s.cost_workbook_id = w.cost_workbook_id
        where w.case_id = ?
        order by s.sort_order, s.quantity
        """,
        (rs, rowNum) ->
            new QuoteLineDto(
                null,
                rs.getLong("cost_sheet_id"),
                true,
                firstSegment(rs.getString("pattern_breakdown_text")),
                rs.getInt("quantity"),
                rs.getBigDecimal("unit_price"),
                rs.getBigDecimal("sales_total")),
        caseId);
  }

  private List<QuoteLineDto> quoteDraftLines(long quoteDraftId) {
    return jdbcTemplate.query(
        """
        select quote_line_id, source_sheet_id, enabled, spec, quantity, unit_price, amount
        from quote_document_draft_lines
        where quote_draft_id = ?
        order by sort_order, quote_line_id
        """,
        (rs, rowNum) ->
            new QuoteLineDto(
                rs.getLong("quote_line_id"),
                rs.getObject("source_sheet_id", Long.class),
                rs.getBoolean("enabled"),
                rs.getString("spec"),
                rs.getInt("quantity"),
                rs.getBigDecimal("unit_price"),
                rs.getBigDecimal("amount")),
        quoteDraftId);
  }

  private List<QuoteSendHistoryDto> sendHistory(long quoteDraftId) {
    return jdbcTemplate.query(
        """
        select send_history_id, sent_at, recipient_name, recipient_email, attachment_type, sent_by, send_method
        from quote_document_send_history
        where quote_draft_id = ?
        order by sent_at desc, send_history_id desc
        """,
        (rs, rowNum) ->
            new QuoteSendHistoryDto(
                rs.getLong("send_history_id"),
                rs.getTimestamp("sent_at").toLocalDateTime().toString(),
                rs.getString("recipient_name"),
                rs.getString("recipient_email"),
                rs.getString("attachment_type"),
                rs.getString("sent_by"),
                rs.getString("send_method")),
        quoteDraftId);
  }

  private long saveQuoteDraftInternal(long caseId, QuoteDocumentDraftDto draft, CurrentUser user) {
    caseBrief(caseId);
    long quoteVersionId =
        draft != null && draft.quoteVersionId() != null ? draft.quoteVersionId() : currentVersion(caseId).quoteVersionId();
    if (quoteVersionCaseId(quoteVersionId) != caseId) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quote draft version belongs to another case");
    }
    QuoteRecipientDto recipient = draft == null || draft.recipient() == null ? new QuoteRecipientDto(null, null, null) : draft.recipient();
    List<Long> existing =
        jdbcTemplate.query(
            "select quote_draft_id from quote_document_drafts where case_id = ? and quote_version_id = ?",
            (rs, rowNum) -> rs.getLong("quote_draft_id"),
            caseId,
            quoteVersionId);
    Long draftId = existing.isEmpty() ? null : existing.getFirst();
    if (draftId == null) {
      KeyHolder keyHolder = new GeneratedKeyHolder();
      jdbcTemplate.update(
          connection -> {
            var statement =
                connection.prepareStatement(
                    """
                    insert into quote_document_drafts
                      (case_id, quote_version_id, quote_document_id, quote_no, status, quote_date,
                       valid_until_text, delivery_date_text, delivery_place_text, payment_terms_text,
                       tax_note_text, display_product_name, body_spec_text, backing_spec_text,
                       assembly_method_text, remarks, recipient_name, recipient_email, recipient_department,
                       created_by, updated_by)
                    values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    new String[] {"quote_draft_id"});
            fillQuoteDraftStatement(statement, caseId, quoteVersionId, draft, recipient, user, false, null);
            return statement;
          },
          keyHolder);
      draftId = keyHolder.getKey().longValue();
    } else {
      long resolvedDraftId = draftId;
      jdbcTemplate.update(
          connection -> {
            var statement =
                connection.prepareStatement(
                    """
                    update quote_document_drafts
                    set quote_document_id = ?, quote_no = ?, status = ?, quote_date = ?,
                        valid_until_text = ?, delivery_date_text = ?, delivery_place_text = ?,
                        payment_terms_text = ?, tax_note_text = ?, display_product_name = ?,
                        body_spec_text = ?, backing_spec_text = ?, assembly_method_text = ?,
                        remarks = ?, recipient_name = ?, recipient_email = ?, recipient_department = ?,
                        updated_by = ?, updated_at = current_timestamp
                    where quote_draft_id = ?
                    """);
            fillQuoteDraftStatement(statement, caseId, quoteVersionId, draft, recipient, user, true, resolvedDraftId);
            return statement;
          });
    }
    jdbcTemplate.update("delete from quote_document_draft_lines where quote_draft_id = ?", draftId);
    List<QuoteLineDto> lines = draft == null || draft.lines() == null ? List.of() : draft.lines();
    int sort = 1;
    for (QuoteLineDto line : lines) {
      BigDecimal unitPrice = line.unitPrice() == null ? BigDecimal.ZERO : line.unitPrice();
      BigDecimal amount = BigDecimal.valueOf(line.quantity() == null ? 0 : line.quantity()).multiply(unitPrice);
      jdbcTemplate.update(
          """
          insert into quote_document_draft_lines
            (quote_draft_id, source_sheet_id, enabled, spec, quantity, unit_price, amount, sort_order)
          values (?, ?, ?, ?, ?, ?, ?, ?)
          """,
          draftId,
          line.sourceSheetId(),
          Boolean.TRUE.equals(line.enabled()),
          line.spec(),
          line.quantity() == null ? 0 : line.quantity(),
          unitPrice,
          amount,
          sort++);
    }
    return draftId;
  }

  private void fillQuoteDraftStatement(
      java.sql.PreparedStatement statement,
      long caseId,
      long quoteVersionId,
      QuoteDocumentDraftDto draft,
      QuoteRecipientDto recipient,
      CurrentUser user,
      boolean update,
      Long draftId)
      throws SQLException {
    if (update) {
      statement.setObject(1, draft == null ? null : draft.quoteDocumentId());
      statement.setString(2, draft == null ? null : draft.quoteNo());
      statement.setString(3, defaultString(draft == null ? null : draft.status(), "DRAFT"));
      statement.setObject(4, parseDate(draft == null ? null : draft.quoteDate()));
      statement.setString(5, draft == null ? null : draft.validUntilText());
      statement.setString(6, draft == null ? null : draft.deliveryDateText());
      statement.setString(7, draft == null ? null : draft.deliveryPlaceText());
      statement.setString(8, draft == null ? null : draft.paymentTermsText());
      statement.setString(9, draft == null ? null : draft.taxNoteText());
      statement.setString(10, draft == null ? null : draft.displayProductName());
      statement.setString(11, draft == null ? null : draft.bodySpecText());
      statement.setString(12, draft == null ? null : draft.backingSpecText());
      statement.setString(13, draft == null ? null : draft.assemblyMethodText());
      statement.setString(14, draft == null ? null : draft.remarks());
      statement.setString(15, recipient.name());
      statement.setString(16, recipient.email());
      statement.setString(17, recipient.department());
      statement.setObject(18, user == null ? null : user.userId());
      statement.setLong(19, draftId);
      return;
    }
    statement.setLong(1, caseId);
    statement.setLong(2, quoteVersionId);
    statement.setObject(3, draft == null ? null : draft.quoteDocumentId());
    statement.setString(4, draft == null ? null : draft.quoteNo());
    statement.setString(5, defaultString(draft == null ? null : draft.status(), "DRAFT"));
    statement.setObject(6, parseDate(draft == null ? null : draft.quoteDate()));
    statement.setString(7, draft == null ? null : draft.validUntilText());
    statement.setString(8, draft == null ? null : draft.deliveryDateText());
    statement.setString(9, draft == null ? null : draft.deliveryPlaceText());
    statement.setString(10, draft == null ? null : draft.paymentTermsText());
    statement.setString(11, draft == null ? null : draft.taxNoteText());
    statement.setString(12, draft == null ? null : draft.displayProductName());
    statement.setString(13, draft == null ? null : draft.bodySpecText());
    statement.setString(14, draft == null ? null : draft.backingSpecText());
    statement.setString(15, draft == null ? null : draft.assemblyMethodText());
    statement.setString(16, draft == null ? null : draft.remarks());
    statement.setString(17, recipient.name());
    statement.setString(18, recipient.email());
    statement.setString(19, recipient.department());
    statement.setObject(20, user == null ? null : user.userId());
    statement.setObject(21, user == null ? null : user.userId());
  }

  private LocalDate parseDate(String value) {
    if (value == null || value.isBlank()) {
      return null;
    }
    return LocalDate.parse(value);
  }

  private String firstSegment(String value) {
    if (value == null || value.isBlank()) {
      return null;
    }
    return value.split("\\|")[0].replace(" / 均等割り", "");
  }

  private List<String> quoteDraftTextLines(QuoteDocumentDraftDto draft) {
    List<String> lines = new ArrayList<>();
    CaseBriefDto brief = caseBrief(draft.caseId());
    lines.add("Case: " + brief.caseNo());
    lines.add("Customer: " + brief.customerName());
    lines.add("Product: " + defaultString(draft.displayProductName(), brief.productName()));
    lines.add("Quote date: " + defaultString(draft.quoteDate(), "-"));
    lines.add("Valid until: " + defaultString(draft.validUntilText(), "-"));
    for (QuoteLineDto line : draft.lines()) {
      if (Boolean.TRUE.equals(line.enabled())) {
        lines.add(line.spec() + " / " + line.quantity() + " / " + money(line.unitPrice()) + " / " + money(line.amount()));
      }
    }
    lines.add("Delivery date: " + defaultString(draft.deliveryDateText(), "-"));
    lines.add("Delivery place: " + defaultString(draft.deliveryPlaceText(), "-"));
    lines.add("Payment terms: " + defaultString(draft.paymentTermsText(), "-"));
    lines.add("Remarks: " + defaultString(draft.remarks(), "-"));
    return lines;
  }

  private String quoteDraftText(QuoteDocumentDraftDto draft) {
    return String.join("\n", quoteDraftTextLines(draft));
  }

  private List<FeedbackDto> feedback(long caseId) {
    return jdbcTemplate.query(
        """
        select feedback_id, decision, comment, registered_at
        from quote_customer_feedback
        where case_id = ?
        order by feedback_id desc
        """,
        (rs, rowNum) ->
            new FeedbackDto(
                rs.getLong("feedback_id"),
                rs.getString("decision"),
                rs.getString("comment"),
                rs.getTimestamp("registered_at").toLocalDateTime().toString()),
        caseId);
  }

  private Long costWorkbookIdByCase(long caseId) {
    List<Long> workbookIds =
        jdbcTemplate.query(
            "select cost_workbook_id from quote_cost_workbooks where case_id = ?",
            (rs, rowNum) -> rs.getLong("cost_workbook_id"),
            caseId);
    return workbookIds.isEmpty() ? null : workbookIds.getFirst();
  }

  private long ensureCostWorkbook(long caseId, Long templateId, CurrentUser user) {
    Long existingWorkbookId = costWorkbookIdByCase(caseId);
    if (existingWorkbookId != null) {
      return existingWorkbookId;
    }
    List<Integer> quantities = costWorkbookQuantities(caseId);
    if (quantities.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity candidates are required before applying a cost template");
    }
    long resolvedTemplateId = templateId == null ? defaultCostTemplateId() : templateId;
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into quote_cost_workbooks
                    (case_id, cost_template_id, status, created_by, updated_by)
                  values (?, ?, 'parsed', ?, ?)
                  """,
                  new String[] {"cost_workbook_id"});
          statement.setLong(1, caseId);
          statement.setLong(2, resolvedTemplateId);
          statement.setObject(3, user == null ? null : user.userId());
          statement.setObject(4, user == null ? null : user.userId());
          return statement;
        },
        keyHolder);
    long workbookId = keyHolder.getKey().longValue();
    insertDefaultSheets(workbookId, caseId, quantities);
    return workbookId;
  }

  private long defaultCostTemplateId() {
    List<Long> ids =
        jdbcTemplate.query(
            "select cost_template_id from quote_cost_templates where is_default = true order by cost_template_id limit 1",
            (rs, rowNum) -> rs.getLong("cost_template_id"));
    if (!ids.isEmpty()) {
      return ids.getFirst();
    }
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into quote_cost_templates (template_name, product_type, is_default, status)
                  values ('デフォルト：アクリルスタンド原価計算書', 'アクリルスタンド', true, 'ACTIVE')
                  """,
                  new String[] {"cost_template_id"});
          return statement;
        },
        keyHolder);
    return keyHolder.getKey().longValue();
  }

  private void insertDefaultSheets(long workbookId, long caseId, List<Integer> quantities) {
    Integer expectedQuantity = caseExpectedQuantity(caseId);
    int sort = 1;
    for (Integer quantity : quantities) {
      BigDecimal unitPrice = BigDecimal.valueOf(366);
      BigDecimal salesTotal = unitPrice.multiply(BigDecimal.valueOf(quantity));
      BigDecimal costTotal = salesTotal.multiply(BigDecimal.valueOf(quantity == 16200 ? 0.768 : quantity == 5400 ? 0.7825 : 0.7793));
      BigDecimal costUnit = costTotal.divide(BigDecimal.valueOf(quantity), 2, RoundingMode.HALF_UP);
      BigDecimal marginRate =
          salesTotal.subtract(costTotal)
              .multiply(BigDecimal.valueOf(100))
              .divide(salesTotal, 2, RoundingMode.HALF_UP);
      KeyHolder keyHolder = new GeneratedKeyHolder();
      int sheetSort = sort;
      jdbcTemplate.update(
          connection -> {
            var statement =
                connection.prepareStatement(
                    """
                    insert into quote_cost_sheets
                      (cost_workbook_id, sheet_name, quantity, status, recommended, unit_price,
                       sales_total, cost_total, cost_unit, margin_rate, packaging_text,
                       pattern_breakdown_text, calculation_check_status, calculation_check_message, sort_order)
                    values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'success', ?, ?)
                    """,
                    new String[] {"cost_sheet_id"});
            statement.setLong(1, workbookId);
            statement.setString(2, "%,d".formatted(quantity));
            statement.setInt(3, quantity);
            statement.setString(4, "編集中");
            statement.setBoolean(5, expectedQuantity != null && expectedQuantity.equals(quantity));
            statement.setBigDecimal(6, unitPrice);
            statement.setBigDecimal(7, salesTotal);
            statement.setBigDecimal(8, costTotal);
            statement.setBigDecimal(9, costUnit);
            statement.setBigDecimal(10, marginRate);
            statement.setString(11, "個装：OPP袋入れ|内装：10個入|外装：5箱入（計50個）|外箱サイズ：360×260×220mm");
            statement.setString(12, "18柄 / 均等割り|各柄 " + (quantity / 18) + "個");
            statement.setString(13, "売上・原価・利益率の計算に矛盾はありません。");
            statement.setInt(14, sheetSort);
            return statement;
          },
          keyHolder);
      insertDefaultRows(keyHolder.getKey().longValue(), quantity);
      sort++;
    }
  }

  private void insertDefaultRows(long sheetId, int quantity) {
    BigDecimal ratio = BigDecimal.valueOf(quantity).divide(BigDecimal.valueOf(10800), 4, RoundingMode.HALF_UP);
    List<CostRowDto> defaults =
        List.of(
            new CostRowDto(0, null, "本体", null, "透明アクリル3mm厚", "200×120", "UVインクジェット4C＋白", null, "レーザーカット", null, "印西", null, BigDecimal.valueOf(11520).multiply(ratio), BigDecimal.valueOf(218.40), BigDecimal.ZERO, "—"),
            new CostRowDto(0, null, "台紙", null, "カード210g/㎡", "60×60", "スミ1C", null, "断裁", null, "資料", null, BigDecimal.valueOf(12000).multiply(ratio), BigDecimal.TEN, BigDecimal.ZERO, "—"),
            new CostRowDto(0, null, "取説", null, "コピー用紙", "65×65", "スミ1C", null, "断裁", null, "資料", null, BigDecimal.valueOf(11000).multiply(ratio), BigDecimal.valueOf(3), BigDecimal.ZERO, "—"),
            new CostRowDto(0, null, "OPP", null, "OPP #40 クリアヘッダー袋", "250×125", "—", null, "—", null, "城北商会", null, BigDecimal.valueOf(11000).multiply(ratio), BigDecimal.valueOf(6.2), BigDecimal.ZERO, "—"),
            new CostRowDto(0, null, "セット代", null, "—", "—", "—", null, "—", null, "印西", null, BigDecimal.valueOf(quantity), BigDecimal.valueOf(18), BigDecimal.ZERO, "—"),
            new CostRowDto(0, null, "検品代", null, "全数検品", "—", "—", null, "—", null, "印西", null, BigDecimal.valueOf(quantity), BigDecimal.valueOf(3.7), BigDecimal.ZERO, "—"),
            new CostRowDto(0, null, "国内運賃", null, "—", "—", "—", null, "—", null, "—", null, BigDecimal.valueOf(Math.max(1, Math.round(72 * ratio.doubleValue()))), BigDecimal.valueOf(1000), BigDecimal.ZERO, "—"));
    int sort = 1;
    for (CostRowDto row : defaults) {
      insertRow(sheetId, row, sort++);
    }
  }

  private CaseCostWorkbookDto costWorkbook(long workbookId, CurrentUser user) {
    boolean includeSensitive = canViewCosts(user);
    return jdbcTemplate.queryForObject(
        """
        select cost_workbook_id, case_id, cost_template_id, status
        from quote_cost_workbooks
        where cost_workbook_id = ?
        """,
        (rs, rowNum) ->
            new CaseCostWorkbookDto(
                rs.getLong("cost_workbook_id"),
                rs.getLong("case_id"),
                rs.getLong("cost_template_id"),
                rs.getString("status"),
                sheets(rs.getLong("cost_workbook_id"), includeSensitive)),
        workbookId);
  }

  private List<CostSheetDto> sheets(long workbookId, boolean includeSensitive) {
    return jdbcTemplate.query(
        """
        select cost_sheet_id, sheet_name, quantity, status, recommended, unit_price,
               sales_total, cost_total, cost_unit, margin_rate, packaging_text,
               pattern_breakdown_text, calculation_check_status, calculation_check_message
        from quote_cost_sheets
        where cost_workbook_id = ?
        order by sort_order, quantity
        """,
        (rs, rowNum) ->
            new CostSheetDto(
                rs.getLong("cost_sheet_id"),
                rs.getString("sheet_name"),
                rs.getInt("quantity"),
                rs.getString("status"),
                rs.getBoolean("recommended"),
                new CostSheetSummaryDto(
                    rs.getBigDecimal("unit_price"),
                    rs.getBigDecimal("sales_total"),
                    includeSensitive ? rs.getBigDecimal("cost_total") : null,
                    includeSensitive ? rs.getBigDecimal("cost_unit") : null,
                    includeSensitive ? rs.getBigDecimal("margin_rate") : null),
                includeSensitive ? rows(rs.getLong("cost_sheet_id"), true) : List.of(),
                splitText(rs.getString("packaging_text")),
                splitText(rs.getString("pattern_breakdown_text")),
                new CalculationCheckDto(
                    rs.getString("calculation_check_status"),
                    rs.getString("calculation_check_message"))),
        workbookId);
  }

  private CostSheetDto sheet(long sheetId, boolean includeSensitive) {
    return jdbcTemplate.queryForObject(
        """
        select cost_sheet_id, cost_workbook_id, sheet_name, quantity, status, recommended, unit_price,
               sales_total, cost_total, cost_unit, margin_rate, packaging_text,
               pattern_breakdown_text, calculation_check_status, calculation_check_message
        from quote_cost_sheets
        where cost_sheet_id = ?
        """,
        (rs, rowNum) ->
            new CostSheetDto(
                rs.getLong("cost_sheet_id"),
                rs.getString("sheet_name"),
                rs.getInt("quantity"),
                rs.getString("status"),
                rs.getBoolean("recommended"),
                new CostSheetSummaryDto(
                    rs.getBigDecimal("unit_price"),
                    rs.getBigDecimal("sales_total"),
                    includeSensitive ? rs.getBigDecimal("cost_total") : null,
                    includeSensitive ? rs.getBigDecimal("cost_unit") : null,
                    includeSensitive ? rs.getBigDecimal("margin_rate") : null),
                includeSensitive ? rows(sheetId, true) : List.of(),
                splitText(rs.getString("packaging_text")),
                splitText(rs.getString("pattern_breakdown_text")),
                new CalculationCheckDto(rs.getString("calculation_check_status"), rs.getString("calculation_check_message"))),
        sheetId);
  }

  private List<CostRowDto> rows(long sheetId, boolean includeSensitive) {
    if (!includeSensitive) {
      return List.of();
    }
    return jdbcTemplate.query(
        """
        select cost_row_id, part_id, part, material_id, material, size_text, print_color,
               process_id, process_name, supplier_id, supplier_name, supplier_price_id,
               order_quantity, unit_cost, amount, note
        from quote_cost_sheet_rows
        where cost_sheet_id = ?
        order by sort_order, cost_row_id
        """,
        (rs, rowNum) ->
            new CostRowDto(
                rs.getLong("cost_row_id"),
                rs.getObject("part_id", Long.class),
                rs.getString("part"),
                rs.getObject("material_id", Long.class),
                rs.getString("material"),
                rs.getString("size_text"),
                rs.getString("print_color"),
                rs.getObject("process_id", Long.class),
                rs.getString("process_name"),
                rs.getObject("supplier_id", Long.class),
                rs.getString("supplier_name"),
                rs.getObject("supplier_price_id", Long.class),
                rs.getBigDecimal("order_quantity"),
                rs.getBigDecimal("unit_cost"),
                rs.getBigDecimal("amount"),
                rs.getString("note")),
        sheetId);
  }

  private void insertRow(long sheetId, CostRowDto row, int sortOrder) {
    jdbcTemplate.update(
        """
        insert into quote_cost_sheet_rows
          (cost_sheet_id, part_id, part, material_id, material, size_text, print_color,
           process_id, process_name, supplier_id, supplier_name, supplier_price_id,
           order_quantity, unit_cost, amount, note, sort_order)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        sheetId,
        row.partId(),
        row.part(),
        row.materialId(),
        row.material(),
        row.size(),
        row.printColor(),
        row.processId(),
        row.process(),
        row.supplierId(),
        row.supplier(),
        row.supplierPriceId(),
        row.orderQuantity(),
        row.unitCost(),
        row.orderQuantity().multiply(row.unitCost()),
        row.note(),
        sortOrder);
  }

  private void updateSheetFromDto(CostSheetDto sheet) {
    if (sheet == null || sheet.id() <= 0 || sheet.summary() == null) {
      return;
    }
    jdbcTemplate.update(
        """
        update quote_cost_sheets
        set status = ?, recommended = ?, unit_price = ?, sales_total = ?, cost_total = ?,
            cost_unit = ?, margin_rate = ?, packaging_text = ?, pattern_breakdown_text = ?,
            calculation_check_status = ?, calculation_check_message = ?, updated_at = current_timestamp
        where cost_sheet_id = ?
        """,
        sheet.status(),
        sheet.recommended(),
        sheet.summary().unitPrice(),
        sheet.summary().salesTotal(),
        sheet.summary().costTotal() == null ? BigDecimal.ZERO : sheet.summary().costTotal(),
        sheet.summary().costUnit() == null ? BigDecimal.ZERO : sheet.summary().costUnit(),
        sheet.summary().marginRate() == null ? BigDecimal.ZERO : sheet.summary().marginRate(),
        joinText(sheet.packaging()),
        joinText(sheet.patternBreakdown()),
        sheet.calculationCheck() == null ? "success" : sheet.calculationCheck().status(),
        sheet.calculationCheck() == null ? null : sheet.calculationCheck().message(),
        sheet.id());
  }

  private void updateRowFromDto(CostRowDto row) {
    if (row == null || row.id() <= 0) {
      return;
    }
    jdbcTemplate.update(
        """
        update quote_cost_sheet_rows
        set part_id = ?, part = ?, material_id = ?, material = ?, size_text = ?,
            print_color = ?, process_id = ?, process_name = ?, supplier_id = ?,
            supplier_name = ?, supplier_price_id = ?, order_quantity = ?, unit_cost = ?,
            amount = ?, note = ?,
            updated_at = current_timestamp
        where cost_row_id = ?
        """,
        row.partId(),
        row.part(),
        row.materialId(),
        row.material(),
        row.size(),
        row.printColor(),
        row.processId(),
        row.process(),
        row.supplierId(),
        row.supplier(),
        row.supplierPriceId(),
        row.orderQuantity(),
        row.unitCost(),
        row.orderQuantity().multiply(row.unitCost()),
        row.note(),
        row.id());
  }

  private void recalculateSheet(long sheetId) {
    BigDecimal costTotal =
        jdbcTemplate.queryForObject(
            "select coalesce(sum(amount), 0) from quote_cost_sheet_rows where cost_sheet_id = ?",
            BigDecimal.class,
            sheetId);
    Map<String, Object> sheet =
        jdbcTemplate.queryForMap(
            "select quantity, unit_price from quote_cost_sheets where cost_sheet_id = ?",
            sheetId);
    BigDecimal quantity = BigDecimal.valueOf(((Number) sheet.get("quantity")).longValue());
    BigDecimal unitPrice = (BigDecimal) sheet.get("unit_price");
    BigDecimal salesTotal = unitPrice.multiply(quantity);
    BigDecimal costUnit = quantity.signum() == 0 ? BigDecimal.ZERO : costTotal.divide(quantity, 2, RoundingMode.HALF_UP);
    BigDecimal marginRate =
        salesTotal.signum() == 0
            ? BigDecimal.ZERO
            : salesTotal.subtract(costTotal).multiply(BigDecimal.valueOf(100)).divide(salesTotal, 2, RoundingMode.HALF_UP);
    jdbcTemplate.update(
        """
        update quote_cost_sheets
        set sales_total = ?, cost_total = ?, cost_unit = ?, margin_rate = ?, updated_at = current_timestamp
        where cost_sheet_id = ?
        """,
        salesTotal,
        costTotal,
        costUnit,
        marginRate,
        sheetId);
  }

  private Long workbookIdBySheet(long sheetId) {
    return jdbcTemplate.queryForObject(
        "select cost_workbook_id from quote_cost_sheets where cost_sheet_id = ?",
        Long.class,
        sheetId);
  }

  private GridTemplateDto gridTemplate(ResultSet rs, int rowNum) throws SQLException {
    return new GridTemplateDto(
        rs.getLong("template_version_id"),
        rs.getString("template_name"),
        rs.getString("product_type"),
        rs.getString("version_no"),
        rs.getString("status"),
        rs.getString("visibility"),
        rs.getObject("owner_user_id", Long.class),
        rs.getObject("parent_template_version_id", Long.class),
        rs.getTimestamp("created_at").toLocalDateTime().toString(),
        rs.getTimestamp("updated_at").toLocalDateTime().toString());
  }

  private GridTemplateDto gridTemplateById(long templateVersionId) {
    return jdbcTemplate.queryForObject(
        """
        select template_version_id, template_name, product_type, version_no, status, visibility,
               owner_user_id, parent_template_version_id, created_at, updated_at
        from quote_cost_grid_template_versions
        where template_version_id = ?
        """,
        this::gridTemplate,
        templateVersionId);
  }

  private void requireGridTemplateReadable(GridTemplateDto template, CurrentUser user) {
    boolean publicPublished =
        "PUBLISHED".equals(template.status()) && "PUBLIC".equals(template.visibility());
    boolean owner =
        template.ownerUserId() != null && user != null && template.ownerUserId().equals(user.userId());
    if (publicPublished || owner || hasRole(user, "ADMIN", "SALES_MANAGER")) {
      return;
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Grid template is private");
  }

  private void requireGridTemplateEditable(GridTemplateDto template, CurrentUser user) {
    boolean owner =
        template.ownerUserId() != null && user != null && template.ownerUserId().equals(user.userId());
    if (owner || hasRole(user, "ADMIN", "SALES_MANAGER")) {
      return;
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Grid template is private");
  }

  private GridTemplateDetailDto gridTemplateDetail(GridTemplateDto template) {
    return new GridTemplateDetailDto(
        template, gridTemplateSheets(template.templateVersionId()), gridTemplateOutputMappings(template.templateVersionId()));
  }

  private List<GridTemplateSheetDto> gridTemplateSheets(long templateVersionId) {
    return jdbcTemplate.query(
        """
        select template_sheet_id, sheet_name, sheet_role
        from quote_cost_grid_template_sheets
        where template_version_id = ?
        order by sort_order, template_sheet_id
        """,
        (rs, rowNum) -> {
          long sheetId = rs.getLong("template_sheet_id");
          return new GridTemplateSheetDto(
              sheetId,
              rs.getString("sheet_name"),
              rs.getString("sheet_role"),
              gridTemplateRows(sheetId),
              gridTemplateColumns(sheetId),
              gridTemplateCells(sheetId));
        },
        templateVersionId);
  }

  private List<GridTemplateRowDto> gridTemplateRows(long templateSheetId) {
    return jdbcTemplate.query(
        """
        select template_row_id, row_key, row_no, label
        from quote_cost_grid_template_rows
        where template_sheet_id = ?
        order by sort_order, row_no
        """,
        (rs, rowNum) ->
            new GridTemplateRowDto(
                rs.getLong("template_row_id"),
                rs.getString("row_key"),
                rs.getInt("row_no"),
                rs.getString("label")),
        templateSheetId);
  }

  private List<GridTemplateColumnDto> gridTemplateColumns(long templateSheetId) {
    return jdbcTemplate.query(
        """
        select template_column_id, column_key, column_ref, label, value_type, source_type, source_field
        from quote_cost_grid_template_columns
        where template_sheet_id = ?
        order by sort_order, column_ref
        """,
        (rs, rowNum) ->
            new GridTemplateColumnDto(
                rs.getLong("template_column_id"),
                rs.getString("column_key"),
                rs.getString("column_ref"),
                rs.getString("label"),
                rs.getString("value_type"),
                rs.getString("source_type"),
                rs.getString("source_field")),
        templateSheetId);
  }

  private List<GridTemplateCellDto> gridTemplateCells(long templateSheetId) {
    return jdbcTemplate.query(
        """
        select template_cell_id, row_key, column_key, cell_ref, cell_role, value_type,
               default_value, formula_text, editable, sensitive_flag
        from quote_cost_grid_template_cells
        where template_sheet_id = ?
        order by sort_order, cell_ref
        """,
        (rs, rowNum) ->
            new GridTemplateCellDto(
                rs.getLong("template_cell_id"),
                rs.getString("row_key"),
                rs.getString("column_key"),
                rs.getString("cell_ref"),
                rs.getString("cell_role"),
                rs.getString("value_type"),
                rs.getString("default_value"),
                rs.getString("formula_text"),
                rs.getBoolean("editable"),
                rs.getBoolean("sensitive_flag")),
        templateSheetId);
  }

  private List<GridTemplateOutputMappingDto> gridTemplateOutputMappings(long templateVersionId) {
    return jdbcTemplate.query(
        """
        select mapping_id, template_version_id, target_scope, target_field, source_sheet_name,
               source_cell_ref, value_type, sensitive_flag, sort_order
        from quote_cost_grid_template_output_mappings
        where template_version_id = ?
        order by sort_order, mapping_id
        """,
        (rs, rowNum) ->
            new GridTemplateOutputMappingDto(
                rs.getLong("mapping_id"),
                rs.getLong("template_version_id"),
                rs.getString("target_scope"),
                rs.getString("target_field"),
                rs.getString("source_sheet_name"),
                rs.getString("source_cell_ref"),
                rs.getString("value_type"),
                rs.getBoolean("sensitive_flag"),
                rs.getInt("sort_order")),
        templateVersionId);
  }

  private long copyGridTemplateToDraft(long sourceTemplateVersionId, UpdateGridTemplateInput input, CurrentUser user) {
    GridTemplateDto source = gridTemplateById(sourceTemplateVersionId);
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into quote_cost_grid_template_versions
                    (template_name, product_type, version_no, status, visibility, parent_template_version_id, owner_user_id)
                  values (?, ?, ?, 'DRAFT', 'PRIVATE', ?, ?)
                  """,
                  new String[] {"template_version_id"});
          statement.setString(1, defaultString(input == null ? null : input.templateName(), source.templateName()));
          String productType =
              input == null || input.productType() == null ? source.productType() : nullableString(input.productType());
          statement.setString(2, productType);
          statement.setString(3, defaultString(input == null ? null : input.versionNo(), "draft"));
          statement.setLong(4, sourceTemplateVersionId);
          statement.setObject(5, user == null ? null : user.userId());
          return statement;
        },
        keyHolder);
    long draftTemplateVersionId = keyHolder.getKey().longValue();
    copyTemplateSheetsToTemplate(sourceTemplateVersionId, draftTemplateVersionId);
    copyTemplateOutputMappings(sourceTemplateVersionId, draftTemplateVersionId);
    return draftTemplateVersionId;
  }

  private void copyTemplateSheetsToTemplate(long sourceTemplateVersionId, long targetTemplateVersionId) {
    List<Map<String, Object>> sheets =
        jdbcTemplate.queryForList(
            """
            select template_sheet_id, sheet_name, sheet_role, sort_order
            from quote_cost_grid_template_sheets
            where template_version_id = ?
            order by sort_order, template_sheet_id
            """,
            sourceTemplateVersionId);
    for (Map<String, Object> sheet : sheets) {
      long sourceSheetId = ((Number) sheet.get("template_sheet_id")).longValue();
      KeyHolder sheetKey = new GeneratedKeyHolder();
      jdbcTemplate.update(
          connection -> {
            var statement =
                connection.prepareStatement(
                    """
                    insert into quote_cost_grid_template_sheets
                      (template_version_id, sheet_name, sheet_role, sort_order)
                    values (?, ?, ?, ?)
                    """,
                    new String[] {"template_sheet_id"});
            statement.setLong(1, targetTemplateVersionId);
            statement.setString(2, String.valueOf(sheet.get("sheet_name")));
            statement.setString(3, String.valueOf(sheet.get("sheet_role")));
            statement.setInt(4, ((Number) sheet.get("sort_order")).intValue());
            return statement;
          },
          sheetKey);
      long targetSheetId = sheetKey.getKey().longValue();
      copyTemplateRowsToTemplate(sourceSheetId, targetSheetId);
      copyTemplateColumnsToTemplate(sourceSheetId, targetSheetId);
      copyTemplateCellsToTemplate(sourceSheetId, targetSheetId);
    }
  }

  private void copyTemplateRowsToTemplate(long sourceSheetId, long targetSheetId) {
    jdbcTemplate.update(
        """
        insert into quote_cost_grid_template_rows
          (template_sheet_id, row_key, row_no, label, sort_order)
        select ?, row_key, row_no, label, sort_order
        from quote_cost_grid_template_rows
        where template_sheet_id = ?
        """,
        targetSheetId,
        sourceSheetId);
  }

  private void copyTemplateColumnsToTemplate(long sourceSheetId, long targetSheetId) {
    jdbcTemplate.update(
        """
        insert into quote_cost_grid_template_columns
          (template_sheet_id, column_key, column_ref, label, value_type, source_type, source_field, sort_order)
        select ?, column_key, column_ref, label, value_type, source_type, source_field, sort_order
        from quote_cost_grid_template_columns
        where template_sheet_id = ?
        """,
        targetSheetId,
        sourceSheetId);
  }

  private void copyTemplateCellsToTemplate(long sourceSheetId, long targetSheetId) {
    jdbcTemplate.update(
        """
        insert into quote_cost_grid_template_cells
          (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value,
           formula_text, editable, sensitive_flag, sort_order)
        select ?, row_key, column_key, cell_ref, cell_role, value_type, default_value,
               formula_text, editable, sensitive_flag, sort_order
        from quote_cost_grid_template_cells
        where template_sheet_id = ?
        """,
        targetSheetId,
        sourceSheetId);
  }

  private void copyTemplateOutputMappings(long sourceTemplateVersionId, long targetTemplateVersionId) {
    jdbcTemplate.update(
        """
        insert into quote_cost_grid_template_output_mappings
          (template_version_id, target_scope, target_field, source_sheet_name, source_cell_ref,
           value_type, sensitive_flag, sort_order)
        select ?, target_scope, target_field, source_sheet_name, source_cell_ref,
               value_type, sensitive_flag, sort_order
        from quote_cost_grid_template_output_mappings
        where template_version_id = ?
        """,
        targetTemplateVersionId,
        sourceTemplateVersionId);
  }

  private void updateGridTemplateDraft(long templateVersionId, UpdateGridTemplateInput input) {
    if (input == null) {
      jdbcTemplate.update(
          "update quote_cost_grid_template_versions set updated_at = current_timestamp where template_version_id = ?",
          templateVersionId);
      return;
    }
    GridTemplateDto current = gridTemplateById(templateVersionId);
    jdbcTemplate.update(
        """
        update quote_cost_grid_template_versions
        set template_name = ?, product_type = ?, version_no = ?, visibility = ?, updated_at = current_timestamp
        where template_version_id = ?
        """,
        defaultString(input.templateName(), current.templateName()),
        input.productType() == null ? current.productType() : nullableString(input.productType()),
        defaultString(input.versionNo(), current.versionNo()),
        defaultString(input.visibility(), current.visibility()),
        templateVersionId);
    if (input.sheets() != null) {
      for (GridTemplateSheetUpdateInput sheet : input.sheets()) {
        updateGridTemplateSheet(templateVersionId, sheet);
      }
    }
    if (input.mappings() != null) {
      for (GridTemplateOutputMappingUpdateInput mapping : input.mappings()) {
        updateGridTemplateOutputMapping(templateVersionId, mapping);
      }
    }
  }

  private void updateGridTemplateSheet(long templateVersionId, GridTemplateSheetUpdateInput sheet) {
    if (sheet == null || sheet.id() == null) {
      return;
    }
    Long templateSheetId = resolveTemplateSheetId(templateVersionId, sheet);
    if (templateSheetId == null) {
      templateSheetId = createGridTemplateSheet(templateVersionId, sheet);
    }
    jdbcTemplate.update(
        """
        update quote_cost_grid_template_sheets
        set sheet_name = case when ? is null or ? = '' then sheet_name else ? end,
            sheet_role = case when ? is null or ? = '' then sheet_role else ? end
        where template_sheet_id = ? and template_version_id = ?
        """,
        sheet.sheetName(),
        sheet.sheetName(),
        sheet.sheetName(),
        sheet.sheetRole(),
        sheet.sheetRole(),
        sheet.sheetRole(),
        templateSheetId,
        templateVersionId);
    boolean hasStructureUpdate = sheet.rows() != null || sheet.columns() != null || sheet.cells() != null;
    if (hasStructureUpdate && (sheet.rows() == null || sheet.columns() == null || sheet.cells() == null)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Template sheet updates require rows, columns, and cells");
    }
    if (hasStructureUpdate) {
      replaceGridTemplateSheetStructure(templateSheetId, sheet);
    }
  }

  private long createGridTemplateSheet(long templateVersionId, GridTemplateSheetUpdateInput sheet) {
    if (sheet.sheetName() == null || sheet.sheetName().isBlank() || sheet.sheetRole() == null || sheet.sheetRole().isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Template sheet name and role are required");
    }
    Integer nextSortOrder =
        jdbcTemplate.queryForObject(
            """
            select coalesce(max(sort_order), 0) + 10
            from quote_cost_grid_template_sheets
            where template_version_id = ?
            """,
            Integer.class,
            templateVersionId);
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into quote_cost_grid_template_sheets
                    (template_version_id, sheet_name, sheet_role, sort_order)
                  values (?, ?, ?, ?)
                  """,
                  new String[] {"template_sheet_id"});
          statement.setLong(1, templateVersionId);
          statement.setString(2, sheet.sheetName());
          statement.setString(3, sheet.sheetRole());
          statement.setInt(4, nextSortOrder == null ? 10 : nextSortOrder);
          return statement;
        },
        keyHolder);
    return keyHolder.getKey().longValue();
  }

  private Long resolveTemplateSheetId(long templateVersionId, GridTemplateSheetUpdateInput sheet) {
    List<Long> direct =
        jdbcTemplate.query(
            """
            select template_sheet_id
            from quote_cost_grid_template_sheets
            where template_sheet_id = ? and template_version_id = ?
            """,
            (rs, rowNum) -> rs.getLong("template_sheet_id"),
            sheet.id(),
            templateVersionId);
    if (!direct.isEmpty()) {
      return direct.getFirst();
    }
    String sheetRole = sheet.sheetRole();
    if (sheetRole != null && !sheetRole.isBlank()) {
      List<Long> byRole =
          jdbcTemplate.query(
              """
              select template_sheet_id
              from quote_cost_grid_template_sheets
              where template_version_id = ? and sheet_role = ?
              order by sort_order, template_sheet_id
              limit 1
              """,
              (rs, rowNum) -> rs.getLong("template_sheet_id"),
              templateVersionId,
              sheetRole);
      if (!byRole.isEmpty()) {
        return byRole.getFirst();
      }
    }
    if (sheet.sheetName() != null && !sheet.sheetName().isBlank()) {
      List<Long> byName =
          jdbcTemplate.query(
              """
              select template_sheet_id
              from quote_cost_grid_template_sheets
              where template_version_id = ? and sheet_name = ?
              order by sort_order, template_sheet_id
              limit 1
              """,
              (rs, rowNum) -> rs.getLong("template_sheet_id"),
              templateVersionId,
              sheet.sheetName());
      if (!byName.isEmpty()) {
        return byName.getFirst();
      }
    }
    return null;
  }

  private void replaceGridTemplateSheetStructure(long templateSheetId, GridTemplateSheetUpdateInput sheet) {
    jdbcTemplate.update("delete from quote_cost_grid_template_cells where template_sheet_id = ?", templateSheetId);
    jdbcTemplate.update("delete from quote_cost_grid_template_rows where template_sheet_id = ?", templateSheetId);
    jdbcTemplate.update("delete from quote_cost_grid_template_columns where template_sheet_id = ?", templateSheetId);
    int rowSort = 10;
    for (GridTemplateRowUpdateInput row : sheet.rows()) {
      if (row == null || row.rowKey() == null || row.rowKey().isBlank()) {
        continue;
      }
      jdbcTemplate.update(
          """
          insert into quote_cost_grid_template_rows
            (template_sheet_id, row_key, row_no, label, sort_order)
          values (?, ?, ?, ?, ?)
          """,
          templateSheetId,
          row.rowKey(),
          row.rowNo() == null ? rowSort : row.rowNo(),
          defaultString(row.label(), row.rowKey()),
          rowSort);
      rowSort += 10;
    }
    int columnSort = 10;
    for (GridTemplateColumnUpdateInput column : sheet.columns()) {
      if (column == null || column.columnKey() == null || column.columnKey().isBlank()) {
        continue;
      }
      String columnRef = defaultString(column.columnRef(), column.columnKey());
      jdbcTemplate.update(
          """
          insert into quote_cost_grid_template_columns
            (template_sheet_id, column_key, column_ref, label, value_type, source_type, source_field, sort_order)
          values (?, ?, ?, ?, ?, ?, ?, ?)
          """,
          templateSheetId,
          column.columnKey(),
          columnRef,
          defaultString(column.label(), columnRef),
          defaultString(column.valueType(), "text"),
          defaultString(column.sourceType(), "manual"),
          nullableString(column.sourceField()),
          columnSort);
      columnSort += 10;
    }
    int cellSort = 10;
    for (GridTemplateCellUpdateInput cell : sheet.cells()) {
      if (cell == null || cell.rowKey() == null || cell.columnKey() == null || cell.cellRef() == null) {
        continue;
      }
      jdbcTemplate.update(
          """
          insert into quote_cost_grid_template_cells
            (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
             default_value, formula_text, editable, sensitive_flag, sort_order)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          """,
          templateSheetId,
          cell.rowKey(),
          cell.columnKey(),
          cell.cellRef(),
          defaultString(cell.cellRole(), "input"),
          defaultString(cell.valueType(), "text"),
          nullableString(cell.defaultValue()),
          nullableString(cell.formulaText()),
          cell.editable() == null || cell.editable(),
          cell.sensitive() == null || cell.sensitive(),
          cellSort);
      cellSort += 10;
    }
  }

  private void updateGridTemplateRow(long templateSheetId, GridTemplateRowUpdateInput row) {
    if (row == null || row.id() == null) {
      return;
    }
    jdbcTemplate.update(
        """
        update quote_cost_grid_template_rows
        set row_no = coalesce(?, row_no),
            label = case when ? is null or ? = '' then label else ? end
        where template_row_id = ? and template_sheet_id = ?
        """,
        row.rowNo(),
        row.label(),
        row.label(),
        row.label(),
        row.id(),
        templateSheetId);
  }

  private void updateGridTemplateColumn(long templateSheetId, GridTemplateColumnUpdateInput column) {
    if (column == null || column.id() == null) {
      return;
    }
    jdbcTemplate.update(
        """
        update quote_cost_grid_template_columns
        set label = case when ? is null or ? = '' then label else ? end,
            value_type = case when ? is null or ? = '' then value_type else ? end
        where template_column_id = ? and template_sheet_id = ?
        """,
        column.label(),
        column.label(),
        column.label(),
        column.valueType(),
        column.valueType(),
        column.valueType(),
        column.id(),
        templateSheetId);
  }

  private void updateGridTemplateCell(long templateSheetId, GridTemplateCellUpdateInput cell) {
    if (cell == null || cell.id() == null) {
      return;
    }
    jdbcTemplate.update(
        """
        update quote_cost_grid_template_cells
        set cell_role = case when ? is null or ? = '' then cell_role else ? end,
            value_type = case when ? is null or ? = '' then value_type else ? end,
            default_value = ?,
            formula_text = ?,
            editable = coalesce(?, editable),
            sensitive_flag = coalesce(?, sensitive_flag)
        where template_cell_id = ? and template_sheet_id = ?
        """,
        cell.cellRole(),
        cell.cellRole(),
        cell.cellRole(),
        cell.valueType(),
        cell.valueType(),
        cell.valueType(),
        nullableString(cell.defaultValue()),
        nullableString(cell.formulaText()),
        cell.editable(),
        cell.sensitive(),
        cell.id(),
        templateSheetId);
  }

  private void updateGridTemplateOutputMapping(long templateVersionId, GridTemplateOutputMappingUpdateInput mapping) {
    if (mapping == null || mapping.mappingId() == null) {
      return;
    }
    jdbcTemplate.update(
        """
        update quote_cost_grid_template_output_mappings
        set target_scope = case when ? is null or ? = '' then target_scope else ? end,
            target_field = case when ? is null or ? = '' then target_field else ? end,
            source_sheet_name = case when ? is null or ? = '' then source_sheet_name else ? end,
            source_cell_ref = case when ? is null or ? = '' then source_cell_ref else ? end,
            value_type = case when ? is null or ? = '' then value_type else ? end,
            sensitive_flag = coalesce(?, sensitive_flag)
        where mapping_id = ? and template_version_id = ?
        """,
        mapping.targetScope(),
        mapping.targetScope(),
        mapping.targetScope(),
        mapping.targetField(),
        mapping.targetField(),
        mapping.targetField(),
        mapping.sourceSheetName(),
        mapping.sourceSheetName(),
        mapping.sourceSheetName(),
        mapping.sourceCellRef(),
        mapping.sourceCellRef(),
        mapping.sourceCellRef(),
        mapping.valueType(),
        mapping.valueType(),
        mapping.valueType(),
        mapping.sensitive(),
        mapping.mappingId(),
        templateVersionId);
  }

  private Long gridWorkbookIdByVersion(long caseId, long quoteVersionId) {
    List<Long> ids =
        jdbcTemplate.query(
            """
            select grid_workbook_id
            from quote_cost_grid_workbooks
            where case_id = ? and quote_version_id = ?
            """,
            (rs, rowNum) -> rs.getLong("grid_workbook_id"),
            caseId,
            quoteVersionId);
    return ids.isEmpty() ? null : ids.getFirst();
  }

  private GridWorkbookHeader gridWorkbookHeader(long workbookId) {
    return jdbcTemplate.queryForObject(
        """
        select grid_workbook_id, case_id, quote_version_id, template_version_id, status, readonly_flag
        from quote_cost_grid_workbooks
        where grid_workbook_id = ?
        """,
        (rs, rowNum) ->
            new GridWorkbookHeader(
                rs.getLong("grid_workbook_id"),
                rs.getLong("case_id"),
                rs.getLong("quote_version_id"),
                rs.getLong("template_version_id"),
                rs.getString("status"),
                rs.getBoolean("readonly_flag")),
        workbookId);
  }

  private GridWorkbookDto gridWorkbook(long workbookId) {
    GridWorkbookHeader header = gridWorkbookHeader(workbookId);
    return new GridWorkbookDto(
        header.id(),
        header.caseId(),
        header.quoteVersionId(),
        header.templateVersionId(),
        header.status(),
        header.readonly(),
        gridWorkbookSheets(workbookId));
  }

  private List<GridSheetDto> gridWorkbookSheets(long workbookId) {
    return jdbcTemplate.query(
        """
        select workbook_sheet_id, sheet_name, sheet_role
        from quote_cost_grid_workbook_sheets
        where grid_workbook_id = ?
        order by sort_order, workbook_sheet_id
        """,
        (rs, rowNum) -> {
          long sheetId = rs.getLong("workbook_sheet_id");
          return new GridSheetDto(
              sheetId,
              rs.getString("sheet_name"),
              rs.getString("sheet_role"),
              gridWorkbookRows(sheetId),
              gridWorkbookColumns(sheetId),
              gridWorkbookCells(sheetId));
        },
        workbookId);
  }

  private List<GridRowDto> gridWorkbookRows(long workbookSheetId) {
    return jdbcTemplate.query(
        """
        select row_key, row_no, label
        from quote_cost_grid_workbook_rows
        where workbook_sheet_id = ?
        order by sort_order, row_no
        """,
        (rs, rowNum) ->
            new GridRowDto(rs.getString("row_key"), rs.getInt("row_no"), rs.getString("label")),
        workbookSheetId);
  }

  private List<GridColumnDto> gridWorkbookColumns(long workbookSheetId) {
    return jdbcTemplate.query(
        """
        select column_key, column_ref, label, value_type
        from quote_cost_grid_workbook_columns
        where workbook_sheet_id = ?
        order by sort_order, column_ref
        """,
        (rs, rowNum) ->
            new GridColumnDto(
                rs.getString("column_key"),
                rs.getString("column_ref"),
                rs.getString("label"),
                rs.getString("value_type")),
        workbookSheetId);
  }

  private List<GridCellDto> gridWorkbookCells(long workbookSheetId) {
    return jdbcTemplate.query(
        """
        select workbook_cell_id, row_key, column_key, cell_ref, cell_role, value_type,
               raw_value, formula_text, calculated_value, error_message, editable, sensitive_flag,
               overridden
        from quote_cost_grid_workbook_cells
        where workbook_sheet_id = ?
        order by sort_order, cell_ref
        """,
        (rs, rowNum) ->
            new GridCellDto(
                rs.getLong("workbook_cell_id"),
                rs.getString("row_key"),
                rs.getString("column_key"),
                rs.getString("cell_ref"),
                rs.getString("cell_role"),
                rs.getString("value_type"),
                rs.getString("raw_value"),
                rs.getString("formula_text"),
                rs.getString("calculated_value"),
                rs.getString("error_message"),
                rs.getBoolean("editable"),
                rs.getBoolean("sensitive_flag"),
                rs.getBoolean("overridden")),
        workbookSheetId);
  }

  private long createGridWorkbookFromTemplate(
      long caseId, long quoteVersionId, long templateVersionId, boolean readonly, CurrentUser user) {
    List<Integer> quantities = gridWorkbookQuantities(caseId, quoteVersionId);
    if (quantities.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity candidates are required before applying a grid template");
    }
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into quote_cost_grid_workbooks
                    (case_id, quote_version_id, template_version_id, status, readonly_flag, created_by, updated_by)
                  values (?, ?, ?, ?, ?, ?, ?)
                  """,
                  new String[] {"grid_workbook_id"});
          statement.setLong(1, caseId);
          statement.setLong(2, quoteVersionId);
          statement.setLong(3, templateVersionId);
          statement.setString(4, readonly ? "HISTORY" : "EDITING");
          statement.setBoolean(5, readonly);
          statement.setObject(6, user == null ? null : user.userId());
          statement.setObject(7, user == null ? null : user.userId());
          return statement;
        },
        keyHolder);
    long workbookId = keyHolder.getKey().longValue();
    copyTemplateSheetsToWorkbook(templateVersionId, workbookId, quantities);
    return workbookId;
  }

  private void copyTemplateSheetsToWorkbook(long templateVersionId, long workbookId, List<Integer> quantities) {
    List<Map<String, Object>> sheets =
        jdbcTemplate.queryForList(
            """
            select template_sheet_id, sheet_name, sheet_role, sort_order
            from quote_cost_grid_template_sheets
            where template_version_id = ?
            order by sort_order, template_sheet_id
            """,
            templateVersionId);
    Map<String, Object> quantityPrototype =
        sheets.stream()
            .filter(sheet -> "cost_quantity".equals(String.valueOf(sheet.get("sheet_role"))))
            .findFirst()
            .orElse(null);
    if (quantityPrototype != null) {
      int quantitySort = ((Number) quantityPrototype.get("sort_order")).intValue();
      for (Integer quantity : quantities) {
        long workbookSheetId =
            copyTemplateSheetToWorkbook(
                quantityPrototype,
                workbookId,
                String.valueOf(quantity),
                quantitySort,
                quantity);
        applyGridQuantity(workbookSheetId, quantity);
        quantitySort += 10;
      }
    }
    for (Map<String, Object> sheet : sheets) {
      String sheetRole = String.valueOf(sheet.get("sheet_role"));
      if ("cost_quantity".equals(sheetRole) || sheetRole.startsWith("disabled_")) {
        continue;
      }
      copyTemplateSheetToWorkbook(
          sheet,
          workbookId,
          String.valueOf(sheet.get("sheet_name")),
          ((Number) sheet.get("sort_order")).intValue(),
          null);
    }
  }

  private long copyTemplateSheetToWorkbook(
      Map<String, Object> sheet, long workbookId, String sheetName, int sortOrder, Integer quantity) {
      long templateSheetId = ((Number) sheet.get("template_sheet_id")).longValue();
      KeyHolder sheetKey = new GeneratedKeyHolder();
      jdbcTemplate.update(
          connection -> {
            var statement =
                connection.prepareStatement(
                    """
                    insert into quote_cost_grid_workbook_sheets
                      (grid_workbook_id, sheet_name, sheet_role, sort_order)
                    values (?, ?, ?, ?)
                    """,
                    new String[] {"workbook_sheet_id"});
            statement.setLong(1, workbookId);
            statement.setString(2, sheetName);
            statement.setString(3, String.valueOf(sheet.get("sheet_role")));
            statement.setInt(4, sortOrder);
            return statement;
          },
          sheetKey);
      long workbookSheetId = sheetKey.getKey().longValue();
      copyTemplateRows(templateSheetId, workbookSheetId);
      copyTemplateColumns(templateSheetId, workbookSheetId);
      copyTemplateCells(templateSheetId, workbookSheetId);
      return workbookSheetId;
  }

  private void applyGridQuantity(long workbookSheetId, int quantity) {
    jdbcTemplate.update(
        """
        update quote_cost_grid_workbook_cells
        set raw_value = ?, formula_text = null, cell_role = 'input', overridden = false
        where workbook_sheet_id = ?
          and row_key = 'quantity'
          and upper(cell_ref) = 'L10'
        """,
        String.valueOf(quantity),
        workbookSheetId);
  }

  private void copyTemplateRows(long templateSheetId, long workbookSheetId) {
    jdbcTemplate.update(
        """
        insert into quote_cost_grid_workbook_rows
          (workbook_sheet_id, row_key, row_no, label, sort_order)
        select ?, row_key, row_no, label, sort_order
        from quote_cost_grid_template_rows
        where template_sheet_id = ?
        """,
        workbookSheetId,
        templateSheetId);
  }

  private void copyTemplateColumns(long templateSheetId, long workbookSheetId) {
    jdbcTemplate.update(
        """
        insert into quote_cost_grid_workbook_columns
          (workbook_sheet_id, column_key, column_ref, label, value_type, sort_order)
        select ?, column_key, column_ref, label, value_type, sort_order
        from quote_cost_grid_template_columns
        where template_sheet_id = ?
        """,
        workbookSheetId,
        templateSheetId);
  }

  private void copyTemplateCells(long templateSheetId, long workbookSheetId) {
    List<GridTemplateRowDto> rows = gridTemplateRows(templateSheetId);
    List<GridTemplateColumnDto> columns = gridTemplateColumns(templateSheetId);
    int firstDetailRow =
        rows.stream().filter(row -> !"summary".equals(row.rowKey())).mapToInt(GridTemplateRowDto::rowNo).min().orElse(0);
    int lastDetailRow =
        rows.stream().filter(row -> !"summary".equals(row.rowKey())).mapToInt(GridTemplateRowDto::rowNo).max().orElse(0);
    List<Map<String, Object>> cells =
        jdbcTemplate.queryForList(
            """
            select row_key, column_key, cell_ref, cell_role, value_type, default_value,
                   formula_text, editable, sensitive_flag, sort_order
            from quote_cost_grid_template_cells
            where template_sheet_id = ?
            order by sort_order, cell_ref
            """,
            templateSheetId);
    for (Map<String, Object> cell : cells) {
      String rowKey = (String) cell.get("row_key");
      int rowNo =
          rows.stream()
              .filter(row -> row.rowKey().equals(rowKey))
              .map(GridTemplateRowDto::rowNo)
              .findFirst()
              .orElse(0);
      jdbcTemplate.update(
          """
          insert into quote_cost_grid_workbook_cells
            (workbook_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, raw_value,
             formula_text, editable, sensitive_flag, sort_order)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          """,
          workbookSheetId,
          cell.get("row_key"),
          cell.get("column_key"),
          cell.get("cell_ref"),
          cell.get("cell_role"),
          cell.get("value_type"),
          cell.get("default_value"),
          workbookFormulaText((String) cell.get("formula_text"), rowKey, rowNo, columns, firstDetailRow, lastDetailRow),
          cell.get("editable"),
          cell.get("sensitive_flag"),
          cell.get("sort_order"));
    }
  }

  private String workbookFormulaText(
      String templateFormula,
      String rowKey,
      int rowNo,
      List<GridTemplateColumnDto> columns,
      int firstDetailRow,
      int lastDetailRow) {
    if (templateFormula == null || templateFormula.isBlank()) {
      return null;
    }
    String expression = templateFormula.trim();
    if (expression.startsWith("=")) {
      return expression;
    }
    String summaryFormula = summaryFormulaText(expression, columns, firstDetailRow, lastDetailRow);
    if ("summary".equals(rowKey) && summaryFormula != null) {
      return summaryFormula;
    }
    String converted = expression;
    List<GridFormulaColumnToken> tokens = formulaColumnTokens(columns, rowNo);
    tokens.sort((left, right) -> Integer.compare(right.token().length(), left.token().length()));
    for (GridFormulaColumnToken token : tokens) {
      converted = converted.replace(token.token(), token.cellRef());
    }
    return "=" + converted;
  }

  private String summaryFormulaText(
      String expression, List<GridTemplateColumnDto> columns, int firstDetailRow, int lastDetailRow) {
    if (!expression.startsWith("SUM(") || !expression.endsWith(")") || firstDetailRow <= 0 || lastDetailRow <= 0) {
      return null;
    }
    String target = expression.substring(4, expression.length() - 1).trim();
    for (GridTemplateColumnDto column : columns) {
      if (target.equals(column.label()) || target.equals(column.columnKey()) || target.equals(column.columnRef())) {
        return "=SUM(" + column.columnRef() + firstDetailRow + ":" + column.columnRef() + lastDetailRow + ")";
      }
    }
    return null;
  }

  private List<GridFormulaColumnToken> formulaColumnTokens(List<GridTemplateColumnDto> columns, int rowNo) {
    List<GridFormulaColumnToken> tokens = new ArrayList<>();
    for (GridTemplateColumnDto column : columns) {
      String cellRef = column.columnRef() + rowNo;
      addFormulaColumnToken(tokens, column.label(), cellRef);
    }
    return tokens;
  }

  private void addFormulaColumnToken(List<GridFormulaColumnToken> tokens, String token, String cellRef) {
    if (token != null && !token.isBlank()) {
      tokens.add(new GridFormulaColumnToken(token, cellRef));
    }
  }

  private record GridFormulaColumnToken(String token, String cellRef) {}

  private void updateGridCell(long workbookId, GridCellUpdateInput cell) {
    if (cell == null || cell.sheetName() == null || cell.cellRef() == null) {
      return;
    }
    String formula = cell.formulaText() == null || cell.formulaText().isBlank() ? null : cell.formulaText();
    jdbcTemplate.update(
        """
        update quote_cost_grid_workbook_cells
        set raw_value = ?, formula_text = ?, cell_role = ?, overridden = true
        where workbook_sheet_id in (
          select workbook_sheet_id
          from quote_cost_grid_workbook_sheets
          where grid_workbook_id = ? and sheet_name = ?
        )
          and upper(cell_ref) = upper(?)
        """,
        cell.rawValue(),
        formula,
        formula == null ? "input" : "formula",
        workbookId,
        cell.sheetName(),
        cell.cellRef());
  }

  private void addStyleDetailWorkbookRow(long workbookId, GridWorkbookRowMutationInput input) {
    long workbookSheetId = styleDetailWorkbookSheetId(workbookId, input);
    int rowNo =
        jdbcTemplate.queryForObject(
            """
            select coalesce(max(row_no), 0) + 1
            from quote_cost_grid_workbook_rows
            where workbook_sheet_id = ?
            """,
            Integer.class,
            workbookSheetId);
    String rowKey = "style_line_" + rowNo;
    while (rowKeyExists(workbookSheetId, rowKey)) {
      rowNo += 1;
      rowKey = "style_line_" + rowNo;
    }
    String label = input.label() == null || input.label().isBlank() ? "明細" + rowNo : input.label().trim();
    jdbcTemplate.update(
        """
        insert into quote_cost_grid_workbook_rows
          (workbook_sheet_id, row_key, row_no, label, sort_order)
        values (?, ?, ?, ?, ?)
        """,
        workbookSheetId,
        rowKey,
        rowNo,
        label,
        rowNo);

    List<Map<String, Object>> columns =
        jdbcTemplate.queryForList(
            """
            select column_key, column_ref, value_type, sort_order
            from quote_cost_grid_workbook_columns
            where workbook_sheet_id = ?
            order by sort_order, column_ref
            """,
            workbookSheetId);
    for (Map<String, Object> column : columns) {
      String columnKey = String.valueOf(column.get("column_key"));
      String columnRef = String.valueOf(column.get("column_ref"));
      String formulaText = styleDetailFormula(columns, columnKey, rowNo);
      jdbcTemplate.update(
          """
          insert into quote_cost_grid_workbook_cells
            (workbook_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
             raw_value, formula_text, editable, sensitive_flag, sort_order)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          """,
          workbookSheetId,
          rowKey,
          columnKey,
          columnRef + rowNo,
          formulaText == null ? "input" : "formula",
          String.valueOf(column.get("value_type")),
          null,
          formulaText,
          formulaText == null,
          false,
          rowNo * 100 + ((Number) column.get("sort_order")).intValue());
    }
  }

  private void deleteStyleDetailWorkbookRow(long workbookId, GridWorkbookRowMutationInput input) {
    long workbookSheetId = styleDetailWorkbookSheetId(workbookId, input);
    if (input.rowKey() == null || input.rowKey().isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Row key is required");
    }
    jdbcTemplate.update(
        "delete from quote_cost_grid_workbook_cells where workbook_sheet_id = ? and row_key = ?",
        workbookSheetId,
        input.rowKey());
    jdbcTemplate.update(
        "delete from quote_cost_grid_workbook_rows where workbook_sheet_id = ? and row_key = ?",
        workbookSheetId,
        input.rowKey());
  }

  private long styleDetailWorkbookSheetId(long workbookId, GridWorkbookRowMutationInput input) {
    if (input == null || input.sheetName() == null || input.sheetName().isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sheet name is required");
    }
    List<Map<String, Object>> rows =
        jdbcTemplate.queryForList(
            """
            select workbook_sheet_id, sheet_role
            from quote_cost_grid_workbook_sheets
            where grid_workbook_id = ? and sheet_name = ?
            """,
            workbookId,
            input.sheetName());
    if (rows.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Grid sheet not found");
    }
    Map<String, Object> row = rows.get(0);
    if (!"style_detail_template".equals(String.valueOf(row.get("sheet_role")))) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only style detail sheets support row mutations");
    }
    return ((Number) row.get("workbook_sheet_id")).longValue();
  }

  private boolean rowKeyExists(long workbookSheetId, String rowKey) {
    Integer count =
        jdbcTemplate.queryForObject(
            """
            select count(*)
            from quote_cost_grid_workbook_rows
            where workbook_sheet_id = ? and row_key = ?
            """,
            Integer.class,
            workbookSheetId,
            rowKey);
    return count != null && count > 0;
  }

  private String styleDetailFormula(List<Map<String, Object>> columns, String columnKey, int rowNo) {
    if (!"production_total_quantity".equals(columnKey)) {
      return null;
    }
    String sampleSubmit = columnRef(columns, "sample_submit_quantity");
    String sampleSpare = columnRef(columns, "sample_spare_quantity");
    String delivery = columnRef(columns, "delivery_quantity");
    String deliverySpare = columnRef(columns, "delivery_spare_quantity");
    if (sampleSubmit == null || sampleSpare == null || delivery == null || deliverySpare == null) {
      return null;
    }
    return sampleSubmit + rowNo + "+" + sampleSpare + rowNo + "+" + delivery + rowNo + "+" + deliverySpare + rowNo;
  }

  private String columnRef(List<Map<String, Object>> columns, String columnKey) {
    return columns.stream()
        .filter(column -> columnKey.equals(String.valueOf(column.get("column_key"))))
        .map(column -> String.valueOf(column.get("column_ref")))
        .findFirst()
        .orElse(null);
  }

  private void recalculateGridWorkbook(long workbookId) {
    List<GridFormulaEvaluator.CellInput> inputs =
        jdbcTemplate.query(
            """
            select s.sheet_name, c.cell_ref, c.raw_value, c.formula_text
            from quote_cost_grid_workbook_cells c
            join quote_cost_grid_workbook_sheets s on s.workbook_sheet_id = c.workbook_sheet_id
            where s.grid_workbook_id = ?
            order by s.sort_order, c.sort_order
            """,
            (rs, rowNum) ->
                new GridFormulaEvaluator.CellInput(
                    rs.getString("sheet_name"),
                    rs.getString("cell_ref"),
                    rs.getString("raw_value"),
                    rs.getString("formula_text")),
            workbookId);
    Map<GridFormulaEvaluator.CellKey, GridFormulaEvaluator.CellResult> results =
        new GridFormulaEvaluator().evaluate(inputs);
    for (Map.Entry<GridFormulaEvaluator.CellKey, GridFormulaEvaluator.CellResult> entry : results.entrySet()) {
      jdbcTemplate.update(
          """
          update quote_cost_grid_workbook_cells
          set calculated_value = ?, error_message = ?
          where workbook_sheet_id in (
            select workbook_sheet_id
            from quote_cost_grid_workbook_sheets
            where grid_workbook_id = ? and sheet_name = ?
          )
            and upper(cell_ref) = upper(?)
          """,
          entry.getValue().calculatedValue(),
          entry.getValue().errorMessage(),
          workbookId,
          entry.getKey().sheetName(),
          entry.getKey().cellRef());
    }
  }

  private void markCaseGridWorkbooksReadonly(long caseId) {
    jdbcTemplate.update(
        """
        update quote_cost_grid_workbooks
        set readonly_flag = true, status = 'HISTORY', updated_at = current_timestamp
        where case_id = ?
        """,
        caseId);
  }

  private void copyLatestGridWorkbook(long sourceVersionId, long caseId, long newVersionId, CurrentUser user) {
    List<Long> ids =
        jdbcTemplate.query(
            "select grid_workbook_id from quote_cost_grid_workbooks where quote_version_id = ? order by grid_workbook_id desc limit 1",
            (rs, rowNum) -> rs.getLong("grid_workbook_id"),
            sourceVersionId);
    if (ids.isEmpty()) {
      return;
    }
    long sourceWorkbookId = ids.getFirst();
    GridWorkbookHeader source = gridWorkbookHeader(sourceWorkbookId);
    long targetWorkbookId = createGridWorkbookFromTemplate(caseId, newVersionId, source.templateVersionId(), false, user);
    copyGridWorkbookValues(sourceWorkbookId, targetWorkbookId);
    recalculateGridWorkbook(targetWorkbookId);
  }

  private void copyGridWorkbookValues(long sourceWorkbookId, long targetWorkbookId) {
    List<Map<String, Object>> sourceCells =
        jdbcTemplate.queryForList(
            """
            select s.sheet_name, c.cell_ref, c.raw_value, c.formula_text, c.cell_role, c.overridden
            from quote_cost_grid_workbook_cells c
            join quote_cost_grid_workbook_sheets s on s.workbook_sheet_id = c.workbook_sheet_id
            where s.grid_workbook_id = ?
            """,
            sourceWorkbookId);
    for (Map<String, Object> cell : sourceCells) {
      jdbcTemplate.update(
          """
          update quote_cost_grid_workbook_cells
          set raw_value = ?, formula_text = ?, cell_role = ?, overridden = ?
          where workbook_sheet_id in (
            select workbook_sheet_id
            from quote_cost_grid_workbook_sheets
            where grid_workbook_id = ? and sheet_name = ?
          )
            and cell_ref = ?
          """,
          cell.get("raw_value"),
          cell.get("formula_text"),
          cell.get("cell_role"),
          cell.get("overridden"),
          targetWorkbookId,
          cell.get("sheet_name"),
          cell.get("cell_ref"));
    }
  }

  private long copyGridWorkbookToTemplate(long workbookId, SaveGridTemplateInput input, CurrentUser user) {
    GridWorkbookHeader workbook = gridWorkbookHeader(workbookId);
    if (workbook.readonly()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "History quote round is read only");
    }
    String name =
        defaultString(input == null ? null : input.templateName(), "原価計算テンプレート " + workbookId);
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into quote_cost_grid_template_versions
                    (template_name, product_type, version_no, status, visibility, parent_template_version_id, owner_user_id)
                  values (?, ?, 'draft', 'DRAFT', 'PRIVATE', ?, ?)
                  """,
                  new String[] {"template_version_id"});
          statement.setString(1, name);
          statement.setString(2, input == null ? null : input.productType());
          statement.setLong(3, workbook.templateVersionId());
          statement.setObject(4, user == null ? null : user.userId());
          return statement;
        },
        keyHolder);
    long templateVersionId = keyHolder.getKey().longValue();
    copyWorkbookSheetsToTemplate(workbookId, templateVersionId);
    copyTemplateOutputMappings(workbook.templateVersionId(), templateVersionId);
    return templateVersionId;
  }

  private void copyWorkbookSheetsToTemplate(long workbookId, long templateVersionId) {
    List<Map<String, Object>> sheets =
        jdbcTemplate.queryForList(
            """
            select workbook_sheet_id, sheet_name, sheet_role, sort_order
            from quote_cost_grid_workbook_sheets
            where grid_workbook_id = ?
            order by sort_order, workbook_sheet_id
            """,
            workbookId);
    boolean copiedQuantityPrototype = false;
    for (Map<String, Object> sheet : sheets) {
      String sheetRole = String.valueOf(sheet.get("sheet_role"));
      if ("cost_quantity".equals(sheetRole) && copiedQuantityPrototype) {
        continue;
      }
      long sourceSheetId = ((Number) sheet.get("workbook_sheet_id")).longValue();
      String templateSheetName = "cost_quantity".equals(sheetRole) ? "数量テンプレート" : String.valueOf(sheet.get("sheet_name"));
      if ("cost_quantity".equals(sheetRole)) {
        copiedQuantityPrototype = true;
      }
      KeyHolder sheetKey = new GeneratedKeyHolder();
      jdbcTemplate.update(
          connection -> {
            var statement =
                connection.prepareStatement(
                    """
                    insert into quote_cost_grid_template_sheets
                      (template_version_id, sheet_name, sheet_role, sort_order)
                    values (?, ?, ?, ?)
                    """,
                    new String[] {"template_sheet_id"});
            statement.setLong(1, templateVersionId);
            statement.setString(2, templateSheetName);
            statement.setString(3, sheetRole);
            statement.setInt(4, ((Number) sheet.get("sort_order")).intValue());
            return statement;
          },
          sheetKey);
      long targetSheetId = sheetKey.getKey().longValue();
      jdbcTemplate.update(
          """
          insert into quote_cost_grid_template_rows
            (template_sheet_id, row_key, row_no, label, sort_order)
          select ?, row_key, row_no, label, sort_order
          from quote_cost_grid_workbook_rows
          where workbook_sheet_id = ?
          """,
          targetSheetId,
          sourceSheetId);
      jdbcTemplate.update(
          """
          insert into quote_cost_grid_template_columns
            (template_sheet_id, column_key, column_ref, label, value_type, source_type, source_field, sort_order)
          select ?, column_key, column_ref, label, value_type, 'manual', null, sort_order
          from quote_cost_grid_workbook_columns
          where workbook_sheet_id = ?
          """,
          targetSheetId,
          sourceSheetId);
      jdbcTemplate.update(
          """
          insert into quote_cost_grid_template_cells
            (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value,
             formula_text, editable, sensitive_flag, sort_order)
           select ?, row_key, column_key, cell_ref, cell_role, value_type, raw_value,
                 formula_text, editable, sensitive_flag, sort_order
          from quote_cost_grid_workbook_cells
          where workbook_sheet_id = ?
          """,
          targetSheetId,
          sourceSheetId);
      if ("cost_quantity".equals(sheetRole)) {
        jdbcTemplate.update(
            """
            update quote_cost_grid_template_cells
            set default_value = null, formula_text = null, cell_role = 'input'
            where template_sheet_id = ?
              and row_key = 'quantity'
              and upper(cell_ref) = 'L10'
            """,
            targetSheetId);
      }
    }
  }

  private String firstQuantitySheetName(long workbookId) {
    List<String> names =
        jdbcTemplate.query(
            """
            select sheet_name
            from quote_cost_grid_workbook_sheets
            where grid_workbook_id = ? and sheet_role = 'cost_quantity'
            order by sort_order
            limit 1
            """,
            (rs, rowNum) -> rs.getString("sheet_name"),
            workbookId);
    if (names.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Quantity sheet not found");
    }
    return names.getFirst();
  }

  private BigDecimal readGridNumber(long workbookId, String sheetName, String cellRef) {
    String value =
        jdbcTemplate.queryForObject(
            """
            select c.calculated_value
            from quote_cost_grid_workbook_cells c
            join quote_cost_grid_workbook_sheets s on s.workbook_sheet_id = c.workbook_sheet_id
            where s.grid_workbook_id = ? and s.sheet_name = ? and upper(c.cell_ref) = upper(?)
            """,
            String.class,
            workbookId,
            sheetName,
            cellRef);
    return parseDecimal(value);
  }

  private BigDecimal parseDecimal(String value) {
    if (value == null || value.isBlank()) {
      return BigDecimal.ZERO;
    }
    return new BigDecimal(value.replace(",", "").replace("¥", "").replace("￥", ""));
  }

  private Long recommendedSheetId(long workbookId) {
    List<Long> ids =
        jdbcTemplate.query(
            """
            select cost_sheet_id
            from quote_cost_sheets
            where cost_workbook_id = ?
            order by recommended desc, quantity
            limit 1
            """,
            (rs, rowNum) -> rs.getLong("cost_sheet_id"),
            workbookId);
    if (ids.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Cost sheet not found");
    }
    return ids.getFirst();
  }

  private String costRowColumn(String field) {
    return switch (field) {
      case "partId" -> "part_id";
      case "part" -> "part";
      case "materialId" -> "material_id";
      case "material" -> "material";
      case "size" -> "size_text";
      case "printColor" -> "print_color";
      case "processId" -> "process_id";
      case "process" -> "process_name";
      case "supplierId" -> "supplier_id";
      case "supplier" -> "supplier_name";
      case "supplierPriceId" -> "supplier_price_id";
      case "orderQuantity" -> "order_quantity";
      case "unitCost" -> "unit_cost";
      case "note" -> "note";
      default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported cost row field");
    };
  }

  private void applySupplierPrice(long sheetId, long rowId, Long supplierPriceId) {
    if (supplierPriceId == null) {
      jdbcTemplate.update(
          """
          update quote_cost_sheet_rows
          set supplier_price_id = null, updated_at = current_timestamp
          where cost_row_id = ? and cost_sheet_id = ?
          """,
          rowId,
          sheetId);
      return;
    }
    List<Map<String, Object>> prices =
        jdbcTemplate.queryForList(
            """
            select p.supplier_price_id, p.supplier_id, f.factory_name as supplier_name,
                   p.part_id, part.part_name, p.material_id, m.material_name,
                   p.process_id, proc.process_name, p.unit_price
            from platform_supplier_prices p
            join platform_factories f on f.factory_id = p.supplier_id
            left join platform_parts part on part.part_id = p.part_id
            left join platform_materials m on m.material_id = p.material_id
            left join platform_processes proc on proc.process_id = p.process_id
            where p.supplier_price_id = ?
              and p.status = 'ACTIVE'
              and (p.valid_from is null or p.valid_from <= current_date)
              and (p.valid_to is null or p.valid_to >= current_date)
            """,
            supplierPriceId);
    if (prices.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Supplier price is not active");
    }
    Map<String, Object> price = prices.getFirst();
    jdbcTemplate.update(
        """
        update quote_cost_sheet_rows
        set supplier_price_id = ?, supplier_id = ?, supplier_name = ?,
            part_id = coalesce(?, part_id), part = coalesce(?, part),
            material_id = coalesce(?, material_id), material = coalesce(?, material),
            process_id = coalesce(?, process_id), process_name = coalesce(?, process_name),
            unit_cost = ?, amount = order_quantity * ?, updated_at = current_timestamp
        where cost_row_id = ? and cost_sheet_id = ?
        """,
        supplierPriceId,
        price.get("supplier_id"),
        price.get("supplier_name"),
        price.get("part_id"),
        price.get("part_name"),
        price.get("material_id"),
        price.get("material_name"),
        price.get("process_id"),
        price.get("process_name"),
        price.get("unit_price"),
        price.get("unit_price"),
        rowId,
        sheetId);
  }

  private Long asLong(Object value) {
    if (value == null || String.valueOf(value).isBlank()) {
      return null;
    }
    if (value instanceof Number number) {
      return number.longValue();
    }
    return Long.valueOf(String.valueOf(value));
  }

  private List<String> splitText(String value) {
    if (value == null || value.isBlank()) {
      return List.of();
    }
    return List.of(value.split("\\|"));
  }

  private String joinText(List<String> values) {
    return values == null ? null : String.join("|", values);
  }

  private QuoteDocumentPdfData quoteDocumentPdfData(long quoteDocumentId) {
    return jdbcTemplate.queryForObject(
        """
        select d.quote_document_id, d.case_id, d.customer_name, d.product_name,
               d.quantity, d.unit_price, d.total_amount, d.remark,
               c.expected_delivery_date, cust.payment_terms
        from quote_documents d
        join core_cases c on c.case_id = d.case_id
        left join platform_customers cust on cust.customer_id = c.customer_id
        where d.quote_document_id = ?
        """,
        (rs, rowNum) ->
            new QuoteDocumentPdfData(
                rs.getLong("quote_document_id"),
                rs.getLong("case_id"),
                rs.getString("customer_name"),
                rs.getString("product_name"),
                rs.getObject("quantity", Integer.class),
                rs.getBigDecimal("unit_price"),
                rs.getBigDecimal("total_amount"),
                rs.getDate("expected_delivery_date") == null
                    ? null
                    : rs.getDate("expected_delivery_date").toLocalDate().toString(),
                rs.getString("payment_terms"),
                rs.getString("remark")),
        quoteDocumentId);
  }

  private FinalQuotePdfData finalQuotePdfData(long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select f.final_estimate_id, f.case_id, c.case_no, c.customer_name, c.product_name,
               f.final_quantity, f.unit_price, f.subtotal_amount, f.tax_amount,
               f.total_amount, f.shipping_scheduled_date, cust.payment_terms,
               cust.delivery_destination_short_name, f.remark
        from quote_final_estimates f
        join core_cases c on c.case_id = f.case_id
        left join platform_customers cust on cust.customer_id = c.customer_id
        where f.case_id = ?
        order by f.final_estimate_id desc
        limit 1
        """,
        (rs, rowNum) ->
            new FinalQuotePdfData(
                rs.getLong("final_estimate_id"),
                rs.getLong("case_id"),
                rs.getString("case_no"),
                rs.getString("customer_name"),
                rs.getString("product_name"),
                rs.getInt("final_quantity"),
                rs.getBigDecimal("unit_price"),
                rs.getBigDecimal("subtotal_amount"),
                rs.getBigDecimal("tax_amount"),
                rs.getBigDecimal("total_amount"),
                rs.getDate("shipping_scheduled_date") == null
                    ? null
                    : rs.getDate("shipping_scheduled_date").toLocalDate().toString(),
                rs.getString("delivery_destination_short_name"),
                rs.getString("payment_terms"),
                rs.getString("remark")),
        caseId);
  }

  private BusinessFileDto insertBusinessFile(
      String bizType,
      String bizId,
      long caseId,
      String fileType,
      String fileName,
      long fileSize,
      CurrentUser user,
      String remark) {
    return insertBusinessFile(
        bizType,
        bizId,
        caseId,
        fileType,
        fileName,
        fileSize,
        "application/pdf",
        "generated",
        user,
        remark);
  }

  private BusinessFileDto insertBusinessFile(
      String bizType,
      String bizId,
      long caseId,
      String fileType,
      String fileName,
      long fileSize,
      String mimeType,
      String storageProvider,
      CurrentUser user,
      String remark) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into business_files
                    (biz_type, biz_id, case_id, file_type, file_name, file_url, file_size,
                     mime_type, storage_provider, storage_key, uploaded_by, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  new String[] {"id"});
          statement.setString(1, bizType);
          statement.setString(2, bizId);
          statement.setLong(3, caseId);
          statement.setString(4, fileType);
          statement.setString(5, fileName);
          statement.setString(6, null);
          statement.setLong(7, fileSize);
          statement.setString(8, mimeType);
          statement.setString(9, storageProvider);
          statement.setString(10, null);
          statement.setObject(11, user == null ? null : user.userId());
          statement.setString(12, remark);
          return statement;
        },
        keyHolder);
    return getBusinessFile(keyHolder.getKey().longValue());
  }

  private BusinessFileDto getBusinessFile(long fileId) {
    return jdbcTemplate.queryForObject(
        """
        select id, biz_type, biz_id, case_id, file_type, file_name, file_url, file_size,
               mime_type, storage_provider, storage_key, uploaded_by, uploaded_at, remark
        from business_files
        where id = ?
        """,
        (rs, rowNum) ->
            new BusinessFileDto(
                rs.getLong("id"),
                rs.getString("biz_type"),
                rs.getString("biz_id"),
                rs.getObject("case_id", Long.class),
                rs.getString("file_type"),
                rs.getString("file_name"),
                rs.getString("file_url"),
                rs.getObject("file_size", Long.class),
                rs.getString("mime_type"),
                rs.getString("storage_provider"),
                rs.getString("storage_key"),
                rs.getObject("uploaded_by", Long.class),
                rs.getTimestamp("uploaded_at") == null ? null : rs.getTimestamp("uploaded_at").toLocalDateTime().toString(),
                rs.getString("remark")),
        fileId);
  }

  private QuoteVersionDto version(ResultSet rs, int rowNum) throws SQLException {
    return new QuoteVersionDto(
        rs.getLong("quote_version_id"),
        rs.getString("version_no"),
        rs.getString("status"),
        rs.getString("changed_by"),
        rs.getString("change_summary"),
        rs.getTimestamp("created_at").toLocalDateTime().toString());
  }

  private FinalEstimateDto finalEstimate(ResultSet rs, int rowNum) throws SQLException {
    return new FinalEstimateDto(
        rs.getLong("final_estimate_id"),
        rs.getLong("case_id"),
        rs.getString("case_no"),
        rs.getString("customer_name"),
        rs.getString("product_name"),
        rs.getString("production_route"),
        rs.getDate("shipping_scheduled_date") == null
            ? null
            : rs.getDate("shipping_scheduled_date").toLocalDate().toString(),
        rs.getString("status"),
        rs.getInt("final_quantity"),
        rs.getBigDecimal("unit_price"),
        rs.getBigDecimal("subtotal_amount"),
        rs.getBigDecimal("tax_amount"),
        rs.getBigDecimal("total_amount"),
        rs.getString("remark"));
  }

  private void duplicateLatestVersion(long caseId, String actor) {
    QuoteVersionDto latest = currentVersion(caseId);
    jdbcTemplate.update("update quote_versions set status = '履歴' where case_id = ?", caseId);
    jdbcTemplate.update(
        """
        insert into quote_versions (case_id, version_no, status, changed_by, change_summary)
        values (?, 'V2.0', '作成中', ?, '顧客条件変更案として複製')
        """,
        caseId,
        actor);
    Long newVersionId = jdbcTemplate.queryForObject("select max(quote_version_id) from quote_versions where case_id = ?", Long.class, caseId);
    jdbcTemplate.update(
        """
        insert into quote_quantity_tiers
          (quote_version_id, case_id, quantity, unit_price, amount, previous_diff_rate)
        select ?, case_id, quantity, unit_price, amount, previous_diff_rate
        from quote_quantity_tiers
        where quote_version_id = ?
        """,
        newVersionId,
        latest.quoteVersionId());
    jdbcTemplate.update(
        """
        insert into quote_cost_items
          (quote_version_id, case_id, item_category, vendor_name, amount, note, sort_order)
        select ?, case_id, item_category, vendor_name, amount, note, sort_order
        from quote_cost_items
        where quote_version_id = ?
        """,
        newVersionId,
        latest.quoteVersionId());
  }

  private void updateCaseStatus(Long caseId, String status, String action) {
    jdbcTemplate.update(
        "update core_cases set status = ?, updated_at = current_timestamp where case_id = ?",
        status,
        caseId);
    jdbcTemplate.update(
        """
        insert into core_business_activities (case_id, actor_name, action_text, activity_type, color)
        values (?, 'QuoteFlow', ?, 'QUOTE', 'blue')
        """,
        caseId,
        action);
  }

  private static String money(BigDecimal amount) {
    return amount == null ? "-" : "¥" + amount.toPlainString();
  }

  private static String defaultString(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }

  private static String nullableString(String value) {
    return value == null || value.isBlank() ? null : value;
  }

  private boolean canViewCosts(CurrentUser user) {
    return hasRole(user, "ADMIN", "SALES_MANAGER");
  }

  private void requireRole(CurrentUser user, String... roles) {
    if (hasRole(user, roles)) {
      return;
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Forbidden");
  }

  private boolean hasRole(CurrentUser user, String... roles) {
    String role = user == null ? null : user.roleCode();
    for (String allowed : roles) {
      if (allowed.equals(role)) {
        return true;
      }
    }
    return false;
  }

  record EstimateDetailDto(
      CaseBriefDto caseBrief,
      List<QuoteVersionDto> versions,
      QuoteVersionDto currentVersion,
      List<QuantityTierDto> quantityTiers,
      List<CostItemDto> costItems,
      List<QuoteDocumentDto> quoteDocuments,
      List<FeedbackDto> feedback) {}

  record CaseBriefDto(
      long caseId,
      String caseNo,
      String customerName,
      String productName,
      String productCategory,
      String status,
      Integer expectedQuantity,
      String expectedDeliveryDate) {}

  record QuoteVersionDto(
      long quoteVersionId,
      String versionNo,
      String status,
      String changedBy,
      String changeSummary,
      String createdAt) {}

  record GridTemplateDto(
      long templateVersionId,
      String templateName,
      String productType,
      String versionNo,
      String status,
      String visibility,
      Long ownerUserId,
      Long parentTemplateVersionId,
      String createdAt,
      String updatedAt) {}

  record GridTemplateDetailDto(
      GridTemplateDto template,
      List<GridTemplateSheetDto> sheets,
      List<GridTemplateOutputMappingDto> mappings) {}

  record GridTemplateSheetDto(
      long id,
      String sheetName,
      String sheetRole,
      List<GridTemplateRowDto> rows,
      List<GridTemplateColumnDto> columns,
      List<GridTemplateCellDto> cells) {}

  record GridTemplateRowDto(long id, String rowKey, int rowNo, String label) {}

  record GridTemplateColumnDto(
      long id,
      String columnKey,
      String columnRef,
      String label,
      String valueType,
      String sourceType,
      String sourceField) {}

  record GridTemplateCellDto(
      long id,
      String rowKey,
      String columnKey,
      String cellRef,
      String cellRole,
      String valueType,
      String defaultValue,
      String formulaText,
      boolean editable,
      boolean sensitive) {}

  record GridTemplateOutputMappingDto(
      long mappingId,
      long templateVersionId,
      String targetScope,
      String targetField,
      String sourceSheetName,
      String sourceCellRef,
      String valueType,
      boolean sensitive,
      int sortOrder) {}

  record GridWorkbookHeader(
      long id,
      long caseId,
      long quoteVersionId,
      long templateVersionId,
      String status,
      boolean readonly) {}

  record GridWorkbookDto(
      long id,
      long caseId,
      long quoteVersionId,
      long templateVersionId,
      String status,
      boolean readonly,
      List<GridSheetDto> sheets) {}

  record GridSheetDto(
      long id,
      String sheetName,
      String sheetRole,
      List<GridRowDto> rows,
      List<GridColumnDto> columns,
      List<GridCellDto> cells) {}

  record GridRowDto(String rowKey, int rowNo, String label) {}

  record GridColumnDto(String columnKey, String columnRef, String label, String valueType) {}

  record GridCellDto(
      long id,
      String rowKey,
      String columnKey,
      String cellRef,
      String cellRole,
      String valueType,
      String rawValue,
      String formulaText,
      String calculatedValue,
      String errorMessage,
      boolean editable,
      boolean sensitive,
      boolean overridden) {}

  record CreateQuoteVersionInput(Long sourceVersionId, String versionNo, String changeSummary) {}

  record RecalculateCostWorkbookInput(Long templateId) {}

  record SetQuantityTiersInput(List<Integer> quantities) {}

  record CreateGridWorkbookInput(Long templateVersionId) {}

  record UpdateGridCellsInput(List<GridCellUpdateInput> cells) {}

  record GridCellUpdateInput(String sheetName, String cellRef, String rawValue, String formulaText) {}

  record GridWorkbookRowMutationInput(String sheetName, String rowKey, String label) {}

  record UpdateGridTemplateInput(
      String templateName,
      String productType,
      String versionNo,
      String visibility,
      List<GridTemplateSheetUpdateInput> sheets,
      List<GridTemplateOutputMappingUpdateInput> mappings) {}

  record GridTemplateSheetUpdateInput(
      Long id,
      String sheetName,
      String sheetRole,
      List<GridTemplateRowUpdateInput> rows,
      List<GridTemplateColumnUpdateInput> columns,
      List<GridTemplateCellUpdateInput> cells) {}

  record GridTemplateRowUpdateInput(Long id, String rowKey, Integer rowNo, String label) {}

  record GridTemplateColumnUpdateInput(
      Long id,
      String columnKey,
      String columnRef,
      String label,
      String valueType,
      String sourceType,
      String sourceField) {}

  record GridTemplateCellUpdateInput(
      Long id,
      String rowKey,
      String columnKey,
      String cellRef,
      String cellRole,
      String valueType,
      String defaultValue,
      String formulaText,
      Boolean editable,
      Boolean sensitive) {}

  record GridTemplateOutputMappingUpdateInput(
      Long mappingId,
      String targetScope,
      String targetField,
      String sourceSheetName,
      String sourceCellRef,
      String valueType,
      Boolean sensitive) {}

  record SaveGridTemplateInput(String templateName, String productType) {}

  record GenerateGridQuoteDocumentInput(String sheetName) {}

  record QuantityTierDto(
      long quantityTierId, int quantity, BigDecimal unitPrice, BigDecimal amount, String previousDiffRate) {}

  record CostItemDto(long costItemId, String itemCategory, String vendorName, BigDecimal amount, String note) {}

  record QuoteDocumentDto(
      long quoteDocumentId,
      long caseId,
      Long quoteVersionId,
      String customerName,
      String productName,
      Integer quantity,
      BigDecimal unitPrice,
      BigDecimal totalAmount,
      String status,
      String confirmationToken,
      String remark) {}

  record QuoteDocumentDraftDto(
      Long id,
      long caseId,
      Long quoteVersionId,
      Long quoteDocumentId,
      String quoteNo,
      String status,
      String quoteDate,
      String validUntilText,
      String deliveryDateText,
      String deliveryPlaceText,
      String paymentTermsText,
      String taxNoteText,
      String displayProductName,
      String bodySpecText,
      String backingSpecText,
      String assemblyMethodText,
      String remarks,
      List<QuoteLineDto> lines,
      QuoteRecipientDto recipient,
      List<QuoteSendHistoryDto> sendHistory) {}

  record QuoteLineDto(
      Long id,
      Long sourceSheetId,
      Boolean enabled,
      String spec,
      Integer quantity,
      BigDecimal unitPrice,
      BigDecimal amount) {}

  record QuoteRecipientDto(String name, String email, String department) {}

  record QuoteSendHistoryDto(
      Long id,
      String sentAt,
      String recipientName,
      String recipientEmail,
      String attachmentType,
      String sentBy,
      String sendMethod) {}

  record SendQuoteInput(String attachmentType, String recipientName, String recipientEmail) {}

  record FeedbackDto(long feedbackId, String decision, String comment, String registeredAt) {}

  record QuoteFeedbackInput(Long caseId, Long quoteDocumentId, String decision, String comment) {}

  record CostTemplateDto(
      long id,
      String name,
      String productType,
      boolean isDefault,
      String status) {}

  record CaseCostWorkbookDto(
      long id,
      long caseId,
      long templateId,
      String status,
      List<CostSheetDto> sheets) {}

  record CostSheetDto(
      long id,
      String sheetName,
      int quantity,
      String status,
      boolean recommended,
      CostSheetSummaryDto summary,
      List<CostRowDto> rows,
      List<String> packaging,
      List<String> patternBreakdown,
      CalculationCheckDto calculationCheck) {}

  record CostSheetSummaryDto(
      BigDecimal unitPrice,
      BigDecimal salesTotal,
      BigDecimal costTotal,
      BigDecimal costUnit,
      BigDecimal marginRate) {}

  record CostRowDto(
      long id,
      Long partId,
      String part,
      Long materialId,
      String material,
      String size,
      String printColor,
      Long processId,
      String process,
      Long supplierId,
      String supplier,
      Long supplierPriceId,
      BigDecimal orderQuantity,
      BigDecimal unitCost,
      BigDecimal amount,
      String note) {}

  record CalculationCheckDto(String status, String message) {}

  record ParseCostWorkbookInput(Long templateId) {}

  record ExportCostWorkbookInput(Long sheetId) {}

  record CopyCostSheetInput(Long sourceSheetId) {}

  record UpdateCostCellInput(String field, Object value) {}

  record GenerateQuoteDocumentInput(Long caseId, Long sheetId) {}

  record QuoteDocumentPdfData(
      long quoteDocumentId,
      long caseId,
      String customerName,
      String productName,
      Integer quantity,
      BigDecimal unitPrice,
      BigDecimal totalAmount,
      String deliveryDate,
      String paymentTerms,
      String remark) {}

  record FinalEstimateDto(
      long finalEstimateId,
      long caseId,
      String caseNo,
      String customerName,
      String productName,
      String productionRoute,
      String shippingScheduledDate,
      String status,
      int finalQuantity,
      BigDecimal unitPrice,
      BigDecimal subtotalAmount,
      BigDecimal taxAmount,
      BigDecimal totalAmount,
      String remark) {}

  record FinalFeedbackInput(Long finalEstimateId, Long caseId, String decision, String comment) {}

  record FinalQuotePdfData(
      long finalEstimateId,
      long caseId,
      String caseNo,
      String customerName,
      String productName,
      int finalQuantity,
      BigDecimal unitPrice,
      BigDecimal subtotalAmount,
      BigDecimal taxAmount,
      BigDecimal totalAmount,
      String shippingScheduledDate,
      String deliveryDestination,
      String paymentTerms,
      String remark) {}

  record BusinessFileDto(
      long id,
      String bizType,
      String bizId,
      Long caseId,
      String fileType,
      String fileName,
      String fileUrl,
      Long fileSize,
      String mimeType,
      String storageProvider,
      String storageKey,
      Long uploadedBy,
      String uploadedAt,
      String remark) {}
}
