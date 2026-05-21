package com.drcoffee.tcperp.production.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import com.fasterxml.jackson.annotation.JsonInclude;
import java.math.BigDecimal;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Locale;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/production/v1/production-delivery-packages")
class ProductionDeliveryPackageController {
  private static final Set<String> OVERSEAS_DESTINATIONS = Set.of("IN_HOUSE_FACTORY", "SALES_OFFICE");
  private static final Set<String> OUTSOURCED_DESTINATIONS =
      Set.of("IN_HOUSE_FACTORY", "SALES_OFFICE", "FINAL_CUSTOMER");
  private static final Set<String> IN_HOUSE_DESTINATIONS = Set.of("SALES_OFFICE");
  private static final Set<String> REPRINT_SOURCE_STATUSES =
      Set.of(
          "PRODUCTION_COMPLETED",
          "SHIPPED",
          "RECEIVED",
          "WAITING_FINAL_ESTIMATE",
          "FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK",
          "CUSTOMER_ORDER_NOT_RECEIVED",
          "SALES_DATA_NOT_IMPORTED",
          "WAITING_PURCHASE_POSTING",
          "POSTED",
          "COMPLETED");
  private static final String REPRINT_TYPE_FULL = "FULL";
  private static final String REPRINT_TYPE_PARTIAL = "PARTIAL";
  private static final String REPRINT_EXCLUDED_REASON = "部分再版対象外";
  private static final String CARRIED_OVER_LOCKED = "CARRIED_OVER_LOCKED";
  private static final String OUTPUT_TARGET_IN_HOUSE_FACTORY = "IN_HOUSE_FACTORY";
  private static final String OUTPUT_TARGET_THIRD_PARTY = "THIRD_PARTY";

  private final JdbcTemplate jdbcTemplate;

  ProductionDeliveryPackageController(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @GetMapping("/by-case/{caseId}")
  ProductionDeliveryPackageDto byCase(@PathVariable("caseId") long caseId) {
    long packageId = currentPackageId(caseId);
    return aggregate(packageId);
  }

  @PostMapping("/reprints/from-case/{sourceCaseId}")
  @Transactional
  ReprintCaseDto createReprintCase(
      @PathVariable("sourceCaseId") long sourceCaseId,
      @RequestBody(required = false) ReprintCaseInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    SourceCase source = sourceCase(sourceCaseId);
    if (!REPRINT_SOURCE_STATUSES.contains(source.status())) {
      throw business(HttpStatus.BAD_REQUEST, "REPRINT_SOURCE_NOT_READY", "完成後の案件のみ再版作成できます。");
    }
    long sourcePackageId = currentPackageId(sourceCaseId);
    Set<Long> selectedSourceSkuIds = selectedReprintSkuIds(sourcePackageId, input);
    Long salesUserId = resolveReprintSalesUserId(input, user);
    long rootCaseId = source.reprintRootCaseId() == null ? source.caseId() : source.reprintRootCaseId();
    String rootCaseNo = rootCaseNo(rootCaseId);
    int reprintNo = nextReprintNo(rootCaseId);
    String caseNo = uniqueReprintCaseNo(rootCaseNo, reprintNo);
    long newCaseId = nextCaseId();
    jdbcTemplate.update(
        """
        insert into core_cases
          (case_id, case_no, customer_id, customer_name, customer_contact_id, sales_user_id,
           product_id, spec_template_id,
           case_type, source_case_id, reprint_root_case_id, reprint_no,
           status, quote_status, quote_round_no, product_name, product_category,
           expected_quantity, actual_quantity, expected_quantity_candidates, style_count,
           expected_delivery_date, expected_delivery_start_date, expected_delivery_end_date, sales_group)
        values (?, ?, ?, ?, ?, ?, ?, ?, 'REPRINT', ?, ?, ?, 'WAITING_PLATE_RELEASE', ?, ?,
                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        newCaseId,
        caseNo,
        source.customerId(),
        source.customerName(),
        source.customerContactId(),
        salesUserId,
        source.productId(),
        source.specTemplateId(),
        source.caseId(),
        rootCaseId,
        reprintNo,
        defaultString(source.quoteStatus(), "FINAL_QUOTE_IN_PROGRESS"),
        source.quoteRoundNo(),
        source.productName(),
        source.productCategory(),
        source.expectedQuantity(),
        source.actualQuantity(),
        source.expectedQuantityCandidates(),
        source.styleCount(),
        source.expectedDeliveryDate(),
        source.expectedDeliveryStartDate(),
        source.expectedDeliveryEndDate(),
        source.salesGroup());
    Long actorUserId = user == null ? salesUserId : user.userId();
    appendCaseHistory(newCaseId, actorUserId, "再版案件作成", "case", String.valueOf(source.caseId()),
        "再版元案件: " + source.caseNo());
    copyLatestQuoteInstruction(source.caseId(), newCaseId, salesUserId);
    long newPackageId = copyProductionPackage(sourcePackageId, newCaseId, selectedSourceSkuIds);
    return reprintCase(newCaseId, newPackageId);
  }

  @PostMapping("/{packageId}/initialize-skus")
  ProductionDeliveryPackageDto initializeSkus(@PathVariable("packageId") long packageId) {
    PackageIdentity identity = packageIdentity(packageId);
    initializeSkuItems(packageId, identity.sourceProofRequestId());
    return aggregate(packageId);
  }

  @PutMapping("/{packageId}")
  ProductionDeliveryPackageDto updatePackage(
      @PathVariable("packageId") long packageId, @RequestBody UpdatePackageInput input) {
    PackageIdentity identity = packageIdentity(packageId);
    if (input.customerOrderNo() != null) {
      saveCustomerOrderNo(identity.caseId(), input.customerOrderNo());
    }
    jdbcTemplate.update(
        """
	        update production_delivery_packages
	        set label_title = ?, production_note = ?, delivery_note = ?, delivery_address_text = ?,
	            release_type = ?, contact_filled_date = ?, manufacturing_owner = ?,
	            color_print_instruction = ?, contact_remark = ?, bundle_count = ?,
	            carton_inner_count = ?, delivery_note_type = ?, custom_carton_label_required = ?,
	            packing_instruction = ?, type_detail_text = ?
	        where production_delivery_package_id = ?
	        """,
	        input.labelTitle(),
	        input.productionNote(),
	        input.deliveryNote(),
	        input.deliveryAddressText(),
        defaultString(input.releaseType(), "NEW"),
        sqlDate(input.contactFilledDate()),
        input.manufacturingOwner(),
        input.colorPrintInstruction(),
        input.contactRemark(),
        input.bundleCount(),
        input.cartonInnerCount(),
        defaultString(input.deliveryNoteType(), "TEMPORARY"),
        Boolean.TRUE.equals(input.customCartonLabelRequired()),
        input.packingInstruction(),
	        input.typeDetailText(),
	        packageId);
	    return aggregate(packageId);
	  }

	  @GetMapping("/{packageId}/outputs")
	  ProductionPackageOutputDto packageOutput(
	      @PathVariable("packageId") long packageId,
	      @RequestParam(value = "target", defaultValue = OUTPUT_TARGET_THIRD_PARTY) String target) {
	    PackageIdentity identity = packageIdentity(packageId);
	    initializePackageChildren(identity);
	    identity = packageIdentity(packageId);
	    String normalizedTarget = outputTarget(target);
	    boolean showPrice = OUTPUT_TARGET_IN_HOUSE_FACTORY.equals(normalizedTarget);
	    BigDecimal manufacturingUnitPrice = showPrice ? manufacturingUnitPrice(identity.caseId()) : null;
	    List<ProductionPackageOutputItemDto> items =
	        skuItems(packageId).stream()
	            .filter(item -> !item.excludedFromProduction())
	            .map(item -> outputItem(item, showPrice, manufacturingUnitPrice))
	            .toList();
	    return new ProductionPackageOutputDto(
	        normalizedTarget,
	        outputTargetLabel(normalizedTarget),
	        showPrice,
	        defaultString(identity.labelTitle(), identity.productName()),
	        identity.caseNo(),
	        identity.customerName(),
	        identity.productName(),
	        route(packageId).factoryName(),
	        items);
	  }

  @PostMapping("/{packageId}/status")
  ProductionDeliveryPackageDto updatePackageStatus(
      @PathVariable("packageId") long packageId, @RequestBody UpdatePackageStatusInput input) {
    PackageIdentity identity = packageIdentity(packageId);
    String nextStatus = defaultString(input.status(), "PRODUCTION_IN_PROGRESS");
    jdbcTemplate.update(
        "update production_delivery_packages set package_status = ? where production_delivery_package_id = ?",
        nextStatus,
        packageId);
    jdbcTemplate.update(
        "update core_cases set status = ?, updated_at = current_timestamp where case_id = ?",
        nextStatus,
        identity.caseId());
    return aggregate(packageId);
  }

  @PostMapping("/{packageId}/delivery-document-confirmations")
	  ProductionDeliveryPackageDto confirmDeliveryDocument(
	      @PathVariable("packageId") long packageId,
	      @RequestBody DeliveryDocumentConfirmationInput input,
      CurrentUser user) {
    requirePackage(packageId);
    String documentKey = defaultString(input.documentKey(), input.documentKind());
    String documentKind = defaultString(input.documentKind(), "sample");
    jdbcTemplate.update(
        """
        insert into production_delivery_document_confirmations
          (package_id, document_key, document_kind, delivery_address_id, document_title,
           delivery_date, confirmed_at, confirmed_by, status)
        values (?, ?, ?, ?, ?, ?, current_timestamp, ?, 'CONFIRMED')
        on duplicate key update
          document_kind = values(document_kind),
          delivery_address_id = values(delivery_address_id),
          document_title = values(document_title),
          delivery_date = values(delivery_date),
          confirmed_at = current_timestamp,
          confirmed_by = values(confirmed_by),
          status = 'CONFIRMED',
          updated_at = current_timestamp
        """,
        packageId,
        documentKey,
        documentKind,
        input.deliveryAddressId(),
        input.documentTitle(),
        sqlDate(input.deliveryDate()),
        user == null ? null : user.userId());
	    return aggregate(packageId);
	  }

	  @PutMapping("/{packageId}/plate-release-print-items")
	  ProductionDeliveryPackageDto savePlateReleasePrintItems(
	      @PathVariable("packageId") long packageId,
	      @RequestBody PlateReleasePrintItemsInput input) {
	    requirePackage(packageId);
	    if (input.items() != null) {
	      for (PlateReleasePrintItemInput item : input.items()) {
	        savePlateReleasePrintItem(packageId, item);
	      }
	    }
	    return aggregate(packageId);
	  }

  private SourceCase sourceCase(long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select c.case_id, c.case_no, c.customer_id, c.customer_name, c.customer_contact_id,
               c.sales_user_id, c.status, c.quote_status, c.quote_round_no,
               c.product_id, c.spec_template_id,
               c.product_name, c.product_category, c.expected_quantity, c.actual_quantity,
               c.expected_quantity_candidates, c.style_count, c.expected_delivery_date,
               c.expected_delivery_start_date, c.expected_delivery_end_date, c.sales_group,
               c.reprint_root_case_id
        from core_cases c
        where c.case_id = ?
        """,
        (rs, rowNum) ->
            new SourceCase(
                rs.getLong("case_id"),
                rs.getString("case_no"),
                rs.getObject("customer_id", Long.class),
                rs.getString("customer_name"),
                rs.getObject("customer_contact_id", Long.class),
                rs.getObject("sales_user_id", Long.class),
                rs.getString("status"),
                rs.getString("quote_status"),
                rs.getObject("quote_round_no", Integer.class),
                rs.getObject("product_id", Long.class),
                rs.getObject("spec_template_id", Long.class),
                rs.getString("product_name"),
                rs.getString("product_category"),
                rs.getObject("expected_quantity", Integer.class),
                rs.getObject("actual_quantity", Integer.class),
                rs.getString("expected_quantity_candidates"),
                rs.getObject("style_count", Integer.class),
                rs.getDate("expected_delivery_date"),
                rs.getDate("expected_delivery_start_date"),
                rs.getDate("expected_delivery_end_date"),
                rs.getString("sales_group"),
                rs.getObject("reprint_root_case_id", Long.class)),
        caseId);
  }

  private Set<Long> selectedReprintSkuIds(long sourcePackageId, ReprintCaseInput input) {
    List<SourceSkuSelectionRow> sourceRows =
        jdbcTemplate.query(
            """
            select production_sku_item_id, excluded_from_production
            from production_sku_items
            where package_id = ?
            order by sort_order, production_sku_item_id
            """,
            (rs, rowNum) ->
                new SourceSkuSelectionRow(
                    rs.getLong("production_sku_item_id"),
                    rs.getBoolean("excluded_from_production")),
            sourcePackageId);
    Set<Long> activeSourceSkuIds = new LinkedHashSet<>();
    for (SourceSkuSelectionRow row : sourceRows) {
      if (!row.excludedFromProduction()) {
        activeSourceSkuIds.add(row.skuItemId());
      }
    }

    String reprintType = normalizeReprintType(input == null ? null : input.reprintType());
    if (REPRINT_TYPE_FULL.equals(reprintType)) {
      return activeSourceSkuIds;
    }

    List<Long> selectedSkuItemIds = input == null ? List.of() : defaultList(input.selectedSkuItemIds());
    if (selectedSkuItemIds.isEmpty()) {
      throw business(HttpStatus.BAD_REQUEST, "REPRINT_SKU_REQUIRED", "部分再版では対象柄を1件以上選択してください。");
    }
    Set<Long> selected = new LinkedHashSet<>();
    for (Long skuItemId : selectedSkuItemIds) {
      if (skuItemId == null || !activeSourceSkuIds.contains(skuItemId)) {
        throw business(HttpStatus.BAD_REQUEST, "REPRINT_SKU_NOT_IN_SOURCE", "選択された柄が再版元の生産対象に含まれていません。");
      }
      selected.add(skuItemId);
    }
    return selected;
  }

  private String normalizeReprintType(String value) {
    String normalized = defaultString(value, REPRINT_TYPE_FULL).trim().toUpperCase(Locale.ROOT);
    if (REPRINT_TYPE_FULL.equals(normalized) || REPRINT_TYPE_PARTIAL.equals(normalized)) {
      return normalized;
    }
    throw business(HttpStatus.BAD_REQUEST, "INVALID_REPRINT_TYPE", "再版区分が正しくありません。");
  }

  private Long resolveReprintSalesUserId(ReprintCaseInput input, CurrentUser user) {
    Long requestedSalesUserId = input == null ? null : input.salesUserId();
    String role = user == null ? null : user.roleCode();
    Long salesUserId;
    if ("ADMIN".equals(role)) {
      if (requestedSalesUserId == null) {
        throw business(HttpStatus.BAD_REQUEST, "REPRINT_SALES_USER_REQUIRED", "営業担当を選択してください。");
      }
      salesUserId = requestedSalesUserId;
    } else if ("SALES_MANAGER".equals(role)) {
      salesUserId = requestedSalesUserId == null ? user.userId() : requestedSalesUserId;
    } else {
      salesUserId = user == null ? null : user.userId();
      if (requestedSalesUserId != null && !requestedSalesUserId.equals(salesUserId)) {
        throw business(HttpStatus.FORBIDDEN, "REPRINT_SALES_USER_FORBIDDEN", "他の営業担当は指定できません。");
      }
    }
    if (salesUserId == null) {
      throw business(HttpStatus.BAD_REQUEST, "REPRINT_SALES_USER_REQUIRED", "営業担当を選択してください。");
    }
    validateReprintSalesUser(salesUserId);
    return salesUserId;
  }

  private void validateReprintSalesUser(long salesUserId) {
    long count =
        count(
            """
            select count(*)
            from platform_users
            where user_id = ?
              and status = 'ACTIVE'
              and role_code in ('SALES', 'SALES_MANAGER')
            """,
            salesUserId);
    if (count == 0) {
      throw business(HttpStatus.BAD_REQUEST, "REPRINT_SALES_USER_INVALID", "有効な営業担当を選択してください。");
    }
  }

  private String rootCaseNo(long rootCaseId) {
    String caseNo = firstString("select case_no from core_cases where case_id = ?", rootCaseId);
    if (!hasText(caseNo)) {
      throw business(HttpStatus.BAD_REQUEST, "REPRINT_ROOT_NOT_FOUND", "再版元案件が見つかりません。");
    }
    return caseNo;
  }

  private int nextReprintNo(long rootCaseId) {
    Integer value =
        jdbcTemplate.queryForObject(
            "select coalesce(max(reprint_no), 0) + 1 from core_cases where reprint_root_case_id = ?",
            Integer.class,
            rootCaseId);
    return value == null ? 1 : value;
  }

  private String uniqueReprintCaseNo(String rootCaseNo, int startNo) {
    int number = startNo;
    String candidate = rootCaseNo + "-R" + number;
    while (count("select count(*) from core_cases where case_no = ?", candidate) > 0) {
      number++;
      candidate = rootCaseNo + "-R" + number;
    }
    return candidate;
  }

  private long nextCaseId() {
    return jdbcTemplate.queryForObject("select coalesce(max(case_id), 1000) + 1 from core_cases", Long.class);
  }

  private void appendCaseHistory(
      long caseId, Long actorUserId, String reason, String relatedDocumentType, String relatedDocumentId, String remark) {
    long historyId =
        jdbcTemplate.queryForObject(
            "select coalesce(max(history_id), 0) + 1 from core_case_status_history", Long.class);
    jdbcTemplate.update(
        """
        insert into core_case_status_history
          (history_id, case_id, actor_user_id, from_status, to_status, reason,
           related_document_type, related_document_id, remark)
        values (?, ?, ?, null, 'WAITING_PLATE_RELEASE', ?, ?, ?, ?)
        """,
        historyId,
        caseId,
        actorUserId,
        reason,
        relatedDocumentType,
        relatedDocumentId,
        remark);
  }

  private void copyLatestQuoteInstruction(long sourceCaseId, long newCaseId, Long salesUserId) {
    jdbcTemplate.update(
        """
        insert into quote_instructions (case_id, requested_by, product_name, expected_quantity, remark)
        select ?, ?, product_name, expected_quantity,
               concat('再版元案件ID: ', ?, case when remark is null or remark = '' then '' else concat(' / ', remark) end)
        from quote_instructions
        where case_id = ?
        order by quote_instruction_id desc
        limit 1
        """,
        newCaseId,
        salesUserId,
        sourceCaseId,
        sourceCaseId);
  }

  private long copyProductionPackage(long sourcePackageId, long newCaseId, Set<Long> selectedSourceSkuIds) {
    long newPackageId = copyPackageHeader(sourcePackageId, newCaseId);
    copySpecification(sourcePackageId, newPackageId);
    copyRoute(sourcePackageId, newPackageId);
    Map<Long, Long> skuMap = copySkuItems(sourcePackageId, newPackageId, selectedSourceSkuIds);
    Map<Long, Long> addressMap = copyDeliveryAddresses(sourcePackageId, newPackageId);
    Map<Long, Long> planMap = copyDeliveryPlans(sourcePackageId, newPackageId, addressMap);
    copyDeliveryPlanItems(sourcePackageId, skuMap, planMap, selectedSourceSkuIds);
    copyOverviewKeys(sourcePackageId, newPackageId);
    copyDetailItems(sourcePackageId, newPackageId);
    copyCustomerRequirements(sourcePackageId, newPackageId, newCaseId);
	    copySuppliedMaterials(sourcePackageId, newPackageId);
	    copyInspectionPlan(sourcePackageId, newPackageId);
	    copyDeliveryDocumentConfirmations(sourcePackageId, newPackageId, addressMap);
	    copyPlateReleasePrintItems(sourcePackageId, newPackageId, newCaseId);
	    return newPackageId;
	  }

  private long copyPackageHeader(long sourcePackageId, long newCaseId) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                    insert into production_delivery_packages
                      (case_id, source_proof_request_id, spec_template_id, package_status, label_title, production_note, delivery_note,
                       active_marker, created_by, delivery_address_text, release_type, contact_filled_date,
                       manufacturing_owner, color_print_instruction, contact_remark, bundle_count,
                       carton_inner_count, delivery_note_type, custom_carton_label_required,
                       packing_instruction, type_detail_text)
                    select ?, source_proof_request_id, spec_template_id, 'DRAFT', label_title, production_note, delivery_note,
                           'CURRENT', created_by, delivery_address_text, 'REPRINT', current_date,
	                         manufacturing_owner, color_print_instruction, contact_remark, bundle_count,
	                         carton_inner_count, delivery_note_type, custom_carton_label_required,
                         packing_instruction, type_detail_text
                  from production_delivery_packages
                  where production_delivery_package_id = ?
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, newCaseId);
          statement.setLong(2, sourcePackageId);
          return statement;
        },
        keyHolder);
    return generatedId(keyHolder, "production_delivery_package_id");
  }

  private void copySpecification(long sourcePackageId, long newPackageId) {
    jdbcTemplate.update(
        """
        insert into production_product_specifications
          (package_id, source_quote_version_id, source_proof_request_id, spec_template_id, product_type, pattern_count,
           size_spec, material, print_method, packing_method, supplied_materials, manufacturing_notes, final_spec_note)
        select ?, null, source_proof_request_id, spec_template_id, product_type, pattern_count,
               size_spec, material, print_method, packing_method, supplied_materials, manufacturing_notes, final_spec_note
        from production_product_specifications
        where package_id = ?
        """,
        newPackageId,
        sourcePackageId);
  }

  private void copyRoute(long sourcePackageId, long newPackageId) {
    jdbcTemplate.update(
        """
        insert into production_routes
          (package_id, production_route_type, factory_id, factory_name, production_responsibility_type,
           shipment_destination_type, quotation_required, invoice_required, import_export_fee_required,
           material_supply_required, assembly_required, production_note)
        select ?, production_route_type, factory_id, factory_name, production_responsibility_type,
               shipment_destination_type, quotation_required, invoice_required, import_export_fee_required,
               material_supply_required, assembly_required, production_note
        from production_routes
        where package_id = ?
        """,
        newPackageId,
        sourcePackageId);
  }

  private Map<Long, Long> copySkuItems(long sourcePackageId, long newPackageId, Set<Long> selectedSourceSkuIds) {
    List<SkuCopyRow> rows =
        jdbcTemplate.query(
            """
            select production_sku_item_id, source_sample_item_id, source_feedback_item_id, source_design_file_id,
                   proof_sample_attempt_count, proof_produced_quantity,
	                   sort_order, sku_code, jan_code, price_label_code, character_name, pattern_name,
	                   product_name, mass_production_quantity, sample_tcp_quantity, sample_movic_quantity,
                   sample_licensor_quantity, extra_quantity, manufacturing_total_quantity,
                   manufacturing_total_override_reason, carton_packing_quantity, carton_label_name,
                   is_added_after_proof, added_reason, excluded_from_production, excluded_reason, remark
            from production_sku_items
            where package_id = ?
            order by sort_order, production_sku_item_id
            """,
            (rs, rowNum) ->
                new SkuCopyRow(
                    rs.getLong("production_sku_item_id"),
                    rs.getObject("source_sample_item_id", Long.class),
                    rs.getObject("source_feedback_item_id", Long.class),
                    rs.getObject("source_design_file_id", Long.class),
                    rs.getObject("proof_sample_attempt_count", Integer.class),
                    rs.getObject("proof_produced_quantity", Integer.class),
                    rs.getInt("sort_order"),
                    rs.getString("sku_code"),
                    rs.getString("jan_code"),
	                    rs.getString("price_label_code"),
	                    rs.getString("character_name"),
                    rs.getString("pattern_name"),
                    rs.getString("product_name"),
                    rs.getObject("mass_production_quantity", Integer.class),
                    rs.getObject("sample_tcp_quantity", Integer.class),
                    rs.getObject("sample_movic_quantity", Integer.class),
                    rs.getObject("sample_licensor_quantity", Integer.class),
                    rs.getObject("extra_quantity", Integer.class),
                    rs.getObject("manufacturing_total_quantity", Integer.class),
                    rs.getString("manufacturing_total_override_reason"),
                    rs.getObject("carton_packing_quantity", Integer.class),
                    rs.getString("carton_label_name"),
                    rs.getBoolean("is_added_after_proof"),
                    rs.getString("added_reason"),
                    rs.getBoolean("excluded_from_production"),
                    rs.getString("excluded_reason"),
                    rs.getString("remark")),
            sourcePackageId);
    Map<Long, Long> idMap = new HashMap<>();
    for (SkuCopyRow row : rows) {
      boolean selectedForProduction = selectedSourceSkuIds.contains(row.skuItemId());
      boolean excludedFromProduction = !selectedForProduction;
      String excludedReason = excludedFromProduction ? defaultString(row.excludedReason(), REPRINT_EXCLUDED_REASON) : row.excludedReason();
      KeyHolder keyHolder = new GeneratedKeyHolder();
      jdbcTemplate.update(
          connection -> {
            var statement =
                connection.prepareStatement(
                    """
	                    insert into production_sku_items
	                      (package_id, source_sample_item_id, source_feedback_item_id, source_design_file_id,
	                       proof_sample_attempt_count, proof_produced_quantity,
	                       sort_order, sku_code, jan_code, price_label_code, character_name, pattern_name,
	                       product_name, mass_production_quantity, sample_tcp_quantity, sample_movic_quantity,
	                       sample_licensor_quantity, extra_quantity, manufacturing_total_quantity,
	                       manufacturing_total_override_reason, carton_packing_quantity, carton_label_name,
	                       is_added_after_proof, added_reason, excluded_from_production, excluded_reason, remark)
	                    values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	                    """,
	                    Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, newPackageId);
            statement.setObject(2, row.sourceSampleItemId());
            statement.setObject(3, row.sourceFeedbackItemId());
            statement.setObject(4, row.sourceDesignFileId());
            statement.setObject(5, row.proofSampleAttemptCount());
            statement.setObject(6, row.proofProducedQuantity());
	            statement.setInt(7, row.sortOrder());
	            statement.setString(8, row.skuCode());
	            statement.setString(9, row.janCode());
	            statement.setString(10, row.priceLabelCode());
	            statement.setString(11, row.characterName());
	            statement.setString(12, row.patternName());
	            statement.setString(13, row.productName());
	            statement.setObject(14, row.massProductionQuantity());
	            statement.setObject(15, row.sampleTcpQuantity());
	            statement.setObject(16, row.sampleMovicQuantity());
	            statement.setObject(17, row.sampleLicensorQuantity());
	            statement.setObject(18, row.extraQuantity());
	            statement.setObject(19, row.manufacturingTotalQuantity());
	            statement.setString(20, row.manufacturingTotalOverrideReason());
	            statement.setObject(21, row.cartonPackingQuantity());
	            statement.setString(22, row.cartonLabelName());
	            statement.setBoolean(23, row.addedAfterProof());
	            statement.setString(24, row.addedReason());
	            statement.setBoolean(25, excludedFromProduction);
	            statement.setString(26, excludedReason);
	            statement.setString(27, row.remark());
            return statement;
          },
          keyHolder);
      idMap.put(row.skuItemId(), generatedId(keyHolder, "production_sku_item_id"));
    }
    return idMap;
  }

  private Map<Long, Long> copyDeliveryAddresses(long sourcePackageId, long newPackageId) {
    List<DeliveryAddressCopyRow> rows =
        jdbcTemplate.query(
            """
            select production_delivery_address_id, customer_address_id, address_type, recipient_company, recipient_department,
                   recipient_name, postal_code, address, phone, delivery_start_date, delivery_end_date,
                   delivery_quantity, source_stock_movement_id, desired_delivery_date, remark
            from production_delivery_addresses
            where package_id = ?
            order by production_delivery_address_id
            """,
            (rs, rowNum) ->
                new DeliveryAddressCopyRow(
                    rs.getLong("production_delivery_address_id"),
                    rs.getObject("customer_address_id", Long.class),
                    rs.getString("address_type"),
                    rs.getString("recipient_company"),
                    rs.getString("recipient_department"),
                    rs.getString("recipient_name"),
                    rs.getString("postal_code"),
                    rs.getString("address"),
                    rs.getString("phone"),
                    rs.getDate("delivery_start_date"),
                    rs.getDate("delivery_end_date"),
                    rs.getObject("delivery_quantity", Integer.class),
                    rs.getObject("source_stock_movement_id", Long.class),
                    rs.getDate("desired_delivery_date"),
                    rs.getString("remark")),
            sourcePackageId);
    Map<Long, Long> idMap = new HashMap<>();
    for (DeliveryAddressCopyRow row : rows) {
      KeyHolder keyHolder = new GeneratedKeyHolder();
      jdbcTemplate.update(
          connection -> {
            var statement =
                connection.prepareStatement(
                    """
                    insert into production_delivery_addresses
                      (package_id, customer_address_id, address_type, recipient_company, recipient_department, recipient_name,
                       postal_code, address, phone, delivery_start_date, delivery_end_date, delivery_quantity,
                       source_stock_movement_id, desired_delivery_date, remark)
                    values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, newPackageId);
            statement.setObject(2, row.customerAddressId());
            statement.setString(3, row.addressType());
            statement.setString(4, row.recipientCompany());
            statement.setString(5, row.recipientDepartment());
            statement.setString(6, row.recipientName());
            statement.setString(7, row.postalCode());
            statement.setString(8, row.address());
            statement.setString(9, row.phone());
            statement.setDate(10, row.deliveryStartDate());
            statement.setDate(11, row.deliveryEndDate());
            statement.setObject(12, row.deliveryQuantity());
            statement.setObject(13, row.sourceStockMovementId());
            statement.setDate(14, row.desiredDeliveryDate());
            statement.setString(15, row.remark());
            return statement;
          },
          keyHolder);
      idMap.put(row.addressId(), generatedId(keyHolder, "production_delivery_address_id"));
    }
    return idMap;
  }

  private Map<Long, Long> copyDeliveryPlans(
      long sourcePackageId, long newPackageId, Map<Long, Long> addressMap) {
    List<DeliveryPlanCopyRow> rows =
        jdbcTemplate.query(
            """
            select production_delivery_plan_id, delivery_type, delivery_address_id, desired_delivery_date,
                   planned_ship_date, planned_arrival_date, inspection_override_enabled,
                   inspection_type, inspection_site, status, remark
            from production_delivery_plans
            where package_id = ?
            order by production_delivery_plan_id
            """,
            (rs, rowNum) ->
                new DeliveryPlanCopyRow(
                    rs.getLong("production_delivery_plan_id"),
                    rs.getString("delivery_type"),
                    rs.getObject("delivery_address_id", Long.class),
                    rs.getDate("desired_delivery_date"),
                    rs.getDate("planned_ship_date"),
                    rs.getDate("planned_arrival_date"),
                    rs.getBoolean("inspection_override_enabled"),
                    rs.getString("inspection_type"),
                    rs.getString("inspection_site"),
                    rs.getString("status"),
                    rs.getString("remark")),
            sourcePackageId);
    Map<Long, Long> idMap = new HashMap<>();
    for (DeliveryPlanCopyRow row : rows) {
      KeyHolder keyHolder = new GeneratedKeyHolder();
      Long newAddressId = row.deliveryAddressId() == null ? null : addressMap.get(row.deliveryAddressId());
      jdbcTemplate.update(
          connection -> {
            var statement =
                connection.prepareStatement(
                    """
                    insert into production_delivery_plans
                      (package_id, delivery_type, delivery_address_id, desired_delivery_date,
                       planned_ship_date, planned_arrival_date, inspection_override_enabled,
                       inspection_type, inspection_site, status, remark)
                    values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, newPackageId);
            statement.setString(2, row.deliveryType());
            statement.setObject(3, newAddressId);
            statement.setDate(4, row.desiredDeliveryDate());
            statement.setDate(5, row.plannedShipDate());
            statement.setDate(6, row.plannedArrivalDate());
            statement.setBoolean(7, row.inspectionOverrideEnabled());
            statement.setString(8, row.inspectionType());
            statement.setString(9, row.inspectionSite());
            statement.setString(10, defaultString(row.status(), "PLANNED"));
            statement.setString(11, row.remark());
            return statement;
          },
          keyHolder);
      idMap.put(row.deliveryPlanId(), generatedId(keyHolder, "production_delivery_plan_id"));
    }
    return idMap;
  }

  private void copyDeliveryPlanItems(
      long sourcePackageId, Map<Long, Long> skuMap, Map<Long, Long> planMap, Set<Long> selectedSourceSkuIds) {
    jdbcTemplate
        .query(
            """
            select i.delivery_plan_id, i.sku_item_id, i.quantity, i.carton_count, i.carton_no_from,
                   i.carton_no_to, i.label_required, i.over_quantity_confirmed,
                   i.over_quantity_reason, i.remark
            from production_delivery_plan_items i
            join production_delivery_plans p on p.production_delivery_plan_id = i.delivery_plan_id
            where p.package_id = ?
            order by i.production_delivery_plan_item_id
            """,
            (rs, rowNum) ->
                new DeliveryPlanItemCopyRow(
                    rs.getLong("delivery_plan_id"),
                    rs.getLong("sku_item_id"),
                    rs.getInt("quantity"),
                    rs.getObject("carton_count", Integer.class),
                    rs.getObject("carton_no_from", Integer.class),
                    rs.getObject("carton_no_to", Integer.class),
                    rs.getBoolean("label_required"),
                    rs.getBoolean("over_quantity_confirmed"),
                    rs.getString("over_quantity_reason"),
                    rs.getString("remark")),
            sourcePackageId)
        .forEach(
            row -> {
              Long newPlanId = planMap.get(row.deliveryPlanId());
              Long newSkuId = skuMap.get(row.skuItemId());
              if (newPlanId == null || newSkuId == null || !selectedSourceSkuIds.contains(row.skuItemId())) {
                return;
              }
              jdbcTemplate.update(
                  """
                  insert into production_delivery_plan_items
                    (delivery_plan_id, sku_item_id, quantity, carton_count, carton_no_from, carton_no_to,
                     label_required, over_quantity_confirmed, over_quantity_reason, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  newPlanId,
                  newSkuId,
                  row.quantity(),
                  row.cartonCount(),
                  row.cartonNoFrom(),
                  row.cartonNoTo(),
                  row.labelRequired(),
                  row.overQuantityConfirmed(),
                  row.overQuantityReason(),
                  row.remark());
            });
  }

  private void copyOverviewKeys(long sourcePackageId, long newPackageId) {
    jdbcTemplate.update(
        """
        insert into production_delivery_overview_keys (package_id, key_label, key_value, sort_order)
        select ?, key_label, key_value, sort_order
        from production_delivery_overview_keys
        where package_id = ?
        order by sort_order, delivery_overview_key_id
        """,
        newPackageId,
        sourcePackageId);
  }

  private void copyDetailItems(long sourcePackageId, long newPackageId) {
    jdbcTemplate.update(
        """
        insert into production_delivery_detail_items
          (package_id, goods_type, self_department, destination_address, quantity, purpose, remark, sort_order)
        select ?, goods_type, self_department, destination_address, quantity, purpose, remark, sort_order
        from production_delivery_detail_items
        where package_id = ?
        order by sort_order, delivery_detail_item_id
        """,
        newPackageId,
        sourcePackageId);
  }

  private void copyCustomerRequirements(long sourcePackageId, long newPackageId, long newCaseId) {
    List<CustomerRequirementCopyRow> rows =
        jdbcTemplate.query(
            """
            select customer_delivery_requirement_id, requirement_type, title, description, sort_order
            from production_customer_delivery_requirements
            where package_id = ?
            order by sort_order, customer_delivery_requirement_id
            """,
            (rs, rowNum) ->
                new CustomerRequirementCopyRow(
                    rs.getLong("customer_delivery_requirement_id"),
                    rs.getString("requirement_type"),
                    rs.getString("title"),
                    rs.getString("description"),
                    rs.getInt("sort_order")),
            sourcePackageId);
    for (CustomerRequirementCopyRow row : rows) {
      KeyHolder keyHolder = new GeneratedKeyHolder();
      jdbcTemplate.update(
          connection -> {
            var statement =
                connection.prepareStatement(
                    """
                    insert into production_customer_delivery_requirements
                      (package_id, requirement_type, title, description, sort_order)
                    values (?, ?, ?, ?, ?)
                    """,
                    Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, newPackageId);
            statement.setString(2, row.requirementType());
            statement.setString(3, row.title());
            statement.setString(4, row.description());
            statement.setInt(5, row.sortOrder());
            return statement;
          },
          keyHolder);
      long newRequirementId = generatedId(keyHolder, "customer_delivery_requirement_id");
      jdbcTemplate.update(
          """
          insert into business_files
            (biz_type, biz_id, case_id, file_type, file_name, file_url, file_size,
             mime_type, storage_provider, storage_key, uploaded_by, remark)
          select biz_type, ?, ?, file_type, file_name, file_url, file_size,
                 mime_type, storage_provider, storage_key, uploaded_by, remark
          from business_files
          where biz_type = 'production_customer_requirement' and biz_id = ?
          """,
          String.valueOf(newRequirementId),
          newCaseId,
          String.valueOf(row.requirementId()));
    }
  }

  private void copySuppliedMaterials(long sourcePackageId, long newPackageId) {
    jdbcTemplate.update(
        """
        insert into production_package_supplied_materials
          (package_id, source_supplied_material_id, formal_required_quantity, remark)
        select ?, source_supplied_material_id, formal_required_quantity, remark
        from production_package_supplied_materials
        where package_id = ?
        """,
        newPackageId,
        sourcePackageId);
  }

  private void copyInspectionPlan(long sourcePackageId, long newPackageId) {
    jdbcTemplate.update(
        """
        insert into production_inspection_plans
          (package_id, inspection_required, inspection_type, inspection_site, planned_inspection_date, inspection_note)
        select ?, inspection_required, inspection_type, inspection_site, planned_inspection_date, inspection_note
        from production_inspection_plans
        where package_id = ?
        """,
        newPackageId,
        sourcePackageId);
  }

	  private void copyDeliveryDocumentConfirmations(
	      long sourcePackageId, long newPackageId, Map<Long, Long> addressMap) {
    jdbcTemplate
        .query(
            """
            select document_key, document_kind, delivery_address_id, document_title, delivery_date
            from production_delivery_document_confirmations
            where package_id = ?
            order by delivery_document_confirmation_id
            """,
            (rs, rowNum) ->
                new DeliveryDocumentConfirmationCopyRow(
                    rs.getString("document_key"),
                    rs.getString("document_kind"),
                    rs.getObject("delivery_address_id", Long.class),
                    rs.getString("document_title"),
                    rs.getDate("delivery_date")),
            sourcePackageId)
        .forEach(
            row -> {
              Long newAddressId = row.deliveryAddressId() == null ? null : addressMap.get(row.deliveryAddressId());
              jdbcTemplate.update(
                  """
                  insert into production_delivery_document_confirmations
                    (package_id, document_key, document_kind, delivery_address_id, document_title,
                     delivery_date, confirmed_by, status)
                  values (?, ?, ?, ?, ?, ?, null, 'PENDING')
                  """,
                  newPackageId,
                  row.documentKey(),
                  row.documentKind(),
                  newAddressId,
                  row.documentTitle(),
                  row.deliveryDate());
	            });
	  }

	  private void copyPlateReleasePrintItems(long sourcePackageId, long newPackageId, long newCaseId) {
	    List<PlateReleasePrintItemCopyRow> rows =
	        jdbcTemplate.query(
	            """
	            select production_plate_release_print_item_id, item_type, item_name,
	                   customer_confirmation_status, order_method, order_status, ordered_date,
	                   remark, sort_order
	            from production_plate_release_print_items
	            where package_id = ?
	            order by sort_order, production_plate_release_print_item_id
	            """,
	            (rs, rowNum) ->
	                new PlateReleasePrintItemCopyRow(
	                    rs.getLong("production_plate_release_print_item_id"),
	                    rs.getString("item_type"),
	                    rs.getString("item_name"),
	                    rs.getString("customer_confirmation_status"),
	                    rs.getString("order_method"),
	                    rs.getString("order_status"),
	                    rs.getDate("ordered_date"),
	                    rs.getString("remark"),
	                    rs.getInt("sort_order")),
	            sourcePackageId);
	    for (PlateReleasePrintItemCopyRow row : rows) {
	      KeyHolder keyHolder = new GeneratedKeyHolder();
	      jdbcTemplate.update(
	          connection -> {
	            var statement =
	                connection.prepareStatement(
	                    """
	                    insert into production_plate_release_print_items
	                      (package_id, item_type, item_name, customer_confirmation_status,
	                       order_method, order_status, ordered_date, remark, sort_order)
	                    values (?, ?, ?, ?, ?, ?, ?, ?, ?)
	                    """,
	                    Statement.RETURN_GENERATED_KEYS);
	            statement.setLong(1, newPackageId);
	            statement.setString(2, row.itemType());
	            statement.setString(3, row.itemName());
	            statement.setString(4, row.customerConfirmationStatus());
	            statement.setString(5, row.orderMethod());
	            statement.setString(6, row.orderStatus());
	            statement.setDate(7, row.orderedDate());
	            statement.setString(8, row.remark());
	            statement.setInt(9, row.sortOrder());
	            return statement;
	          },
	          keyHolder);
	      long newPrintItemId = generatedId(keyHolder, "production_plate_release_print_item_id");
	      jdbcTemplate.update(
	          """
	          insert into business_files
	            (biz_type, biz_id, case_id, file_type, file_name, file_url, file_size,
	             mime_type, storage_provider, storage_key, uploaded_by, remark)
	          select biz_type, ?, ?, file_type, file_name, file_url, file_size,
	                 mime_type, storage_provider, storage_key, uploaded_by, remark
	          from business_files
	          where biz_type = 'production_plate_release_print_item' and biz_id = ?
	          """,
	          String.valueOf(newPrintItemId),
	          newCaseId,
	          String.valueOf(row.printItemId()));
	    }
	  }

  private ReprintCaseDto reprintCase(long caseId, long packageId) {
    return jdbcTemplate.queryForObject(
        """
        select c.case_id, c.case_no, c.customer_id, c.customer_name, c.customer_contact_id,
               c.sales_user_id, u.display_name as sales_user_name, c.case_type,
               c.source_case_id, source_case.case_no as source_case_no,
               c.reprint_root_case_id, reprint_root.case_no as reprint_root_case_no, c.reprint_no,
               c.status, c.quote_status, c.quote_round_no, c.product_name, c.product_category,
               c.expected_quantity, c.actual_quantity, c.expected_quantity_candidates, c.style_count,
               c.expected_delivery_date, c.expected_delivery_start_date, c.expected_delivery_end_date,
               c.sales_group, c.created_at, c.updated_at
        from core_cases c
        left join platform_users u on u.user_id = c.sales_user_id
        left join core_cases source_case on source_case.case_id = c.source_case_id
        left join core_cases reprint_root on reprint_root.case_id = c.reprint_root_case_id
        where c.case_id = ?
        """,
        (rs, rowNum) ->
            new ReprintCaseDto(
                rs.getLong("case_id"),
                rs.getString("case_no"),
                rs.getObject("customer_id", Long.class),
                rs.getString("customer_name"),
                rs.getObject("customer_contact_id", Long.class),
                rs.getObject("sales_user_id", Long.class),
                rs.getString("sales_user_name"),
                rs.getString("case_type"),
                rs.getObject("source_case_id", Long.class),
                rs.getString("source_case_no"),
                rs.getObject("reprint_root_case_id", Long.class),
                rs.getString("reprint_root_case_no"),
                rs.getObject("reprint_no", Integer.class),
                rs.getString("status"),
                "下版待ち",
                rs.getString("quote_status"),
                "入稿",
                rs.getObject("quote_round_no", Integer.class),
                rs.getString("product_name"),
                rs.getString("product_category"),
                rs.getObject("expected_quantity", Integer.class),
                rs.getObject("actual_quantity", Integer.class),
                parseQuantityList(rs.getString("expected_quantity_candidates")),
                rs.getObject("style_count", Integer.class),
                date(rs, "expected_delivery_date"),
                date(rs, "expected_delivery_start_date"),
                date(rs, "expected_delivery_end_date"),
                rs.getString("sales_group"),
                packageId,
                timestamp(rs, "created_at"),
                timestamp(rs, "updated_at")),
        caseId);
  }

  @PutMapping("/{packageId}/specification")
  ProductionDeliveryPackageDto updateSpecification(
      @PathVariable("packageId") long packageId, @RequestBody ProductSpecificationInput input) {
    requirePackage(packageId);
    jdbcTemplate.update(
        """
        update production_product_specifications
        set product_type = ?, pattern_count = ?, size_spec = ?, material = ?, print_method = ?,
            packing_method = ?, supplied_materials = ?, manufacturing_notes = ?, final_spec_note = ?
        where package_id = ?
        """,
        input.productType(),
        input.patternCount(),
        input.sizeSpec(),
        input.material(),
        input.printMethod(),
        input.packingMethod(),
        input.suppliedMaterials(),
        input.manufacturingNotes(),
        input.finalSpecNote(),
        packageId);
    if (jdbcTemplate.queryForObject(
            "select count(*) from production_product_specifications where package_id = ?",
            Long.class,
            packageId)
        == 0) {
      jdbcTemplate.update(
          """
          insert into production_product_specifications
            (package_id, product_type, pattern_count, size_spec, material, print_method,
             packing_method, supplied_materials, manufacturing_notes, final_spec_note)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          """,
          packageId,
          input.productType(),
          input.patternCount(),
          input.sizeSpec(),
          input.material(),
          input.printMethod(),
          input.packingMethod(),
          input.suppliedMaterials(),
          input.manufacturingNotes(),
          input.finalSpecNote());
    }
    return aggregate(packageId);
  }

  @PutMapping("/{packageId}/route")
  ProductionDeliveryPackageDto updateRoute(
      @PathVariable("packageId") long packageId, @RequestBody ProductionRouteInput input) {
    requirePackage(packageId);
    validateRouteDestination(input.productionRouteType(), input.shipmentDestinationType());
    String factoryName = input.factoryName();
    if (!hasText(factoryName) && input.factoryId() != null) {
      factoryName =
          firstString(
              "select factory_name from platform_factories where factory_id = ?",
              input.factoryId());
    }
    jdbcTemplate.update(
        """
        update production_routes
        set production_route_type = ?, factory_id = ?, factory_name = ?,
            production_responsibility_type = ?, shipment_destination_type = ?,
            quotation_required = ?, invoice_required = ?, import_export_fee_required = ?,
            material_supply_required = ?, assembly_required = ?, production_note = ?
        where package_id = ?
        """,
        input.productionRouteType(),
        input.factoryId(),
        factoryName,
        input.productionResponsibilityType(),
        input.shipmentDestinationType(),
        Boolean.TRUE.equals(input.quotationRequired()),
        Boolean.TRUE.equals(input.invoiceRequired()),
        Boolean.TRUE.equals(input.importExportFeeRequired()),
        Boolean.TRUE.equals(input.materialSupplyRequired()),
        Boolean.TRUE.equals(input.assemblyRequired()),
        input.productionNote(),
        packageId);
    if (jdbcTemplate.queryForObject("select count(*) from production_routes where package_id = ?", Long.class, packageId)
        == 0) {
      jdbcTemplate.update(
          """
          insert into production_routes
            (package_id, production_route_type, factory_id, factory_name, production_responsibility_type,
             shipment_destination_type, quotation_required, invoice_required, import_export_fee_required,
             material_supply_required, assembly_required, production_note)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          """,
          packageId,
          input.productionRouteType(),
          input.factoryId(),
          factoryName,
          input.productionResponsibilityType(),
          input.shipmentDestinationType(),
          Boolean.TRUE.equals(input.quotationRequired()),
          Boolean.TRUE.equals(input.invoiceRequired()),
          Boolean.TRUE.equals(input.importExportFeeRequired()),
          Boolean.TRUE.equals(input.materialSupplyRequired()),
          Boolean.TRUE.equals(input.assemblyRequired()),
          input.productionNote());
    }
    return aggregate(packageId);
  }

  @PutMapping("/{packageId}/sku-items")
  ProductionDeliveryPackageDto saveSkuItems(
      @PathVariable("packageId") long packageId,
      @RequestBody SkuItemsInput input,
      CurrentUser user) {
    requirePackage(packageId);
    if (input.items() != null) {
      for (SkuItemInput item : input.items()) {
        saveSkuItem(packageId, item, user);
      }
    }
    return aggregate(packageId);
  }

  @PutMapping("/{packageId}/addresses")
  ProductionDeliveryPackageDto saveAddresses(
      @PathVariable("packageId") long packageId, @RequestBody DeliveryAddressesInput input) {
    requirePackage(packageId);
    if (input.addresses() != null) {
      for (DeliveryAddressInput address : input.addresses()) {
        if (address.addressId() == null) {
          jdbcTemplate.update(
              """
              insert into production_delivery_addresses
                (package_id, customer_address_id, address_type, recipient_company, recipient_department, recipient_name,
                 postal_code, address, phone, delivery_start_date, delivery_end_date,
                 delivery_quantity, desired_delivery_date, remark)
              values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              """,
              packageId,
              address.customerAddressId(),
              defaultString(address.addressType(), "MASS_PRODUCTION"),
              address.recipientCompany(),
              address.recipientDepartment(),
              address.recipientName(),
              address.postalCode(),
              address.address(),
              address.phone(),
              sqlDate(defaultString(address.deliveryStartDate(), address.desiredDeliveryDate())),
              sqlDate(defaultString(address.deliveryEndDate(), address.deliveryStartDate())),
              address.deliveryQuantity(),
              sqlDate(defaultString(address.desiredDeliveryDate(), address.deliveryStartDate())),
              address.remark());
        } else {
          jdbcTemplate.update(
              """
              update production_delivery_addresses
              set customer_address_id = ?, address_type = ?, recipient_company = ?, recipient_department = ?, recipient_name = ?,
                  postal_code = ?, address = ?, phone = ?, delivery_start_date = ?,
                  delivery_end_date = ?, delivery_quantity = ?, desired_delivery_date = ?, remark = ?
              where production_delivery_address_id = ? and package_id = ?
              """,
              address.customerAddressId(),
              defaultString(address.addressType(), "MASS_PRODUCTION"),
              address.recipientCompany(),
              address.recipientDepartment(),
              address.recipientName(),
              address.postalCode(),
              address.address(),
              address.phone(),
              sqlDate(defaultString(address.deliveryStartDate(), address.desiredDeliveryDate())),
              sqlDate(defaultString(address.deliveryEndDate(), address.deliveryStartDate())),
              address.deliveryQuantity(),
              sqlDate(defaultString(address.desiredDeliveryDate(), address.deliveryStartDate())),
              address.remark(),
              address.addressId(),
              packageId);
        }
      }
    }
    return aggregate(packageId);
  }

  @PutMapping("/{packageId}/delivery-plans")
  ProductionDeliveryPackageDto saveDeliveryPlans(
      @PathVariable("packageId") long packageId,
      @RequestBody DeliveryPlansInput input,
      CurrentUser user) {
    requirePackage(packageId);
    Map<Long, Integer> manufacturingTotals = skuManufacturingTotals(packageId);
    Map<Long, Integer> plannedTotals = new LinkedHashMap<>();
    if (input.plans() != null) {
      for (DeliveryPlanInput plan : input.plans()) {
        if (plan.items() == null) {
          continue;
        }
        for (DeliveryPlanItemInput item : plan.items()) {
          plannedTotals.merge(item.skuItemId(), item.quantity() == null ? 0 : item.quantity(), Integer::sum);
          Integer manufacturingTotal = manufacturingTotals.get(item.skuItemId());
          if (manufacturingTotal != null
              && plannedTotals.get(item.skuItemId()) > manufacturingTotal
              && !Boolean.TRUE.equals(item.overQuantityConfirmed())) {
            throw business(
                HttpStatus.BAD_REQUEST,
                "DELIVERY_PLAN_OVER_QUANTITY",
                "Delivery quantity exceeds manufacturing total");
          }
          if (Boolean.TRUE.equals(item.overQuantityConfirmed())) {
            requireRole(user, "ADMIN", "SALES_MANAGER");
            if (!hasText(item.overQuantityReason())) {
              throw business(HttpStatus.BAD_REQUEST, "OVER_QUANTITY_REASON_REQUIRED", "過納理由を入力してください。");
            }
          }
        }
      }
    }
    List<Long> planIds =
        jdbcTemplate.query(
            "select production_delivery_plan_id from production_delivery_plans where package_id = ?",
            (rs, rowNum) -> rs.getLong("production_delivery_plan_id"),
            packageId);
    for (Long planId : planIds) {
      jdbcTemplate.update("delete from production_delivery_plan_items where delivery_plan_id = ?", planId);
    }
    jdbcTemplate.update("delete from production_delivery_plans where package_id = ?", packageId);
    if (input.plans() != null) {
      for (DeliveryPlanInput plan : input.plans()) {
        long planId = insertDeliveryPlan(packageId, plan);
        if (plan.items() != null) {
          for (DeliveryPlanItemInput item : plan.items()) {
            jdbcTemplate.update(
                """
                insert into production_delivery_plan_items
                  (delivery_plan_id, sku_item_id, quantity, carton_count, carton_no_from, carton_no_to,
                   label_required, over_quantity_confirmed, over_quantity_reason, remark)
                values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                planId,
                item.skuItemId(),
                item.quantity(),
                item.cartonCount(),
                item.cartonNoFrom(),
                item.cartonNoTo(),
                item.labelRequired() == null || item.labelRequired(),
                Boolean.TRUE.equals(item.overQuantityConfirmed()),
                item.overQuantityReason(),
                item.remark());
          }
        }
      }
    }
    return aggregate(packageId);
  }

  @PutMapping("/{packageId}/delivery-details")
  ProductionDeliveryPackageDto saveDeliveryDetails(
      @PathVariable("packageId") long packageId, @RequestBody DeliveryDetailsInput input) {
    requirePackage(packageId);
    jdbcTemplate.update(
        "update production_delivery_packages set delivery_address_text = ? where production_delivery_package_id = ?",
        input.deliveryAddressText(),
        packageId);
    jdbcTemplate.update("delete from production_delivery_overview_keys where package_id = ?", packageId);
    if (input.overviewKeys() != null) {
      int sortOrder = 10;
      for (DeliveryOverviewKeyInput key : input.overviewKeys()) {
        if (!hasText(key.keyLabel())) {
          continue;
        }
        jdbcTemplate.update(
            """
            insert into production_delivery_overview_keys (package_id, key_label, key_value, sort_order)
            values (?, ?, ?, ?)
            """,
            packageId,
            key.keyLabel(),
            key.keyValue(),
            key.sortOrder() == null ? sortOrder : key.sortOrder());
        sortOrder += 10;
      }
    }
    jdbcTemplate.update("delete from production_delivery_detail_items where package_id = ?", packageId);
    if (input.details() != null) {
      int sortOrder = 10;
      for (DeliveryDetailItemInput detail : input.details()) {
        if (!hasText(detail.goodsType())) {
          continue;
        }
        jdbcTemplate.update(
            """
            insert into production_delivery_detail_items
              (package_id, goods_type, self_department, destination_address, quantity, purpose, remark, sort_order)
            values (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            packageId,
            detail.goodsType(),
            detail.selfDepartment(),
            detail.destinationAddress(),
            detail.quantity(),
            detail.purpose(),
            detail.remark(),
            detail.sortOrder() == null ? sortOrder : detail.sortOrder());
        sortOrder += 10;
      }
    }
    return aggregate(packageId);
  }

  @PutMapping("/{packageId}/customer-requirements")
  ProductionDeliveryPackageDto saveCustomerRequirements(
      @PathVariable("packageId") long packageId, @RequestBody CustomerRequirementsInput input) {
    requirePackage(packageId);
    List<Long> keptIds =
        input.requirements() == null
            ? List.of()
            : input.requirements().stream().map(CustomerRequirementInput::requirementId).filter(java.util.Objects::nonNull).toList();
    if (keptIds.isEmpty()) {
      jdbcTemplate.update("delete from production_customer_delivery_requirements where package_id = ?", packageId);
    } else {
      String placeholders = String.join(",", keptIds.stream().map(_ignored -> "?").toList());
      List<Object> args = new ArrayList<>();
      args.add(packageId);
      args.addAll(keptIds);
      jdbcTemplate.update(
          "delete from production_customer_delivery_requirements where package_id = ? and customer_delivery_requirement_id not in ("
              + placeholders
              + ")",
          args.toArray());
    }
    if (input.requirements() != null) {
      int sortOrder = 10;
      for (CustomerRequirementInput requirement : input.requirements()) {
        if (!hasText(requirement.title())) {
          continue;
        }
        if (requirement.requirementId() == null) {
          jdbcTemplate.update(
              """
              insert into production_customer_delivery_requirements
                (package_id, requirement_type, title, description, sort_order)
              values (?, ?, ?, ?, ?)
              """,
              packageId,
              requirement.requirementType(),
              requirement.title(),
              requirement.description(),
              requirement.sortOrder() == null ? sortOrder : requirement.sortOrder());
        } else {
          jdbcTemplate.update(
              """
              update production_customer_delivery_requirements
              set requirement_type = ?, title = ?, description = ?, sort_order = ?
              where customer_delivery_requirement_id = ? and package_id = ?
              """,
              requirement.requirementType(),
              requirement.title(),
              requirement.description(),
              requirement.sortOrder() == null ? sortOrder : requirement.sortOrder(),
              requirement.requirementId(),
              packageId);
        }
        sortOrder += 10;
      }
    }
    return aggregate(packageId);
  }

  @PutMapping("/{packageId}/supplied-materials")
  ProductionDeliveryPackageDto saveSuppliedMaterials(
      @PathVariable("packageId") long packageId, @RequestBody SuppliedMaterialsInput input) {
    requirePackage(packageId);
    if (input.items() != null) {
      for (SuppliedMaterialInput item : input.items()) {
        if (item.sourceGridWorkbookId() == null
            || !hasText(item.sourceGridSheetName())
            || !hasText(item.sourceRowKey())) {
          continue;
        }
        jdbcTemplate.update(
            """
            insert into production_package_quote_supplied_materials
              (package_id, source_grid_workbook_id, source_grid_sheet_name, source_row_key, remark)
            values (?, ?, ?, ?, ?)
            on duplicate key update
              remark = values(remark)
            """,
            packageId,
            item.sourceGridWorkbookId(),
            item.sourceGridSheetName(),
            item.sourceRowKey(),
            item.remark());
      }
    }
    return aggregate(packageId);
  }

  @PutMapping("/{packageId}/inspection")
  ProductionDeliveryPackageDto saveInspection(
      @PathVariable("packageId") long packageId, @RequestBody InspectionPlanInput input) {
    requirePackage(packageId);
    jdbcTemplate.update(
        """
        update production_inspection_plans
        set inspection_required = ?, inspection_type = ?, inspection_site = ?,
            planned_inspection_date = ?, inspection_note = ?
        where package_id = ?
        """,
        Boolean.TRUE.equals(input.inspectionRequired()),
        input.inspectionType(),
        input.inspectionSite(),
        sqlDate(input.plannedInspectionDate()),
        input.inspectionNote(),
        packageId);
    if (jdbcTemplate.queryForObject("select count(*) from production_inspection_plans where package_id = ?", Long.class, packageId)
        == 0) {
      jdbcTemplate.update(
          """
          insert into production_inspection_plans
            (package_id, inspection_required, inspection_type, inspection_site, planned_inspection_date, inspection_note)
          values (?, ?, ?, ?, ?, ?)
          """,
          packageId,
          Boolean.TRUE.equals(input.inspectionRequired()),
          input.inspectionType(),
          input.inspectionSite(),
          sqlDate(input.plannedInspectionDate()),
          input.inspectionNote());
    }
    return aggregate(packageId);
  }

  private ProductionDeliveryPackageDto aggregate(long packageId) {
    PackageIdentity identity = packageIdentity(packageId);
    initializePackageChildren(identity);
    identity = packageIdentity(packageId);
    ProductSpecificationDto specification = specification(packageId);
    return new ProductionDeliveryPackageDto(
        identity.packageId(),
        identity.caseId(),
        identity.caseNo(),
        identity.customerOrderNo(),
        identity.customerOrderStatus(),
        identity.caseType(),
        identity.sourceCaseId(),
        identity.sourceCaseNo(),
        identity.reprintRootCaseId(),
        identity.reprintRootCaseNo(),
        identity.reprintNo(),
        identity.salesUserId(),
        identity.salesUserName(),
        identity.customerName(),
        identity.productName(),
        identity.caseStatus(),
        identity.sourceProofRequestId(),
        identity.specTemplateId(),
        identity.packageStatus(),
	        identity.labelTitle(),
	        identity.productionNote(),
        identity.deliveryNote(),
        identity.deliveryAddressText(),
        identity.releaseType(),
        identity.contactFilledDate(),
        identity.manufacturingOwner(),
        identity.colorPrintInstruction(),
        identity.contactRemark(),
        identity.bundleCount(),
        identity.cartonInnerCount(),
        identity.deliveryNoteType(),
        identity.customCartonLabelRequired(),
        identity.packingInstruction(),
        identity.typeDetailText(),
        specification,
        skuItems(packageId),
        route(packageId),
        addresses(packageId),
        deliveryPlans(packageId),
        deliveryOverviewKeys(packageId),
        deliveryDetails(packageId),
        customerRequirements(packageId),
	        suppliedMaterials(packageId, identity.caseId(), specification.sourceQuoteVersionId()),
	        inspectionPlan(packageId),
	        deliveryDocumentConfirmations(packageId),
	        plateReleasePrintItems(packageId));
	  }

  private void initializePackageChildren(PackageIdentity identity) {
    jdbcTemplate.update(
        """
        insert into production_product_specifications
          (package_id, source_quote_version_id, source_proof_request_id, spec_template_id, product_type, pattern_count)
        select ?,
               (
                 select qv.quote_version_id
                 from quote_versions qv
                 where qv.case_id = c.case_id
                   and qv.status = '現行'
                 order by qv.quote_version_id desc
                 limit 1
               ),
               ?,
               c.spec_template_id,
               c.product_category,
               c.style_count
        from core_cases c
        where c.case_id = ?
          and not exists (select 1 from production_product_specifications where package_id = ?)
        """,
        identity.packageId(),
        identity.sourceProofRequestId(),
        identity.caseId(),
        identity.packageId());
    applySpecTemplateDefaults(identity);
    jdbcTemplate.update(
        """
        insert into production_routes (package_id)
        select ?
        where not exists (select 1 from production_routes where package_id = ?)
        """,
        identity.packageId(),
        identity.packageId());
    if (!"REPRINT".equals(identity.caseType())) {
      initializeSkuItems(identity.packageId(), identity.sourceProofRequestId());
      syncSkuItemsFromProof(identity.packageId(), identity.sourceProofRequestId());
    }
    initializeColorPrintInstruction(identity);
    initializeFactoryFromProof(identity);
    initializeCustomerDeliveryAddress(identity);
    initializeSampleDeliveryAddresses(identity);
    jdbcTemplate.update(
        """
        update production_delivery_packages
        set contact_filled_date = coalesce(contact_filled_date, current_date)
        where production_delivery_package_id = ?
        """,
        identity.packageId());
	    jdbcTemplate.update(
	        """
	        insert into production_inspection_plans (package_id, inspection_required)
	        select ?, false
	        where not exists (select 1 from production_inspection_plans where package_id = ?)
        """,
	        identity.packageId(),
	        identity.packageId());
    initializePlateReleasePrintItems(identity.packageId());
  }

  private void applySpecTemplateDefaults(PackageIdentity identity) {
    List<SpecTemplateDefaults> templates =
        jdbcTemplate.query(
            """
            select t.spec_template_id, t.size_spec, t.material, t.print_method, t.packing_method,
                   t.supplied_materials, t.manufacturing_notes, t.final_spec_note,
                   t.label_title, t.production_note, t.delivery_note, t.delivery_address_text,
                   t.delivery_note_type, t.custom_carton_label_required, t.packing_instruction, t.type_detail_text
            from core_cases c
            join platform_spec_templates t on t.spec_template_id = c.spec_template_id
            where c.case_id = ?
              and t.status = 'ACTIVE'
            limit 1
            """,
            (rs, rowNum) ->
                new SpecTemplateDefaults(
                    rs.getLong("spec_template_id"),
                    rs.getString("size_spec"),
                    rs.getString("material"),
                    rs.getString("print_method"),
                    rs.getString("packing_method"),
                    rs.getString("supplied_materials"),
                    rs.getString("manufacturing_notes"),
                    rs.getString("final_spec_note"),
                    rs.getString("label_title"),
                    rs.getString("production_note"),
                    rs.getString("delivery_note"),
                    rs.getString("delivery_address_text"),
                    rs.getString("delivery_note_type"),
                    rs.getBoolean("custom_carton_label_required"),
                    rs.getString("packing_instruction"),
                    rs.getString("type_detail_text")),
            identity.caseId());
    if (templates.isEmpty()) {
      return;
    }
    SpecTemplateDefaults template = templates.getFirst();
    jdbcTemplate.update(
        """
        update production_delivery_packages
        set spec_template_id = coalesce(spec_template_id, ?),
            label_title = case when label_title is null or label_title = '' then ? else label_title end,
            production_note = case when production_note is null or production_note = '' then ? else production_note end,
            delivery_note = case when delivery_note is null or delivery_note = '' then ? else delivery_note end,
            delivery_address_text = case when delivery_address_text is null or delivery_address_text = '' then ? else delivery_address_text end,
            delivery_note_type = case when delivery_note_type is null or delivery_note_type = '' then ? else delivery_note_type end,
            custom_carton_label_required = case when spec_template_id is null then ? else custom_carton_label_required end,
            packing_instruction = case when packing_instruction is null or packing_instruction = '' then ? else packing_instruction end,
            type_detail_text = case when type_detail_text is null or type_detail_text = '' then ? else type_detail_text end
        where production_delivery_package_id = ?
        """,
        template.specTemplateId(),
        template.labelTitle(),
        template.productionNote(),
        template.deliveryNote(),
        template.deliveryAddressText(),
        template.deliveryNoteType(),
        template.customCartonLabelRequired(),
        template.packingInstruction(),
        template.typeDetailText(),
        identity.packageId());
    jdbcTemplate.update(
        """
        update production_product_specifications
        set spec_template_id = coalesce(spec_template_id, ?),
            size_spec = case when size_spec is null or size_spec = '' then ? else size_spec end,
            material = case when material is null or material = '' then ? else material end,
            print_method = case when print_method is null or print_method = '' then ? else print_method end,
            packing_method = case when packing_method is null or packing_method = '' then ? else packing_method end,
            supplied_materials = case when supplied_materials is null or supplied_materials = '' then ? else supplied_materials end,
            manufacturing_notes = case when manufacturing_notes is null or manufacturing_notes = '' then ? else manufacturing_notes end,
            final_spec_note = case when final_spec_note is null or final_spec_note = '' then ? else final_spec_note end
        where package_id = ?
        """,
        template.specTemplateId(),
        template.sizeSpec(),
        template.material(),
        template.printMethod(),
        template.packingMethod(),
        template.suppliedMaterials(),
        template.manufacturingNotes(),
        template.finalSpecNote(),
        identity.packageId());
  }

	  private void initializePlateReleasePrintItems(long packageId) {
	    jdbcTemplate.update(
	        """
	        insert into production_plate_release_print_items
	          (package_id, item_type, item_name, customer_confirmation_status, order_status, sort_order)
	        select ?, 'BOX', 'BOX', '未確認', '未発注', 10
	        where not exists (
	          select 1 from production_plate_release_print_items
	          where package_id = ? and item_type = 'BOX'
	        )
	        """,
	        packageId,
	        packageId);
	    jdbcTemplate.update(
	        """
	        insert into production_plate_release_print_items
	          (package_id, item_type, item_name, customer_confirmation_status, order_status, sort_order)
	        select ?, 'PRICE_LABEL_STICKER', '価格タグシール', '未確認', '未発注', 20
	        where not exists (
	          select 1 from production_plate_release_print_items
	          where package_id = ? and item_type = 'PRICE_LABEL_STICKER'
	        )
	        """,
	        packageId,
	        packageId);
	  }

  private void initializeFactoryFromProof(PackageIdentity identity) {
    if (identity.sourceProofRequestId() == null) {
      return;
    }
    List<ProofFactoryDefault> defaults =
        jdbcTemplate.query(
            """
            select coalesce(h.production_factory_id, h.sample_factory_id) as factory_id,
                   coalesce(f.factory_name, h.production_factory_type, h.sample_factory_type) as factory_name,
                   case
                     when f.factory_type in ('OVERSEAS_FACTORY', 'OUTSOURCED_FACTORY', 'IN_HOUSE_FACTORY') then f.factory_type
                     else null
                   end as production_route_type
            from production_proof_handoffs h
            left join platform_factories f
              on f.factory_id = coalesce(h.production_factory_id, h.sample_factory_id)
            where h.proof_request_id = ?
            order by h.proof_handoff_id desc
            limit 1
            """,
            (rs, rowNum) ->
                new ProofFactoryDefault(
                    rs.getObject("factory_id", Long.class),
                    rs.getString("factory_name"),
                    rs.getString("production_route_type")),
            identity.sourceProofRequestId());
    if (defaults.isEmpty()) {
      return;
    }
    ProofFactoryDefault factory = defaults.get(0);
    if (factory.factoryId() == null && !hasText(factory.factoryName())) {
      return;
    }
    RouteState route = routeState(identity.packageId());
    jdbcTemplate.update(
        """
        update production_routes
        set factory_id = ?, factory_name = ?, production_route_type = ?,
            shipment_destination_type = coalesce(shipment_destination_type, 'SALES_OFFICE')
        where package_id = ?
        """,
        route.factoryId() == null ? factory.factoryId() : route.factoryId(),
        hasText(route.factoryName()) ? route.factoryName() : factory.factoryName(),
        hasText(route.productionRouteType()) ? route.productionRouteType() : factory.productionRouteType(),
        identity.packageId());
    String owner = hasText(route.factoryName()) ? route.factoryName() : factory.factoryName();
    if (hasText(owner) && !hasText(identity.manufacturingOwner())) {
      jdbcTemplate.update(
          """
          update production_delivery_packages
          set manufacturing_owner = ?
          where production_delivery_package_id = ?
            and (manufacturing_owner is null or manufacturing_owner = '')
          """,
          owner,
          identity.packageId());
    }
  }

  private void initializeCustomerDeliveryAddress(PackageIdentity identity) {
    if (count("select count(*) from production_delivery_addresses where package_id = ?", identity.packageId()) > 0) {
      return;
    }
    List<CustomerAddressDefault> addresses =
        jdbcTemplate.query(
            """
            select pc.customer_name,
                   addr.customer_address_id,
                   coalesce(nullif(addr.recipient_department, ''), contact.department) as contact_department,
                   coalesce(nullif(addr.recipient_name, ''), contact.contact_name) as contact_name,
                   addr.postal_code,
                   addr.address,
                   coalesce(nullif(addr.phone, ''), contact.phone) as phone,
                   addr.address_name as delivery_destination_short_name
            from core_cases c
            join platform_customers pc
              on pc.customer_id = c.customer_id
              or (c.customer_id is null and pc.customer_name = c.customer_name)
            left join platform_customer_addresses addr on addr.customer_address_id = (
              select a.customer_address_id
              from platform_customer_addresses a
              where a.customer_id = pc.customer_id and a.status = 'ACTIVE'
              order by a.is_default_delivery desc, a.customer_address_id
              limit 1
            )
            left join platform_customer_contacts contact on contact.contact_id = (
              select cc.contact_id
              from platform_customer_contacts cc
              where cc.customer_id = pc.customer_id and cc.status = 'ACTIVE'
              order by cc.is_default_contact desc, cc.contact_id
              limit 1
            )
            where c.case_id = ?
            order by case when pc.customer_id = c.customer_id then 0 else 1 end, pc.customer_id desc
            limit 1
            """,
            (rs, rowNum) ->
                new CustomerAddressDefault(
                    rs.getString("customer_name"),
                    rs.getObject("customer_address_id", Long.class),
                    rs.getString("contact_department"),
                    rs.getString("contact_name"),
                    rs.getString("postal_code"),
                    rs.getString("address"),
                    rs.getString("phone"),
                    rs.getString("delivery_destination_short_name")),
            identity.caseId());
    if (addresses.isEmpty()) {
      return;
    }
    CustomerAddressDefault address = addresses.get(0);
    if (!hasText(address.customerName())
        && !hasText(address.deliveryDestinationShortName())
        && !hasText(address.address())) {
      return;
    }
    jdbcTemplate.update(
        """
        insert into production_delivery_addresses
          (package_id, customer_address_id, address_type, recipient_company, recipient_department, recipient_name,
           postal_code, address, phone, delivery_start_date, delivery_end_date,
           desired_delivery_date, remark)
        values (?, ?, 'MASS_PRODUCTION', ?, ?, ?, ?, ?, ?, current_date, current_date,
                current_date, '顧客マスタから自動反映')
        """,
        identity.packageId(),
        address.customerAddressId(),
        hasText(address.deliveryDestinationShortName()) ? address.deliveryDestinationShortName() : address.customerName(),
        address.contactDepartment(),
        address.contactName(),
        address.postalCode(),
        address.address(),
        address.phone());
    if (!hasText(identity.deliveryAddressText())) {
      String summary = customerAddressSummary(address);
      if (hasText(summary)) {
        jdbcTemplate.update(
            """
            update production_delivery_packages
            set delivery_address_text = ?
            where production_delivery_package_id = ?
              and (delivery_address_text is null or delivery_address_text = '')
            """,
            summary,
            identity.packageId());
      }
    }
  }

  private void initializeSampleDeliveryAddresses(PackageIdentity identity) {
    if (identity.sourceProofRequestId() == null) {
      return;
    }
    List<SampleDeliverySource> movements =
        jdbcTemplate.query(
            """
            select min(m.movement_id) as movement_id,
                   m.movement_type,
                   m.destination_name,
                   sum(m.quantity) as quantity,
                   min(m.moved_date) as moved_date,
                   max(m.operator_name) as operator_name,
                   group_concat(nullif(m.remark, '') separator '\n') as remark
            from production_proof_sample_stock_movements m
            where m.case_id = ?
              and m.movement_type in ('CUSTOMER_SEND', 'INTERNAL_DISTRIBUTION')
              and not exists (
                select 1
                from production_delivery_addresses a
                where a.package_id = ?
                  and a.address_type = case
                    when m.movement_type = 'CUSTOMER_SEND' then 'CUSTOMER_SAMPLE'
                    else 'INTERNAL_SAMPLE'
                  end
                  and coalesce(a.recipient_company, '') = coalesce(m.destination_name, '')
              )
            group by m.movement_type, m.destination_name
            order by min(m.movement_id)
            """,
            (rs, rowNum) ->
                new SampleDeliverySource(
                    rs.getLong("movement_id"),
                    rs.getString("movement_type"),
                    rs.getString("destination_name"),
                    rs.getInt("quantity"),
                    rs.getDate("moved_date") == null ? null : rs.getDate("moved_date").toLocalDate().toString(),
                    rs.getString("operator_name"),
                    rs.getString("remark")),
            identity.caseId(),
            identity.packageId());
    for (SampleDeliverySource movement : movements) {
      String date = defaultString(movement.movedDate(), LocalDate.now().toString());
      jdbcTemplate.update(
          """
          insert into production_delivery_addresses
            (package_id, address_type, recipient_company, recipient_name, phone,
             delivery_start_date, delivery_end_date, delivery_quantity, desired_delivery_date,
             source_stock_movement_id, remark)
          values (?, ?, ?, ?, null, ?, ?, ?, ?, ?, ?)
          """,
          identity.packageId(),
          "CUSTOMER_SEND".equals(movement.movementType()) ? "CUSTOMER_SAMPLE" : "INTERNAL_SAMPLE",
          movement.destinationName(),
          movement.destinationName(),
          sqlDate(date),
          sqlDate(date),
          movement.quantity(),
          sqlDate(date),
          movement.movementId(),
          movement.remark());
    }
  }

  private void initializeSkuItems(long packageId, Long sourceProofRequestId) {
    if (sourceProofRequestId == null) {
      return;
    }
    Map<Long, ProofSampleCandidate> representatives = finalProofSampleRepresentatives(sourceProofRequestId);
    Set<Long> existingRootSampleItemIds =
        new HashSet<>(
            jdbcTemplate.query(
                """
                select source_sample_item_id
                from production_sku_items
                where package_id = ?
                  and source_sample_item_id is not null
                """,
                (rs, rowNum) -> rootSampleItemId(rs.getLong("source_sample_item_id")),
                packageId));
    for (ProofSampleCandidate candidate : representatives.values()) {
      if (!existingRootSampleItemIds.add(candidate.rootSampleItemId())) {
        continue;
      }
      jdbcTemplate.update(
        """
        insert into production_sku_items
          (package_id, source_sample_item_id, sort_order, pattern_name, product_name,
           source_feedback_item_id, source_design_file_id, sample_tcp_quantity,
           sample_movic_quantity, sample_licensor_quantity, extra_quantity,
           mass_production_quantity, proof_sample_attempt_count, proof_produced_quantity,
           manufacturing_total_quantity, carton_label_name)
        values (?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, null, 0, 0, 0, ?)
        """,
        packageId,
        candidate.sampleItemId(),
        candidate.sortOrder(),
        candidate.itemName(),
        candidate.itemName(),
        candidate.feedbackItemId(),
        candidate.customerFileId(),
        candidate.itemName());
    }
  }

  private void initializeColorPrintInstruction(PackageIdentity identity) {
    if ("REPRINT".equals(identity.caseType())
        || identity.sourceProofRequestId() == null
        || hasText(identity.colorPrintInstruction())) {
      return;
    }
    String instruction = proofColorPrintInstruction(identity.sourceProofRequestId());
    if (!hasText(instruction)) {
      return;
    }
    jdbcTemplate.update(
        """
        update production_delivery_packages
        set color_print_instruction = ?
        where production_delivery_package_id = ?
          and (color_print_instruction is null or color_print_instruction = '')
        """,
        instruction,
        identity.packageId());
  }

  private String proofColorPrintInstruction(long sourceProofRequestId) {
    List<String> lines = new ArrayList<>();
    for (ProofSampleCandidate candidate : finalProofSampleRepresentatives(sourceProofRequestId).values()) {
      if (!"OK".equals(candidate.decision())) {
        continue;
      }
      List<String> details = new ArrayList<>();
      if (hasText(candidate.customerRequirement())) {
        details.add("顧客要望/変更点: " + candidate.customerRequirement().trim());
      }
      if (hasText(candidate.feedbackReason())) {
        details.add("フィードバック: " + candidate.feedbackReason().trim());
      }
      if (hasText(candidate.feedbackComment())) {
        details.add("補足: " + candidate.feedbackComment().trim());
      }
      String name = defaultString(candidate.itemName(), "パタン");
      lines.add(details.isEmpty() ? "- " + name : "- " + name + "\n  " + String.join("\n  ", details));
    }
    if (lines.isEmpty()) {
      return null;
    }
    return "校正OKパタン:\n" + String.join("\n", lines);
  }

  private Map<Long, ProofSampleCandidate> finalProofSampleRepresentatives(long sourceProofRequestId) {
    List<ProofSampleCandidate> candidates =
        jdbcTemplate.query(
            """
            select i.sample_item_id, i.sort_order, i.item_name, i.customer_requirement,
                   i.customer_file_id, r.proof_request_id, r.round_no,
                   f.feedback_item_id, f.decision, f.reason, f.comment
            from production_proof_sample_items i
            join production_proof_requests r on r.proof_request_id = i.proof_request_id
            left join production_proof_sample_feedback_items f on f.sample_item_id = i.sample_item_id
            where i.case_id = (
              select source.case_id
              from production_proof_requests source
              where source.proof_request_id = ?
            )
              and coalesce(i.status, '') <> ?
            order by i.sort_order, r.round_no, i.sample_item_id
            """,
            (rs, rowNum) -> {
              long sampleItemId = rs.getLong("sample_item_id");
              long rootSampleItemId = rootSampleItemId(sampleItemId);
              return new ProofSampleCandidate(
                  sampleItemId,
                  rootSampleItemId,
                  rs.getLong("proof_request_id"),
                  rs.getInt("round_no"),
                  rs.getInt("sort_order"),
                  rs.getString("item_name"),
                  rs.getString("customer_requirement"),
                  rs.getObject("customer_file_id", Long.class),
                  rs.getObject("feedback_item_id", Long.class),
                  rs.getString("decision"),
                  rs.getString("reason"),
                  rs.getString("comment"));
            },
            sourceProofRequestId,
            CARRIED_OVER_LOCKED);
    Map<Long, ProofSampleCandidate> representatives = new LinkedHashMap<>();
    for (ProofSampleCandidate candidate : candidates) {
      ProofSampleCandidate current = representatives.get(candidate.rootSampleItemId());
      if (current == null || candidate.isBetterRepresentativeThan(current, sourceProofRequestId)) {
        representatives.put(candidate.rootSampleItemId(), candidate);
      }
    }
    return representatives;
  }

  private void syncSkuItemsFromProof(long packageId, Long sourceProofRequestId) {
    if (sourceProofRequestId == null) {
      return;
    }
    List<ProofSkuAggregate> rows =
        jdbcTemplate.query(
            """
            select s.production_sku_item_id, s.source_sample_item_id,
                   coalesce(s.mass_production_quantity, 0) as mass_production_quantity
            from production_sku_items s
            join production_proof_sample_items i on i.sample_item_id = s.source_sample_item_id
            where s.package_id = ?
              and s.source_sample_item_id is not null
              and s.manufacturing_total_override_reason is null
            """,
            (rs, rowNum) ->
                new ProofSkuAggregate(
                    rs.getLong("production_sku_item_id"),
                    rs.getLong("source_sample_item_id"),
                    rs.getInt("mass_production_quantity")),
            packageId);
    for (ProofSkuAggregate row : rows) {
      ProofSkuChainAggregate chain = proofSkuChainAggregate(row);
      jdbcTemplate.update(
          """
          update production_sku_items
          set sort_order = ?, pattern_name = ?, product_name = ?,
              source_feedback_item_id = ?, source_design_file_id = ?,
              sample_tcp_quantity = ?, sample_movic_quantity = 0,
              sample_licensor_quantity = ?, extra_quantity = 0,
              proof_sample_attempt_count = ?, proof_produced_quantity = ?,
              manufacturing_total_quantity = ?,
              carton_label_name = coalesce(carton_label_name, ?)
          where production_sku_item_id = ? and package_id = ?
          """,
          chain.sortOrder(),
          chain.itemName(),
          chain.itemName(),
          chain.feedbackItemId(),
          chain.customerFileId(),
          chain.internalDistributionQuantity(),
          chain.customerSendQuantity(),
          chain.sampleAttemptCount(),
          chain.producedQuantity(),
          row.massProductionQuantity() + chain.internalDistributionQuantity() + chain.customerSendQuantity(),
          chain.itemName(),
          row.skuItemId(),
          packageId);
    }
  }

  private ProofSkuChainAggregate proofSkuChainAggregate(ProofSkuAggregate row) {
    long rootSampleItemId = rootSampleItemId(row.sourceSampleItemId());
    ProofSampleSource root = proofSampleSource(rootSampleItemId);
    ProofSampleSource current = proofSampleSource(row.sourceSampleItemId());
    List<Long> chainItemIds = sampleChainItemIds(rootSampleItemId);
    Long customerFileId =
        current != null && current.customerFileId() != null
            ? current.customerFileId()
            : root == null ? null : root.customerFileId();
    String itemName = root == null ? null : root.itemName();
    int sortOrder = current == null ? 0 : current.sortOrder();
    return new ProofSkuChainAggregate(
        sortOrder,
        defaultString(itemName, "パタン"),
        customerFileId,
        latestFeedbackItemId(chainItemIds),
        sampleAttemptCount(chainItemIds),
        sumProducedQuantity(chainItemIds),
        sumStockMovementQuantity(chainItemIds, "INTERNAL_DISTRIBUTION"),
        sumStockMovementQuantity(chainItemIds, "CUSTOMER_SEND"));
  }

  private long rootSampleItemId(long sampleItemId) {
    long current = sampleItemId;
    Set<Long> visited = new HashSet<>();
    while (visited.add(current)) {
      Long source =
          firstLong(
              """
              select source_sample_item_id
              from production_proof_sample_items
              where sample_item_id = ?
              """,
              current);
      if (source == null) {
        return current;
      }
      current = source;
    }
    return current;
  }

  private ProofSampleSource proofSampleSource(long sampleItemId) {
    List<ProofSampleSource> rows =
        jdbcTemplate.query(
            """
            select sample_item_id, sort_order, item_name, customer_file_id
            from production_proof_sample_items
            where sample_item_id = ?
            """,
            (rs, rowNum) ->
                new ProofSampleSource(
                    rs.getLong("sample_item_id"),
                    rs.getInt("sort_order"),
                    rs.getString("item_name"),
                    rs.getObject("customer_file_id", Long.class)),
            sampleItemId);
    return rows.isEmpty() ? null : rows.get(0);
  }

  private List<Long> sampleChainItemIds(long rootSampleItemId) {
    Long caseId =
        firstLong(
            """
            select case_id
            from production_proof_sample_items
            where sample_item_id = ?
            """,
            rootSampleItemId);
    if (caseId == null) {
      return List.of(rootSampleItemId);
    }
    Map<Long, List<Long>> children = new HashMap<>();
    jdbcTemplate.query(
        """
        select sample_item_id, source_sample_item_id
        from production_proof_sample_items
        where case_id = ?
        """,
        rs -> {
          Long sourceSampleItemId = rs.getObject("source_sample_item_id", Long.class);
          if (sourceSampleItemId != null) {
            children.computeIfAbsent(sourceSampleItemId, ignored -> new ArrayList<>()).add(rs.getLong("sample_item_id"));
          }
        },
        caseId);
    List<Long> itemIds = new ArrayList<>();
    collectSampleChain(rootSampleItemId, children, itemIds, new HashSet<>());
    return itemIds.isEmpty() ? List.of(rootSampleItemId) : itemIds;
  }

  private void collectSampleChain(
      long sampleItemId, Map<Long, List<Long>> children, List<Long> itemIds, Set<Long> visited) {
    if (!visited.add(sampleItemId)) {
      return;
    }
    itemIds.add(sampleItemId);
    for (Long childId : children.getOrDefault(sampleItemId, List.of())) {
      collectSampleChain(childId, children, itemIds, visited);
    }
  }

  private int sampleAttemptCount(List<Long> sampleItemIds) {
    return (int)
        countForSampleIds(
            """
            select count(*)
            from production_proof_sample_production_results
            where sample_item_id in (%s)
            """,
            sampleItemIds);
  }

  private int sumProducedQuantity(List<Long> sampleItemIds) {
    return sumForSampleIds(
        """
        select coalesce(sum(produced_quantity), 0)
        from production_proof_sample_production_results
        where sample_item_id in (%s)
        """,
        sampleItemIds);
  }

  private int sumStockMovementQuantity(List<Long> sampleItemIds, String movementType) {
    return sumForSampleIds(
        """
        select coalesce(sum(quantity), 0)
        from production_proof_sample_stock_movements
        where movement_type = ?
          and sample_item_id in (%s)
        """,
        sampleItemIds,
        movementType);
  }

  private Long latestFeedbackItemId(List<Long> sampleItemIds) {
    if (sampleItemIds.isEmpty()) {
      return null;
    }
    String placeholders = placeholders(sampleItemIds);
    List<Object> args = new ArrayList<>(sampleItemIds);
    List<Long> values =
        jdbcTemplate.query(
            "select feedback_item_id from production_proof_sample_feedback_items where sample_item_id in ("
                + placeholders
                + ") order by feedback_item_id desc",
            (rs, rowNum) -> rs.getLong(1),
            args.toArray());
    return values.isEmpty() ? null : values.get(0);
  }

  private int sumForSampleIds(String sqlTemplate, List<Long> sampleItemIds, Object... leadingArgs) {
    if (sampleItemIds.isEmpty()) {
      return 0;
    }
    List<Object> args = new ArrayList<>();
    Collections.addAll(args, leadingArgs);
    args.addAll(sampleItemIds);
    Integer value =
        jdbcTemplate.queryForObject(String.format(sqlTemplate, placeholders(sampleItemIds)), Integer.class, args.toArray());
    return value == null ? 0 : value;
  }

  private long countForSampleIds(String sqlTemplate, List<Long> sampleItemIds) {
    if (sampleItemIds.isEmpty()) {
      return 0;
    }
    Long value =
        jdbcTemplate.queryForObject(
            String.format(sqlTemplate, placeholders(sampleItemIds)), Long.class, sampleItemIds.toArray());
    return value == null ? 0 : value;
  }

  private static String placeholders(List<?> values) {
    return String.join(",", Collections.nCopies(values.size(), "?"));
  }

	  private void saveSkuItem(long packageId, SkuItemInput item, CurrentUser user) {
    boolean addedAfterProof = Boolean.TRUE.equals(item.isAddedAfterProof()) || item.sourceSampleItemId() == null;
    if (addedAfterProof) {
      requireRole(user, "ADMIN", "SALES_MANAGER");
      if (!hasText(item.addedReason())) {
        throw business(HttpStatus.BAD_REQUEST, "ADDED_SKU_REASON_REQUIRED", "追加SKU理由を入力してください。");
      }
    }
    Integer calculatedTotal = calculatedManufacturingTotal(item);
    Integer manufacturingTotal = calculatedTotal;
    if (item.manufacturingTotalQuantity() != null && !item.manufacturingTotalQuantity().equals(calculatedTotal)) {
      requireRole(user, "ADMIN", "SALES_MANAGER");
      if (!hasText(item.manufacturingTotalOverrideReason())) {
        throw business(
            HttpStatus.BAD_REQUEST,
            "MANUFACTURING_TOTAL_OVERRIDE_REASON_REQUIRED",
            "製造合計数を手修正する理由を入力してください。");
      }
      manufacturingTotal = item.manufacturingTotalQuantity();
    }
    if (item.skuItemId() == null) {
      jdbcTemplate.update(
	          """
	          insert into production_sku_items
	            (package_id, source_sample_item_id, sort_order, sku_code, jan_code, price_label_code, character_name,
	             pattern_name, product_name, mass_production_quantity, sample_tcp_quantity,
	             sample_movic_quantity, sample_licensor_quantity, extra_quantity,
	             manufacturing_total_quantity, manufacturing_total_override_reason,
	             carton_packing_quantity, carton_label_name, is_added_after_proof, added_reason,
	             excluded_from_production, excluded_reason, remark)
	          values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	          """,
	          packageId,
	          item.sourceSampleItemId(),
	          item.sortOrder() == null ? 0 : item.sortOrder(),
	          item.skuCode(),
	          item.janCode(),
	          item.priceLabelCode(),
	          item.characterName(),
          item.patternName(),
          item.productName(),
          item.massProductionQuantity(),
          item.sampleTcpQuantity(),
          item.sampleMovicQuantity(),
          item.sampleLicensorQuantity(),
          item.extraQuantity(),
          manufacturingTotal,
          item.manufacturingTotalOverrideReason(),
          item.cartonPackingQuantity(),
          item.cartonLabelName(),
          addedAfterProof,
          item.addedReason(),
          Boolean.TRUE.equals(item.excludedFromProduction()),
          item.excludedReason(),
          item.remark());
    } else {
      jdbcTemplate.update(
	          """
	          update production_sku_items
	          set sort_order = ?, sku_code = ?, jan_code = ?, price_label_code = ?, character_name = ?, pattern_name = ?,
	              product_name = ?, mass_production_quantity = ?, sample_tcp_quantity = ?,
              sample_movic_quantity = ?, sample_licensor_quantity = ?, extra_quantity = ?,
              manufacturing_total_quantity = ?, manufacturing_total_override_reason = ?,
              carton_packing_quantity = ?, carton_label_name = ?, is_added_after_proof = ?,
              added_reason = ?, excluded_from_production = ?, excluded_reason = ?, remark = ?
          where production_sku_item_id = ? and package_id = ?
          """,
          item.sortOrder() == null ? 0 : item.sortOrder(),
	          item.skuCode(),
	          item.janCode(),
	          item.priceLabelCode(),
	          item.characterName(),
          item.patternName(),
          item.productName(),
          item.massProductionQuantity(),
          item.sampleTcpQuantity(),
          item.sampleMovicQuantity(),
          item.sampleLicensorQuantity(),
          item.extraQuantity(),
          manufacturingTotal,
          item.manufacturingTotalOverrideReason(),
          item.cartonPackingQuantity(),
          item.cartonLabelName(),
          addedAfterProof,
          item.addedReason(),
          Boolean.TRUE.equals(item.excludedFromProduction()),
          item.excludedReason(),
          item.remark(),
          item.skuItemId(),
          packageId);
	    }
	  }

	  private void savePlateReleasePrintItem(long packageId, PlateReleasePrintItemInput item) {
	    String itemType = defaultString(item.itemType(), "OTHER");
	    String itemName = defaultString(item.itemName(), printItemTypeLabel(itemType));
	    String confirmationStatus = defaultString(item.customerConfirmationStatus(), "未確認");
	    String orderStatus = defaultString(item.orderStatus(), "未発注");
	    if (item.printItemId() == null || item.printItemId() <= 0) {
	      jdbcTemplate.update(
	          """
	          insert into production_plate_release_print_items
	            (package_id, item_type, item_name, customer_confirmation_status,
	             order_method, order_status, ordered_date, remark, sort_order)
	          values (?, ?, ?, ?, ?, ?, ?, ?, ?)
	          """,
	          packageId,
	          itemType,
	          itemName,
	          confirmationStatus,
	          item.orderMethod(),
	          orderStatus,
	          sqlDate(item.orderedDate()),
	          item.remark(),
	          item.sortOrder() == null ? 0 : item.sortOrder());
	    } else {
	      jdbcTemplate.update(
	          """
	          update production_plate_release_print_items
	          set item_type = ?, item_name = ?, customer_confirmation_status = ?,
	              order_method = ?, order_status = ?, ordered_date = ?, remark = ?, sort_order = ?
	          where production_plate_release_print_item_id = ? and package_id = ?
	          """,
	          itemType,
	          itemName,
	          confirmationStatus,
	          item.orderMethod(),
	          orderStatus,
	          sqlDate(item.orderedDate()),
	          item.remark(),
	          item.sortOrder() == null ? 0 : item.sortOrder(),
	          item.printItemId(),
	          packageId);
	    }
	  }

	  private static String printItemTypeLabel(String itemType) {
	    return switch (defaultString(itemType, "OTHER")) {
	      case "BOX" -> "BOX";
	      case "PRICE_LABEL_STICKER" -> "価格タグシール";
	      default -> "その他印刷品";
	    };
	  }

	  private long insertDeliveryPlan(long packageId, DeliveryPlanInput plan) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into production_delivery_plans
                    (package_id, delivery_type, delivery_address_id, desired_delivery_date,
                     planned_ship_date, planned_arrival_date, inspection_override_enabled,
                     inspection_type, inspection_site, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, packageId);
          statement.setString(2, defaultString(plan.deliveryType(), "MASS_PRODUCTION"));
          statement.setObject(3, plan.deliveryAddressId());
          statement.setDate(4, sqlDate(plan.desiredDeliveryDate()));
          statement.setDate(5, sqlDate(plan.plannedShipDate()));
          statement.setDate(6, sqlDate(plan.plannedArrivalDate()));
          statement.setBoolean(7, Boolean.TRUE.equals(plan.inspectionOverrideEnabled()));
          statement.setString(8, plan.inspectionType());
          statement.setString(9, plan.inspectionSite());
          statement.setString(10, defaultString(plan.status(), "PLANNED"));
          statement.setString(11, plan.remark());
          return statement;
        },
        keyHolder);
    return generatedId(keyHolder, "production_delivery_plan_id");
  }

  private ProductSpecificationDto specification(long packageId) {
    return jdbcTemplate.queryForObject(
        """
        select s.production_product_specification_id, s.package_id, p.case_id,
               s.source_quote_version_id, s.source_proof_request_id, s.spec_template_id,
               s.product_type, s.pattern_count, s.size_spec, s.material, s.print_method, s.packing_method,
               s.supplied_materials, s.manufacturing_notes, s.final_spec_note
        from production_product_specifications s
        join production_delivery_packages p
          on p.production_delivery_package_id = s.package_id
        where s.package_id = ?
        """,
        this::specification,
        packageId);
  }

  private List<SkuItemDto> skuItems(long packageId) {
    return jdbcTemplate.query(
        """
	        select s.production_sku_item_id, s.package_id, s.source_sample_item_id, s.source_feedback_item_id,
	               s.source_design_file_id, s.sort_order, s.sku_code, s.jan_code, s.price_label_code,
	               s.character_name, s.pattern_name,
               s.product_name, s.mass_production_quantity, s.sample_tcp_quantity, s.sample_movic_quantity,
               s.sample_licensor_quantity, s.extra_quantity, s.manufacturing_total_quantity,
               s.manufacturing_total_override_reason, s.carton_packing_quantity, s.carton_label_name,
               s.is_added_after_proof, s.added_reason, s.excluded_from_production, s.excluded_reason, s.remark,
               s.proof_sample_attempt_count, coalesce(s.proof_produced_quantity, 0) as proof_produced_quantity,
               coalesce(s.sample_tcp_quantity, 0) as proof_internal_distribution_quantity,
               coalesce(s.sample_licensor_quantity, 0) as proof_customer_send_quantity
        from production_sku_items s
        where s.package_id = ?
        order by s.sort_order, s.production_sku_item_id
        """,
        this::skuItem,
        packageId);
  }

  private ProductionRouteDto route(long packageId) {
    return jdbcTemplate.queryForObject(
        """
        select production_route_id, package_id, production_route_type, factory_id, factory_name,
               production_responsibility_type, shipment_destination_type, quotation_required,
               invoice_required, import_export_fee_required, material_supply_required,
               assembly_required, production_note
        from production_routes
        where package_id = ?
        """,
        this::route,
        packageId);
  }

  private List<DeliveryAddressDto> addresses(long packageId) {
    return jdbcTemplate.query(
        """
        select production_delivery_address_id, package_id, customer_address_id, address_type, recipient_company,
               recipient_department, recipient_name, postal_code, address, phone,
               delivery_start_date, delivery_end_date, delivery_quantity,
               source_stock_movement_id, desired_delivery_date, remark
        from production_delivery_addresses
        where package_id = ?
        order by case when address_type = 'MASS_PRODUCTION' then 0 else 1 end,
                 production_delivery_address_id
        """,
        this::address,
        packageId);
  }

  private List<DeliveryPlanDto> deliveryPlans(long packageId) {
    List<DeliveryPlanDto> plans =
        jdbcTemplate.query(
            """
            select production_delivery_plan_id, package_id, delivery_type, delivery_address_id,
                   desired_delivery_date, planned_ship_date, planned_arrival_date,
                   inspection_override_enabled, inspection_type, inspection_site, status, remark
            from production_delivery_plans
            where package_id = ?
            order by production_delivery_plan_id
            """,
            (rs, rowNum) -> deliveryPlan(rs),
            packageId);
    return plans.stream()
        .map(
            plan ->
                new DeliveryPlanDto(
                    plan.deliveryPlanId(),
                    plan.packageId(),
                    plan.deliveryType(),
                    plan.deliveryAddressId(),
                    plan.desiredDeliveryDate(),
                    plan.plannedShipDate(),
                    plan.plannedArrivalDate(),
                    plan.inspectionOverrideEnabled(),
                    plan.inspectionType(),
                    plan.inspectionSite(),
                    plan.status(),
                    plan.remark(),
                    deliveryPlanItems(plan.deliveryPlanId())))
        .toList();
  }

  private List<DeliveryPlanItemDto> deliveryPlanItems(long deliveryPlanId) {
    return jdbcTemplate.query(
        """
        select production_delivery_plan_item_id, delivery_plan_id, sku_item_id, quantity, carton_count,
               carton_no_from, carton_no_to, label_required, over_quantity_confirmed,
               over_quantity_reason, remark
        from production_delivery_plan_items
        where delivery_plan_id = ?
        order by production_delivery_plan_item_id
        """,
        this::deliveryPlanItem,
        deliveryPlanId);
  }

  private List<DeliveryOverviewKeyDto> deliveryOverviewKeys(long packageId) {
    return jdbcTemplate.query(
        """
        select delivery_overview_key_id, package_id, key_label, key_value, sort_order
        from production_delivery_overview_keys
        where package_id = ?
        order by sort_order, delivery_overview_key_id
        """,
        this::deliveryOverviewKey,
        packageId);
  }

  private List<DeliveryDetailItemDto> deliveryDetails(long packageId) {
    return jdbcTemplate.query(
        """
        select delivery_detail_item_id, package_id, goods_type, self_department,
               destination_address, quantity, purpose, remark, sort_order
        from production_delivery_detail_items
        where package_id = ?
        order by sort_order, delivery_detail_item_id
        """,
        this::deliveryDetail,
        packageId);
  }

  private List<CustomerRequirementDto> customerRequirements(long packageId) {
    return jdbcTemplate
        .query(
            """
            select customer_delivery_requirement_id, package_id, requirement_type, title,
                   description, sort_order
            from production_customer_delivery_requirements
            where package_id = ?
            order by sort_order, customer_delivery_requirement_id
            """,
            this::customerRequirement,
            packageId)
        .stream()
        .map(
            requirement ->
                new CustomerRequirementDto(
                    requirement.requirementId(),
                    requirement.packageId(),
                    requirement.requirementType(),
                    requirement.title(),
                    requirement.description(),
                    requirement.sortOrder(),
                    businessFiles("production_customer_requirement", String.valueOf(requirement.requirementId()))))
        .toList();
  }

  private List<ProductionSuppliedMaterialDto> suppliedMaterials(
      long packageId, long caseId, Long sourceQuoteVersionId) {
    Long quoteVersionId = quoteVersionIdForSuppliedMaterials(caseId, sourceQuoteVersionId);
    if (quoteVersionId == null) {
      return List.of();
    }
    GridSheetIdentity sheet = suppliedMaterialSourceSheet(caseId, quoteVersionId);
    if (sheet == null) {
      return List.of();
    }
    return jdbcTemplate.query(
        """
        select r.row_key,
               r.row_no,
               r.label,
               r.sort_order,
               max(case when c.source_field = 'suppliedMaterialFlag' or c.column_key = 'suppliedMaterialFlag'
                        then coalesce(nullif(cell.raw_value, ''), nullif(cell.calculated_value, '')) end) as supplied_flag,
               max(case when c.source_field = 'partName' or upper(c.column_ref) = 'B'
                        then coalesce(nullif(cell.raw_value, ''), nullif(cell.calculated_value, '')) end) as material_name,
               max(case when c.source_field = 'materialName' or upper(c.column_ref) = 'D'
                        then coalesce(nullif(cell.raw_value, ''), nullif(cell.calculated_value, '')) end) as material,
               max(case when c.source_field = 'size' or upper(c.column_ref) = 'G'
                        then coalesce(nullif(cell.raw_value, ''), nullif(cell.calculated_value, '')) end) as size_text,
               max(case when c.source_field = 'print' or upper(c.column_ref) = 'J'
                        then coalesce(nullif(cell.raw_value, ''), nullif(cell.calculated_value, '')) end) as print_text,
               max(case when c.source_field = 'process' or upper(c.column_ref) = 'Q'
                        then coalesce(nullif(cell.raw_value, ''), nullif(cell.calculated_value, '')) end) as process_text,
               max(case when c.source_field = 'processor' or upper(c.column_ref) = 'R'
                        then coalesce(nullif(cell.raw_value, ''), nullif(cell.calculated_value, '')) end) as order_target,
               max(case when c.source_field = 'orderQtyFormula' or upper(c.column_ref) = 'AC'
                        then coalesce(nullif(cell.raw_value, ''), nullif(cell.calculated_value, '')) end) as quantity_text,
               max(case when c.source_field = 'note' or upper(c.column_ref) = 'AJ'
                        then coalesce(nullif(cell.raw_value, ''), nullif(cell.calculated_value, '')) end) as quote_note,
               saved.remark
        from quote_cost_grid_workbook_rows r
        join quote_cost_grid_workbook_cells cell
          on cell.workbook_sheet_id = r.workbook_sheet_id
         and cell.row_key = r.row_key
        join quote_cost_grid_workbook_columns c
          on c.workbook_sheet_id = r.workbook_sheet_id
         and c.column_key = cell.column_key
        left join production_package_quote_supplied_materials saved
          on saved.package_id = ?
         and saved.source_grid_workbook_id = ?
         and saved.source_grid_sheet_name = ?
         and saved.source_row_key = r.row_key
        where r.workbook_sheet_id = ?
          and r.row_key <> 'summary'
        group by r.row_key, r.row_no, r.label, r.sort_order, saved.remark
        order by r.sort_order, r.row_no, r.row_key
        """,
        (rs, rowNum) ->
            new QuoteSuppliedMaterialSource(
                sheet.workbookId(),
                sheet.sheetName(),
                rs.getString("row_key"),
                rs.getInt("sort_order"),
                rs.getString("supplied_flag"),
                defaultString(rs.getString("material_name"), rs.getString("label")),
                materialSpec(
                    rs.getString("material"),
                    rs.getString("size_text"),
                    rs.getString("print_text"),
                    rs.getString("process_text")),
                decimalValue(rs.getString("quantity_text")),
                rs.getString("order_target"),
                rs.getString("quote_note"),
                rs.getString("remark")),
        packageId,
        sheet.workbookId(),
        sheet.sheetName(),
        sheet.sheetId())
        .stream()
        .filter(row -> truthy(row.suppliedFlag()))
        .map(row -> row.toDto(caseId))
        .toList();
  }

  private Long quoteVersionIdForSuppliedMaterials(long caseId, Long sourceQuoteVersionId) {
    if (sourceQuoteVersionId != null) {
      return sourceQuoteVersionId;
    }
    List<Long> current =
        jdbcTemplate.query(
            """
            select quote_version_id
            from quote_versions
            where case_id = ?
              and status = '現行'
            order by quote_version_id desc
            limit 1
            """,
            (rs, rowNum) -> rs.getLong("quote_version_id"),
            caseId);
    if (!current.isEmpty()) {
      return current.getFirst();
    }
    List<Long> latest =
        jdbcTemplate.query(
            """
            select quote_version_id
            from quote_versions
            where case_id = ?
            order by quote_version_id desc
            limit 1
            """,
            (rs, rowNum) -> rs.getLong("quote_version_id"),
            caseId);
    return latest.isEmpty() ? null : latest.getFirst();
  }

  private GridSheetIdentity suppliedMaterialSourceSheet(long caseId, long quoteVersionId) {
    List<GridSheetIdentity> sheets =
        jdbcTemplate.query(
            """
            select w.grid_workbook_id, s.workbook_sheet_id, s.sheet_name
            from quote_cost_grid_workbooks w
            join quote_cost_grid_workbook_sheets s
              on s.grid_workbook_id = w.grid_workbook_id
            where w.case_id = ?
              and w.quote_version_id = ?
              and s.sheet_role = 'cost_quantity'
            order by s.sort_order, s.workbook_sheet_id
            """,
            (rs, rowNum) ->
                new GridSheetIdentity(
                    rs.getLong("grid_workbook_id"),
                    rs.getLong("workbook_sheet_id"),
                    rs.getString("sheet_name")),
            caseId,
            quoteVersionId);
    if (sheets.isEmpty()) {
      return null;
    }
    QuantitySourceTargets targets =
        jdbcTemplate.queryForObject(
            "select actual_quantity, expected_quantity from core_cases where case_id = ?",
            (rs, rowNum) ->
                new QuantitySourceTargets(
                    rs.getObject("actual_quantity", Integer.class),
                    rs.getObject("expected_quantity", Integer.class)),
            caseId);
    Integer[] preferredQuantities = {targets.actualQuantity(), targets.expectedQuantity()};
    for (Integer target : preferredQuantities) {
      if (target == null || target <= 0) {
        continue;
      }
      for (GridSheetIdentity sheet : sheets) {
        if (Integer.valueOf(target).equals(parsePositiveInteger(sheet.sheetName()))) {
          return sheet;
        }
      }
    }
    GridSheetIdentity best = sheets.getFirst();
    Integer bestQuantity = parsePositiveInteger(best.sheetName());
    for (GridSheetIdentity sheet : sheets) {
      Integer quantity = parsePositiveInteger(sheet.sheetName());
      if (quantity != null && (bestQuantity == null || quantity < bestQuantity)) {
        best = sheet;
        bestQuantity = quantity;
      }
    }
    return best;
  }

  private static String materialSpec(String material, String size, String print, String process) {
    List<String> parts = new ArrayList<>();
    if (hasText(material)) parts.add(material);
    if (hasText(size)) parts.add(size);
    if (hasText(print)) parts.add(print);
    if (hasText(process)) parts.add(process);
    return parts.isEmpty() ? null : String.join(" / ", parts);
  }

  private static String suppliedMaterialsSummary(List<ProductionSuppliedMaterialDto> materials) {
    if (materials.isEmpty()) {
      return null;
    }
    List<String> lines = new ArrayList<>();
    for (ProductionSuppliedMaterialDto material : materials) {
      List<String> parts = new ArrayList<>();
      parts.add(defaultString(material.materialName(), "未命名支給資材"));
      if (hasText(material.materialSpec())) parts.add(material.materialSpec());
      if (material.quantity() != null) parts.add("数量 " + stripTrailingZeros(material.quantity()));
      if (hasText(material.orderTarget())) parts.add("発注先 / 加工方 " + material.orderTarget());
      if (hasText(material.remark())) parts.add("備考 " + material.remark());
      lines.add(String.join(" / ", parts));
    }
    return String.join("\n", lines);
  }

  private static BigDecimal decimalValue(String value) {
    if (!hasText(value)) {
      return null;
    }
    String normalized = value.replace(",", "").replaceAll("[^0-9.\\-]", "");
    if (!hasText(normalized) || "-".equals(normalized) || ".".equals(normalized)) {
      return null;
    }
    try {
      return new BigDecimal(normalized);
    } catch (NumberFormatException ignored) {
      return null;
    }
  }

  private static String stripTrailingZeros(BigDecimal value) {
    return value.stripTrailingZeros().toPlainString();
  }

  private static boolean truthy(String value) {
    if (!hasText(value)) {
      return false;
    }
    String normalized = value.trim().toLowerCase(Locale.ROOT);
    return Set.of("true", "1", "yes", "y", "on", "checked", "支給", "対象").contains(normalized);
  }

  private static Integer parsePositiveInteger(String value) {
    if (!hasText(value)) {
      return null;
    }
    try {
      int parsed = Integer.parseInt(value.trim().replace(",", ""));
      return parsed > 0 ? parsed : null;
    } catch (NumberFormatException ignored) {
      return null;
    }
  }

  private InspectionPlanDto inspectionPlan(long packageId) {
    return jdbcTemplate.queryForObject(
        """
        select production_inspection_plan_id, package_id, inspection_required, inspection_type,
               inspection_site, planned_inspection_date, inspection_note
        from production_inspection_plans
        where package_id = ?
        """,
        this::inspectionPlan,
        packageId);
  }

	  private List<DeliveryDocumentConfirmationDto> deliveryDocumentConfirmations(long packageId) {
	    return jdbcTemplate.query(
        """
        select delivery_document_confirmation_id, package_id, document_key, document_kind,
               delivery_address_id, document_title, delivery_date, confirmed_at, confirmed_by, status
        from production_delivery_document_confirmations
        where package_id = ?
        order by document_kind, delivery_document_confirmation_id
        """,
        (rs, rowNum) ->
            new DeliveryDocumentConfirmationDto(
                rs.getLong("delivery_document_confirmation_id"),
                rs.getLong("package_id"),
                rs.getString("document_key"),
                rs.getString("document_kind"),
                rs.getObject("delivery_address_id", Long.class),
                rs.getString("document_title"),
                date(rs, "delivery_date"),
                timestamp(rs, "confirmed_at"),
                rs.getObject("confirmed_by", Long.class),
                rs.getString("status")),
	        packageId);
	  }

	  private List<PlateReleasePrintItemDto> plateReleasePrintItems(long packageId) {
	    return jdbcTemplate
	        .query(
	            """
	            select production_plate_release_print_item_id, package_id, item_type, item_name,
	                   customer_confirmation_status, order_method, order_status, ordered_date,
	                   remark, sort_order
	            from production_plate_release_print_items
	            where package_id = ?
	            order by sort_order, production_plate_release_print_item_id
	            """,
	            (rs, rowNum) ->
	                new PlateReleasePrintItemDto(
	                    rs.getLong("production_plate_release_print_item_id"),
	                    rs.getLong("package_id"),
	                    rs.getString("item_type"),
	                    rs.getString("item_name"),
	                    rs.getString("customer_confirmation_status"),
	                    rs.getString("order_method"),
	                    rs.getString("order_status"),
	                    date(rs, "ordered_date"),
	                    rs.getString("remark"),
	                    rs.getInt("sort_order"),
	                    List.of()),
	            packageId)
	        .stream()
	        .map(
	            item ->
	                new PlateReleasePrintItemDto(
	                    item.printItemId(),
	                    item.packageId(),
	                    item.itemType(),
	                    item.itemName(),
	                    item.customerConfirmationStatus(),
	                    item.orderMethod(),
	                    item.orderStatus(),
	                    item.orderedDate(),
	                    item.remark(),
	                    item.sortOrder(),
	                    businessFiles(
	                        "production_plate_release_print_item",
	                        String.valueOf(item.printItemId()))))
	        .toList();
	  }

	  private ProductionPackageOutputItemDto outputItem(
	      SkuItemDto item, boolean showPrice, BigDecimal manufacturingUnitPrice) {
	    BigDecimal manufacturingAmount = null;
	    if (showPrice && manufacturingUnitPrice != null && item.manufacturingTotalQuantity() != null) {
	      manufacturingAmount = manufacturingUnitPrice.multiply(BigDecimal.valueOf(item.manufacturingTotalQuantity()));
	    }
	    return new ProductionPackageOutputItemDto(
	        item.skuItemId(),
	        item.skuCode(),
	        item.patternName(),
	        item.productName(),
	        item.priceLabelCode(),
	        item.massProductionQuantity(),
	        item.manufacturingTotalQuantity(),
	        item.plateReleaseFiles(),
	        showPrice ? manufacturingUnitPrice : null,
	        showPrice ? manufacturingAmount : null);
	  }

	  private BigDecimal manufacturingUnitPrice(long caseId) {
	    List<String> values =
	        jdbcTemplate.query(
	            """
	            select coalesce(nullif(cell.raw_value, ''), nullif(cell.calculated_value, '')) as price_text
	            from quote_versions qv
	            join quote_cost_grid_workbooks wb
	              on wb.quote_version_id = qv.quote_version_id
	             and wb.case_id = qv.case_id
	            join quote_cost_grid_workbook_sheets s
	              on s.grid_workbook_id = wb.grid_workbook_id
	             and s.sheet_role = 'cost_quantity'
	            join quote_cost_grid_workbook_rows r
	              on r.workbook_sheet_id = s.workbook_sheet_id
	             and r.row_key <> 'summary'
	            join quote_cost_grid_workbook_cells cell
	              on cell.workbook_sheet_id = r.workbook_sheet_id
	             and cell.row_key = r.row_key
	            join quote_cost_grid_workbook_columns c
	              on c.workbook_sheet_id = r.workbook_sheet_id
	             and c.column_key = cell.column_key
	            where qv.case_id = ?
	              and qv.status = '現行'
	              and (
	                c.source_field = 'unitPrice'
	                or c.column_key = 'unitPrice'
	                or upper(c.column_ref) = 'AF'
	              )
	            order by s.sort_order, r.sort_order, r.row_no, r.row_key
	            limit 1
	            """,
	            (rs, rowNum) -> rs.getString("price_text"),
	            caseId);
	    for (String value : values) {
	      BigDecimal decimal = decimalValue(value);
	      if (decimal != null) {
	        return decimal;
	      }
	    }
	    return null;
	  }

	  private static String outputTarget(String target) {
	    if (OUTPUT_TARGET_IN_HOUSE_FACTORY.equals(target)) {
	      return OUTPUT_TARGET_IN_HOUSE_FACTORY;
	    }
	    return OUTPUT_TARGET_THIRD_PARTY;
	  }

	  private static String outputTargetLabel(String target) {
	    return OUTPUT_TARGET_IN_HOUSE_FACTORY.equals(target) ? "自社工場向け" : "外部委託先向け";
	  }

	  private PackageIdentity packageIdentity(long packageId) {
    return jdbcTemplate.queryForObject(
        """
        select p.production_delivery_package_id, p.case_id, c.case_no,
               (select o.order_no
                from delivery_customer_orders o
                where o.case_id = p.case_id
                order by o.customer_order_id desc
                limit 1) as customer_order_no,
               (select o.received_status
                from delivery_customer_orders o
                where o.case_id = p.case_id
                order by o.customer_order_id desc
                limit 1) as customer_order_status,
               c.case_type, c.source_case_id, source_case.case_no as source_case_no,
               c.reprint_root_case_id, reprint_root.case_no as reprint_root_case_no, c.reprint_no,
               c.sales_user_id, sales_user.display_name as sales_user_name,
               c.customer_name, c.product_name, c.status as case_status, p.source_proof_request_id,
               p.spec_template_id, p.package_status, p.label_title, p.production_note, p.delivery_note, p.delivery_address_text,
               p.release_type, p.contact_filled_date, p.manufacturing_owner,
               p.color_print_instruction, p.contact_remark, p.bundle_count,
               p.carton_inner_count, p.delivery_note_type, p.custom_carton_label_required,
               p.packing_instruction, p.type_detail_text
        from production_delivery_packages p
        join core_cases c on c.case_id = p.case_id
        left join core_cases source_case on source_case.case_id = c.source_case_id
        left join core_cases reprint_root on reprint_root.case_id = c.reprint_root_case_id
        left join platform_users sales_user on sales_user.user_id = c.sales_user_id
        where p.production_delivery_package_id = ?
        """,
        (rs, rowNum) ->
            new PackageIdentity(
                rs.getLong("production_delivery_package_id"),
                rs.getLong("case_id"),
                rs.getString("case_no"),
                rs.getString("customer_order_no"),
                defaultString(rs.getString("customer_order_status"), "未受領"),
                defaultString(rs.getString("case_type"), "NEW"),
                rs.getObject("source_case_id", Long.class),
                rs.getString("source_case_no"),
                rs.getObject("reprint_root_case_id", Long.class),
                rs.getString("reprint_root_case_no"),
                rs.getObject("reprint_no", Integer.class),
                rs.getObject("sales_user_id", Long.class),
                rs.getString("sales_user_name"),
                rs.getString("customer_name"),
                rs.getString("product_name"),
                rs.getString("case_status"),
                rs.getObject("source_proof_request_id", Long.class),
                rs.getObject("spec_template_id", Long.class),
                rs.getString("package_status"),
	                rs.getString("label_title"),
	                rs.getString("production_note"),
                rs.getString("delivery_note"),
                rs.getString("delivery_address_text"),
                rs.getString("release_type"),
                rs.getDate("contact_filled_date") == null ? null : rs.getDate("contact_filled_date").toLocalDate().toString(),
                rs.getString("manufacturing_owner"),
                rs.getString("color_print_instruction"),
                rs.getString("contact_remark"),
                rs.getObject("bundle_count", Integer.class),
                rs.getObject("carton_inner_count", Integer.class),
                rs.getString("delivery_note_type"),
                rs.getBoolean("custom_carton_label_required"),
                rs.getString("packing_instruction"),
                rs.getString("type_detail_text")),
        packageId);
  }

  private void saveCustomerOrderNo(long caseId, String customerOrderNo) {
    jdbcTemplate.update(
        """
        insert into delivery_customer_orders (case_id, final_estimate_id, received_status)
        select ?, q.final_estimate_id, '未受領'
        from quote_final_estimates q
        where q.case_id = ?
          and not exists (select 1 from delivery_customer_orders where case_id = ?)
        order by q.final_estimate_id desc
        limit 1
        """,
        caseId,
        caseId,
        caseId);
    jdbcTemplate.update(
        """
        insert into delivery_customer_orders (case_id, received_status)
        select ?, '未受領'
        where not exists (select 1 from delivery_customer_orders where case_id = ?)
        """,
        caseId,
        caseId);
    jdbcTemplate.update(
        """
        update delivery_customer_orders
        set order_no = ?
        where case_id = ?
        order by customer_order_id desc
        limit 1
        """,
        customerOrderNo.trim(),
        caseId);
  }

  private long currentPackageId(long caseId) {
    List<Long> ids =
        jdbcTemplate.query(
            """
            select production_delivery_package_id
            from production_delivery_packages
            where case_id = ? and active_marker = 'CURRENT'
            order by production_delivery_package_id desc
            limit 1
            """,
            (rs, rowNum) -> rs.getLong("production_delivery_package_id"),
            caseId);
    if (ids.isEmpty()) {
      throw business(HttpStatus.NOT_FOUND, "PRODUCTION_PACKAGE_NOT_FOUND", "量産資料パッケージが見つかりません。");
    }
    return ids.get(0);
  }

  private void requirePackage(long packageId) {
    packageIdentity(packageId);
  }

  private RouteState routeState(long packageId) {
    return jdbcTemplate.queryForObject(
        """
        select production_route_type, factory_id, factory_name, shipment_destination_type
        from production_routes
        where package_id = ?
        """,
        (rs, rowNum) ->
            new RouteState(
                rs.getString("production_route_type"),
                rs.getObject("factory_id", Long.class),
                rs.getString("factory_name"),
                rs.getString("shipment_destination_type")),
        packageId);
  }

  private void validateRouteDestination(String routeType, String destinationType) {
    if (!hasText(routeType) || !hasText(destinationType)) {
      return;
    }
    boolean allowed =
        switch (routeType) {
          case "OVERSEAS_FACTORY" -> OVERSEAS_DESTINATIONS.contains(destinationType);
          case "OUTSOURCED_FACTORY" -> OUTSOURCED_DESTINATIONS.contains(destinationType);
          case "IN_HOUSE_FACTORY" -> IN_HOUSE_DESTINATIONS.contains(destinationType);
          default -> throw business(HttpStatus.BAD_REQUEST, "INVALID_PRODUCTION_ROUTE", "生産ルートが正しくありません。");
        };
    if (!allowed) {
      throw business(HttpStatus.BAD_REQUEST, "INVALID_SHIPMENT_DESTINATION", "発送先区分が正しくありません。");
    }
  }

  private Map<Long, Integer> skuManufacturingTotals(long packageId) {
    Map<Long, Integer> totals = new LinkedHashMap<>();
    jdbcTemplate
        .query(
            """
            select production_sku_item_id, manufacturing_total_quantity
            from production_sku_items
            where package_id = ?
            """,
            (rs, rowNum) -> Map.entry(rs.getLong("production_sku_item_id"), rs.getInt("manufacturing_total_quantity")),
            packageId)
        .forEach(entry -> totals.put(entry.getKey(), entry.getValue()));
    return totals;
  }

  private List<BusinessFileDto> businessFiles(String bizType, String bizId) {
    return jdbcTemplate.query(
        """
        select id, biz_type, biz_id, case_id, file_type, file_name, file_url, file_size,
               mime_type, storage_provider, storage_key, uploaded_by, uploaded_at, remark
        from business_files
        where biz_type = ? and biz_id = ?
        order by id desc
        """,
        this::businessFile,
        bizType,
        bizId);
  }

  private BusinessFileDto businessFile(ResultSet rs, int rowNum) throws SQLException {
    return new BusinessFileDto(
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
        rs.getString("remark"));
  }

  private ProductSpecificationDto specification(ResultSet rs, int rowNum) throws SQLException {
    long packageId = rs.getLong("package_id");
    long caseId = rs.getLong("case_id");
    Long sourceQuoteVersionId = rs.getObject("source_quote_version_id", Long.class);
    return new ProductSpecificationDto(
        rs.getLong("production_product_specification_id"),
        packageId,
        sourceQuoteVersionId,
        rs.getObject("source_proof_request_id", Long.class),
        rs.getObject("spec_template_id", Long.class),
        rs.getString("product_type"),
        rs.getObject("pattern_count", Integer.class),
        rs.getString("size_spec"),
        rs.getString("material"),
        rs.getString("print_method"),
        rs.getString("packing_method"),
        defaultString(suppliedMaterialsSummary(suppliedMaterials(packageId, caseId, sourceQuoteVersionId)), rs.getString("supplied_materials")),
        rs.getString("manufacturing_notes"),
        rs.getString("final_spec_note"));
  }

  private SkuItemDto skuItem(ResultSet rs, int rowNum) throws SQLException {
    return new SkuItemDto(
        rs.getLong("production_sku_item_id"),
        rs.getLong("package_id"),
        rs.getObject("source_sample_item_id", Long.class),
        rs.getObject("source_feedback_item_id", Long.class),
        rs.getObject("source_design_file_id", Long.class),
        rs.getObject("proof_sample_attempt_count", Integer.class),
        rs.getObject("proof_produced_quantity", Integer.class),
        rs.getObject("proof_internal_distribution_quantity", Integer.class),
        rs.getObject("proof_customer_send_quantity", Integer.class),
	        rs.getInt("sort_order"),
	        rs.getString("sku_code"),
	        rs.getString("jan_code"),
	        rs.getString("price_label_code"),
	        rs.getString("character_name"),
        rs.getString("pattern_name"),
        rs.getString("product_name"),
        rs.getObject("mass_production_quantity", Integer.class),
        rs.getObject("sample_tcp_quantity", Integer.class),
        rs.getObject("sample_movic_quantity", Integer.class),
        rs.getObject("sample_licensor_quantity", Integer.class),
        rs.getObject("extra_quantity", Integer.class),
        rs.getObject("manufacturing_total_quantity", Integer.class),
        rs.getString("manufacturing_total_override_reason"),
        rs.getObject("carton_packing_quantity", Integer.class),
        rs.getString("carton_label_name"),
        rs.getBoolean("is_added_after_proof"),
        rs.getString("added_reason"),
	        rs.getBoolean("excluded_from_production"),
	        rs.getString("excluded_reason"),
	        rs.getString("remark"),
	        businessFiles("production_sku_item", String.valueOf(rs.getLong("production_sku_item_id"))));
	  }

  private ProductionRouteDto route(ResultSet rs, int rowNum) throws SQLException {
    return new ProductionRouteDto(
        rs.getLong("production_route_id"),
        rs.getLong("package_id"),
        rs.getString("production_route_type"),
        rs.getObject("factory_id", Long.class),
        rs.getString("factory_name"),
        rs.getString("production_responsibility_type"),
        rs.getString("shipment_destination_type"),
        rs.getBoolean("quotation_required"),
        rs.getBoolean("invoice_required"),
        rs.getBoolean("import_export_fee_required"),
        rs.getBoolean("material_supply_required"),
        rs.getBoolean("assembly_required"),
        rs.getString("production_note"));
  }

  private DeliveryAddressDto address(ResultSet rs, int rowNum) throws SQLException {
    return new DeliveryAddressDto(
        rs.getLong("production_delivery_address_id"),
        rs.getLong("package_id"),
        rs.getObject("customer_address_id", Long.class),
        rs.getString("address_type"),
        rs.getString("recipient_company"),
        rs.getString("recipient_department"),
        rs.getString("recipient_name"),
        rs.getString("postal_code"),
        rs.getString("address"),
        rs.getString("phone"),
        date(rs, "delivery_start_date"),
        date(rs, "delivery_end_date"),
        rs.getObject("delivery_quantity", Integer.class),
        rs.getObject("source_stock_movement_id", Long.class),
        date(rs, "desired_delivery_date"),
        rs.getString("remark"));
  }

  private DeliveryPlanDto deliveryPlan(ResultSet rs) throws SQLException {
    return new DeliveryPlanDto(
        rs.getLong("production_delivery_plan_id"),
        rs.getLong("package_id"),
        rs.getString("delivery_type"),
        rs.getObject("delivery_address_id", Long.class),
        date(rs, "desired_delivery_date"),
        date(rs, "planned_ship_date"),
        date(rs, "planned_arrival_date"),
        rs.getBoolean("inspection_override_enabled"),
        rs.getString("inspection_type"),
        rs.getString("inspection_site"),
        rs.getString("status"),
        rs.getString("remark"),
        List.of());
  }

  private DeliveryPlanItemDto deliveryPlanItem(ResultSet rs, int rowNum) throws SQLException {
    return new DeliveryPlanItemDto(
        rs.getLong("production_delivery_plan_item_id"),
        rs.getLong("delivery_plan_id"),
        rs.getLong("sku_item_id"),
        rs.getInt("quantity"),
        rs.getObject("carton_count", Integer.class),
        rs.getObject("carton_no_from", Integer.class),
        rs.getObject("carton_no_to", Integer.class),
        rs.getBoolean("label_required"),
        rs.getBoolean("over_quantity_confirmed"),
        rs.getString("over_quantity_reason"),
        rs.getString("remark"));
  }

  private DeliveryOverviewKeyDto deliveryOverviewKey(ResultSet rs, int rowNum) throws SQLException {
    return new DeliveryOverviewKeyDto(
        rs.getLong("delivery_overview_key_id"),
        rs.getLong("package_id"),
        rs.getString("key_label"),
        rs.getString("key_value"),
        rs.getInt("sort_order"));
  }

  private DeliveryDetailItemDto deliveryDetail(ResultSet rs, int rowNum) throws SQLException {
    return new DeliveryDetailItemDto(
        rs.getLong("delivery_detail_item_id"),
        rs.getLong("package_id"),
        rs.getString("goods_type"),
        rs.getString("self_department"),
        rs.getString("destination_address"),
        rs.getObject("quantity", Integer.class),
        rs.getString("purpose"),
        rs.getString("remark"),
        rs.getInt("sort_order"));
  }

  private CustomerRequirementDto customerRequirement(ResultSet rs, int rowNum) throws SQLException {
    return new CustomerRequirementDto(
        rs.getLong("customer_delivery_requirement_id"),
        rs.getLong("package_id"),
        rs.getString("requirement_type"),
        rs.getString("title"),
        rs.getString("description"),
        rs.getInt("sort_order"),
        List.of());
  }

  private InspectionPlanDto inspectionPlan(ResultSet rs, int rowNum) throws SQLException {
    return new InspectionPlanDto(
        rs.getLong("production_inspection_plan_id"),
        rs.getLong("package_id"),
        rs.getBoolean("inspection_required"),
        rs.getString("inspection_type"),
        rs.getString("inspection_site"),
        date(rs, "planned_inspection_date"),
        rs.getString("inspection_note"));
  }

  private long count(String sql, Object... args) {
    Long count = jdbcTemplate.queryForObject(sql, Long.class, args);
    return count == null ? 0 : count;
  }

  private static long generatedId(KeyHolder keyHolder, String keyName) {
    Map<String, Object> keys = keyHolder.getKeys();
    if (keys != null && keys.get(keyName) instanceof Number value) {
      return value.longValue();
    }
    Number key = keyHolder.getKey();
    if (key == null) {
      throw new IllegalStateException("Generated key not found: " + keyName);
    }
    return key.longValue();
  }

  private String firstString(String sql, Object... args) {
    List<String> values = jdbcTemplate.query(sql, (rs, rowNum) -> rs.getString(1), args);
    return values.isEmpty() ? null : values.get(0);
  }

  private Long firstLong(String sql, Object... args) {
    List<Long> values = jdbcTemplate.query(sql, (rs, rowNum) -> rs.getObject(1, Long.class), args);
    return values.isEmpty() ? null : values.get(0);
  }

  private static Integer calculatedManufacturingTotal(SkuItemInput item) {
    return safe(item.sampleTcpQuantity())
        + safe(item.sampleMovicQuantity())
        + safe(item.sampleLicensorQuantity())
        + safe(item.massProductionQuantity())
        + safe(item.extraQuantity());
  }

  private static int safe(Integer value) {
    return value == null ? 0 : value;
  }

  private static Date sqlDate(String value) {
    return hasText(value) ? Date.valueOf(LocalDate.parse(value)) : null;
  }

  private static String customerAddressSummary(CustomerAddressDefault address) {
    List<String> lines = new ArrayList<>();
    String recipient = hasText(address.deliveryDestinationShortName()) ? address.deliveryDestinationShortName() : address.customerName();
    if (hasText(recipient)) {
      lines.add(recipient);
    }
    if (hasText(address.contactDepartment()) || hasText(address.contactName())) {
      lines.add(defaultString(address.contactDepartment(), "") + " " + defaultString(address.contactName(), ""));
    }
    if (hasText(address.postalCode())) {
      lines.add("〒" + address.postalCode());
    }
    if (hasText(address.address())) {
      lines.add(address.address());
    }
    if (hasText(address.phone())) {
      lines.add("TEL " + address.phone());
    }
    return String.join("\n", lines);
  }

  private static String date(ResultSet rs, String column) throws SQLException {
    return rs.getDate(column) == null ? null : rs.getDate(column).toLocalDate().toString();
  }

  private static String timestamp(ResultSet rs, String column) throws SQLException {
    return rs.getTimestamp(column) == null ? null : rs.getTimestamp(column).toInstant().toString();
  }

  private static List<Integer> parseQuantityList(String value) {
    if (!hasText(value)) {
      return List.of();
    }
    List<Integer> values = new ArrayList<>();
    for (String token : value.split(",")) {
      String trimmed = token.trim();
      if (trimmed.isEmpty()) {
        continue;
      }
      try {
        values.add(Integer.parseInt(trimmed));
      } catch (NumberFormatException ignored) {
        // Historical quantity candidates are best-effort display data.
      }
    }
    return values;
  }

  private static String defaultString(String value, String fallback) {
    return hasText(value) ? value : fallback;
  }

  private static <T> List<T> defaultList(List<T> values) {
    return values == null ? List.of() : values;
  }

  private static boolean hasText(String value) {
    return value != null && !value.isBlank();
  }

  private static ResponseStatusException business(HttpStatus status, String code, String message) {
    return new ResponseStatusException(status, code + ": " + message);
  }

  private void requireRole(CurrentUser user, String... roles) {
    String role = user == null ? null : user.roleCode();
    for (String allowed : roles) {
      if (allowed.equals(role)) {
        return;
      }
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "この操作を行う権限がありません。");
  }

  record PackageIdentity(
      long packageId,
      long caseId,
      String caseNo,
      String customerOrderNo,
      String customerOrderStatus,
      String caseType,
      Long sourceCaseId,
      String sourceCaseNo,
      Long reprintRootCaseId,
      String reprintRootCaseNo,
      Integer reprintNo,
      Long salesUserId,
      String salesUserName,
      String customerName,
      String productName,
      String caseStatus,
      Long sourceProofRequestId,
      Long specTemplateId,
      String packageStatus,
	      String labelTitle,
	      String productionNote,
      String deliveryNote,
      String deliveryAddressText,
      String releaseType,
      String contactFilledDate,
      String manufacturingOwner,
      String colorPrintInstruction,
      String contactRemark,
      Integer bundleCount,
      Integer cartonInnerCount,
      String deliveryNoteType,
      boolean customCartonLabelRequired,
      String packingInstruction,
      String typeDetailText) {}

  record SourceCase(
      long caseId,
      String caseNo,
      Long customerId,
      String customerName,
      Long customerContactId,
      Long salesUserId,
      String status,
      String quoteStatus,
      Integer quoteRoundNo,
      Long productId,
      Long specTemplateId,
      String productName,
      String productCategory,
      Integer expectedQuantity,
      Integer actualQuantity,
      String expectedQuantityCandidates,
      Integer styleCount,
      Date expectedDeliveryDate,
      Date expectedDeliveryStartDate,
      Date expectedDeliveryEndDate,
      String salesGroup,
      Long reprintRootCaseId) {}

  record SourceSkuSelectionRow(long skuItemId, boolean excludedFromProduction) {}

  record ReprintCaseInput(String reprintType, List<Long> selectedSkuItemIds, Long salesUserId) {}

  record SpecTemplateDefaults(
      long specTemplateId,
      String sizeSpec,
      String material,
      String printMethod,
      String packingMethod,
      String suppliedMaterials,
      String manufacturingNotes,
      String finalSpecNote,
      String labelTitle,
      String productionNote,
      String deliveryNote,
      String deliveryAddressText,
      String deliveryNoteType,
      boolean customCartonLabelRequired,
      String packingInstruction,
      String typeDetailText) {}

  record ReprintCaseDto(
      long caseId,
      String caseNo,
      Long customerId,
      String customerName,
      Long customerContactId,
      Long salesUserId,
      String salesUserName,
      String caseType,
      Long sourceCaseId,
      String sourceCaseNo,
      Long reprintRootCaseId,
      String reprintRootCaseNo,
      Integer reprintNo,
      String status,
      String statusLabel,
      String quoteStatus,
      String quoteStatusLabel,
      Integer quoteRoundNo,
      String productName,
      String productCategory,
      Integer expectedQuantity,
      Integer actualQuantity,
      List<Integer> expectedQuantityCandidates,
      Integer styleCount,
      String expectedDeliveryDate,
      String expectedDeliveryStartDate,
      String expectedDeliveryEndDate,
      String salesGroup,
      long packageId,
      String createdAt,
      String updatedAt) {}

  record SkuCopyRow(
      long skuItemId,
      Long sourceSampleItemId,
      Long sourceFeedbackItemId,
      Long sourceDesignFileId,
      Integer proofSampleAttemptCount,
	      Integer proofProducedQuantity,
	      int sortOrder,
	      String skuCode,
	      String janCode,
	      String priceLabelCode,
	      String characterName,
      String patternName,
      String productName,
      Integer massProductionQuantity,
      Integer sampleTcpQuantity,
      Integer sampleMovicQuantity,
      Integer sampleLicensorQuantity,
      Integer extraQuantity,
      Integer manufacturingTotalQuantity,
      String manufacturingTotalOverrideReason,
      Integer cartonPackingQuantity,
      String cartonLabelName,
      boolean addedAfterProof,
      String addedReason,
	      boolean excludedFromProduction,
	      String excludedReason,
	      String remark) {}

  record DeliveryAddressCopyRow(
      long addressId,
      Long customerAddressId,
      String addressType,
      String recipientCompany,
      String recipientDepartment,
      String recipientName,
      String postalCode,
      String address,
      String phone,
      Date deliveryStartDate,
      Date deliveryEndDate,
      Integer deliveryQuantity,
      Long sourceStockMovementId,
      Date desiredDeliveryDate,
      String remark) {}

  record DeliveryPlanCopyRow(
      long deliveryPlanId,
      String deliveryType,
      Long deliveryAddressId,
      Date desiredDeliveryDate,
      Date plannedShipDate,
      Date plannedArrivalDate,
      boolean inspectionOverrideEnabled,
      String inspectionType,
      String inspectionSite,
      String status,
      String remark) {}

  record DeliveryPlanItemCopyRow(
      long deliveryPlanId,
      long skuItemId,
      int quantity,
      Integer cartonCount,
      Integer cartonNoFrom,
      Integer cartonNoTo,
      boolean labelRequired,
      boolean overQuantityConfirmed,
      String overQuantityReason,
      String remark) {}

  record CustomerRequirementCopyRow(
      long requirementId,
      String requirementType,
      String title,
      String description,
      int sortOrder) {}

	  record DeliveryDocumentConfirmationCopyRow(
	      String documentKey,
	      String documentKind,
	      Long deliveryAddressId,
	      String documentTitle,
	      Date deliveryDate) {}

	  record PlateReleasePrintItemCopyRow(
	      long printItemId,
	      String itemType,
	      String itemName,
	      String customerConfirmationStatus,
	      String orderMethod,
	      String orderStatus,
	      Date orderedDate,
	      String remark,
	      int sortOrder) {}

  record RouteState(String productionRouteType, Long factoryId, String factoryName, String shipmentDestinationType) {}

  record ProofSkuAggregate(
      long skuItemId,
      long sourceSampleItemId,
      int massProductionQuantity) {}

  record ProofSampleCandidate(
      long sampleItemId,
      long rootSampleItemId,
      long proofRequestId,
      int roundNo,
      int sortOrder,
      String itemName,
      String customerRequirement,
      Long customerFileId,
      Long feedbackItemId,
      String decision,
      String feedbackReason,
      String feedbackComment) {
    boolean isBetterRepresentativeThan(ProofSampleCandidate current, long sourceProofRequestId) {
      int score = representativeScore(sourceProofRequestId);
      int currentScore = current.representativeScore(sourceProofRequestId);
      if (score != currentScore) {
        return score > currentScore;
      }
      if (roundNo != current.roundNo()) {
        return roundNo > current.roundNo();
      }
      return sampleItemId > current.sampleItemId();
    }

    private int representativeScore(long sourceProofRequestId) {
      if ("OK".equalsIgnoreCase(decision)) {
        return 3;
      }
      if (proofRequestId == sourceProofRequestId) {
        return 2;
      }
      return 1;
    }
  }

  record ProofSkuChainAggregate(
      int sortOrder,
      String itemName,
      Long customerFileId,
      Long feedbackItemId,
      int sampleAttemptCount,
      int producedQuantity,
      int internalDistributionQuantity,
      int customerSendQuantity) {}

  record ProofSampleSource(long sampleItemId, int sortOrder, String itemName, Long customerFileId) {}

  record ProofFactoryDefault(Long factoryId, String factoryName, String productionRouteType) {}

  record CustomerAddressDefault(
      String customerName,
      Long customerAddressId,
      String contactDepartment,
      String contactName,
      String postalCode,
      String address,
      String phone,
      String deliveryDestinationShortName) {}

  record SampleDeliverySource(
      long movementId,
      String movementType,
      String destinationName,
      int quantity,
      String movedDate,
      String operatorName,
      String remark) {}

  record ProductionDeliveryPackageDto(
      long packageId,
      long caseId,
      String caseNo,
      String customerOrderNo,
      String customerOrderStatus,
      String caseType,
      Long sourceCaseId,
      String sourceCaseNo,
      Long reprintRootCaseId,
      String reprintRootCaseNo,
      Integer reprintNo,
      Long salesUserId,
      String salesUserName,
      String customerName,
      String productName,
      String caseStatus,
      Long sourceProofRequestId,
      Long specTemplateId,
      String packageStatus,
	      String labelTitle,
	      String productionNote,
      String deliveryNote,
      String deliveryAddressText,
      String releaseType,
      String contactFilledDate,
      String manufacturingOwner,
      String colorPrintInstruction,
      String contactRemark,
      Integer bundleCount,
      Integer cartonInnerCount,
      String deliveryNoteType,
      boolean customCartonLabelRequired,
      String packingInstruction,
      String typeDetailText,
      ProductSpecificationDto specification,
      List<SkuItemDto> skuItems,
      ProductionRouteDto route,
      List<DeliveryAddressDto> addresses,
      List<DeliveryPlanDto> deliveryPlans,
      List<DeliveryOverviewKeyDto> deliveryOverviewKeys,
      List<DeliveryDetailItemDto> deliveryDetails,
	      List<CustomerRequirementDto> customerRequirements,
	      List<ProductionSuppliedMaterialDto> suppliedMaterials,
	      InspectionPlanDto inspectionPlan,
	      List<DeliveryDocumentConfirmationDto> deliveryDocumentConfirmations,
	      List<PlateReleasePrintItemDto> plateReleasePrintItems) {}

  record ProductSpecificationDto(
      long specificationId,
      long packageId,
      Long sourceQuoteVersionId,
      Long sourceProofRequestId,
      Long specTemplateId,
      String productType,
      Integer patternCount,
      String sizeSpec,
      String material,
      String printMethod,
      String packingMethod,
      String suppliedMaterials,
      String manufacturingNotes,
      String finalSpecNote) {}

  record SkuItemDto(
      long skuItemId,
      long packageId,
      Long sourceSampleItemId,
      Long sourceFeedbackItemId,
      Long sourceDesignFileId,
      Integer proofSampleAttemptCount,
      Integer proofProducedQuantity,
      Integer proofInternalDistributionQuantity,
      Integer proofCustomerSendQuantity,
	      int sortOrder,
	      String skuCode,
	      String janCode,
	      String priceLabelCode,
	      String characterName,
      String patternName,
      String productName,
      Integer massProductionQuantity,
      Integer sampleTcpQuantity,
      Integer sampleMovicQuantity,
      Integer sampleLicensorQuantity,
      Integer extraQuantity,
      Integer manufacturingTotalQuantity,
      String manufacturingTotalOverrideReason,
      Integer cartonPackingQuantity,
      String cartonLabelName,
      boolean isAddedAfterProof,
      String addedReason,
	      boolean excludedFromProduction,
	      String excludedReason,
	      String remark,
	      List<BusinessFileDto> plateReleaseFiles) {}

	  record PlateReleasePrintItemDto(
	      long printItemId,
	      long packageId,
	      String itemType,
	      String itemName,
	      String customerConfirmationStatus,
	      String orderMethod,
	      String orderStatus,
	      String orderedDate,
	      String remark,
	      int sortOrder,
	      List<BusinessFileDto> evidenceFiles) {}

	  record ProductionPackageOutputDto(
	      String target,
	      String targetLabel,
	      boolean showManufacturingPrice,
	      String labelTitle,
	      String caseNo,
	      String customerName,
	      String productName,
	      String factoryName,
	      List<ProductionPackageOutputItemDto> items) {}

	  @JsonInclude(JsonInclude.Include.NON_NULL)
	  record ProductionPackageOutputItemDto(
	      long skuItemId,
	      String skuCode,
	      String patternName,
	      String productName,
	      String priceLabelCode,
	      Integer massProductionQuantity,
	      Integer manufacturingTotalQuantity,
	      List<BusinessFileDto> plateReleaseFiles,
	      BigDecimal manufacturingUnitPrice,
	      BigDecimal manufacturingAmount) {}

  record ProductionRouteDto(
      long routeId,
      long packageId,
      String productionRouteType,
      Long factoryId,
      String factoryName,
      String productionResponsibilityType,
      String shipmentDestinationType,
      boolean quotationRequired,
      boolean invoiceRequired,
      boolean importExportFeeRequired,
      boolean materialSupplyRequired,
      boolean assemblyRequired,
      String productionNote) {}

  record DeliveryAddressDto(
      long addressId,
      long packageId,
      Long customerAddressId,
      String addressType,
      String recipientCompany,
      String recipientDepartment,
      String recipientName,
      String postalCode,
      String address,
      String phone,
      String deliveryStartDate,
      String deliveryEndDate,
      Integer deliveryQuantity,
      Long sourceStockMovementId,
      String desiredDeliveryDate,
      String remark) {}

  record DeliveryPlanDto(
      long deliveryPlanId,
      long packageId,
      String deliveryType,
      Long deliveryAddressId,
      String desiredDeliveryDate,
      String plannedShipDate,
      String plannedArrivalDate,
      boolean inspectionOverrideEnabled,
      String inspectionType,
      String inspectionSite,
      String status,
      String remark,
      List<DeliveryPlanItemDto> items) {}

  record DeliveryPlanItemDto(
      long deliveryPlanItemId,
      long deliveryPlanId,
      long skuItemId,
      int quantity,
      Integer cartonCount,
      Integer cartonNoFrom,
      Integer cartonNoTo,
      boolean labelRequired,
      boolean overQuantityConfirmed,
      String overQuantityReason,
      String remark) {}

  record DeliveryOverviewKeyDto(long overviewKeyId, long packageId, String keyLabel, String keyValue, int sortOrder) {}

  record DeliveryDetailItemDto(
      long detailItemId,
      long packageId,
      String goodsType,
      String selfDepartment,
      String destinationAddress,
      Integer quantity,
      String purpose,
      String remark,
      int sortOrder) {}

  record CustomerRequirementDto(
      long requirementId,
      long packageId,
      String requirementType,
      String title,
      String description,
      int sortOrder,
      List<BusinessFileDto> materials) {}

  record ProductionSuppliedMaterialDto(
      long sourceGridWorkbookId,
      String sourceGridSheetName,
      String sourceRowKey,
      long caseId,
      String materialName,
      String materialSpec,
      BigDecimal quantity,
      String orderTarget,
      String quoteNote,
      int sortOrder,
      String remark) {}

  record QuoteSuppliedMaterialSource(
      long sourceGridWorkbookId,
      String sourceGridSheetName,
      String sourceRowKey,
      int sortOrder,
      String suppliedFlag,
      String materialName,
      String materialSpec,
      BigDecimal quantity,
      String orderTarget,
      String quoteNote,
      String remark) {
    ProductionSuppliedMaterialDto toDto(long caseId) {
      return new ProductionSuppliedMaterialDto(
          sourceGridWorkbookId,
          sourceGridSheetName,
          sourceRowKey,
          caseId,
          defaultString(materialName, "未命名支給資材"),
          materialSpec,
          quantity,
          orderTarget,
          quoteNote,
          sortOrder,
          remark);
    }
  }

  record GridSheetIdentity(long workbookId, long sheetId, String sheetName) {}

  record QuantitySourceTargets(Integer actualQuantity, Integer expectedQuantity) {}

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

  record InspectionPlanDto(
      long inspectionPlanId,
      long packageId,
      boolean inspectionRequired,
      String inspectionType,
      String inspectionSite,
      String plannedInspectionDate,
      String inspectionNote) {}

  record DeliveryDocumentConfirmationDto(
      long confirmationId,
      long packageId,
      String documentKey,
      String documentKind,
      Long deliveryAddressId,
      String documentTitle,
      String deliveryDate,
      String confirmedAt,
      Long confirmedBy,
      String status) {}

	  record UpdatePackageInput(
	      String customerOrderNo,
	      String labelTitle,
	      String productionNote,
      String deliveryNote,
      String deliveryAddressText,
      String releaseType,
      String contactFilledDate,
      String manufacturingOwner,
      String colorPrintInstruction,
      String contactRemark,
      Integer bundleCount,
      Integer cartonInnerCount,
      String deliveryNoteType,
      Boolean customCartonLabelRequired,
      String packingInstruction,
      String typeDetailText) {}

  record UpdatePackageStatusInput(String status) {}

  record DeliveryDocumentConfirmationInput(
      String documentKey,
      String documentKind,
      Long deliveryAddressId,
      String documentTitle,
      String deliveryDate) {}

  record ProductSpecificationInput(
      String productType,
      Integer patternCount,
      String sizeSpec,
      String material,
      String printMethod,
      String packingMethod,
      String suppliedMaterials,
      String manufacturingNotes,
      String finalSpecNote) {}

  record ProductionRouteInput(
      String productionRouteType,
      Long factoryId,
      String factoryName,
      String productionResponsibilityType,
      String shipmentDestinationType,
      Boolean quotationRequired,
      Boolean invoiceRequired,
      Boolean importExportFeeRequired,
      Boolean materialSupplyRequired,
      Boolean assemblyRequired,
      String productionNote) {}

  record SkuItemsInput(List<SkuItemInput> items) {}

	  record SkuItemInput(
	      Long skuItemId,
	      Long sourceSampleItemId,
	      Integer sortOrder,
	      String skuCode,
	      String janCode,
	      String priceLabelCode,
	      String characterName,
      String patternName,
      String productName,
      Integer massProductionQuantity,
      Integer sampleTcpQuantity,
      Integer sampleMovicQuantity,
      Integer sampleLicensorQuantity,
      Integer extraQuantity,
      Integer manufacturingTotalQuantity,
      String manufacturingTotalOverrideReason,
      Integer cartonPackingQuantity,
      String cartonLabelName,
      Boolean isAddedAfterProof,
      String addedReason,
	      Boolean excludedFromProduction,
	      String excludedReason,
	      String remark) {}

	  record PlateReleasePrintItemsInput(List<PlateReleasePrintItemInput> items) {}

	  record PlateReleasePrintItemInput(
	      Long printItemId,
	      String itemType,
	      String itemName,
	      String customerConfirmationStatus,
	      String orderMethod,
	      String orderStatus,
	      String orderedDate,
	      String remark,
	      Integer sortOrder) {}

  record DeliveryAddressesInput(List<DeliveryAddressInput> addresses) {}

  record DeliveryAddressInput(
      Long addressId,
      Long customerAddressId,
      String addressType,
      String recipientCompany,
      String recipientDepartment,
      String recipientName,
      String postalCode,
      String address,
      String phone,
      String deliveryStartDate,
      String deliveryEndDate,
      Integer deliveryQuantity,
      String desiredDeliveryDate,
      String remark) {}

  record DeliveryPlansInput(List<DeliveryPlanInput> plans) {}

  record DeliveryPlanInput(
      String deliveryType,
      Long deliveryAddressId,
      String desiredDeliveryDate,
      String plannedShipDate,
      String plannedArrivalDate,
      Boolean inspectionOverrideEnabled,
      String inspectionType,
      String inspectionSite,
      String status,
      String remark,
      List<DeliveryPlanItemInput> items) {}

  record DeliveryPlanItemInput(
      Long skuItemId,
      Integer quantity,
      Integer cartonCount,
      Integer cartonNoFrom,
      Integer cartonNoTo,
      Boolean labelRequired,
      Boolean overQuantityConfirmed,
      String overQuantityReason,
      String remark) {}

  record DeliveryDetailsInput(
      String deliveryAddressText,
      List<DeliveryOverviewKeyInput> overviewKeys,
      List<DeliveryDetailItemInput> details) {}

  record DeliveryOverviewKeyInput(String keyLabel, String keyValue, Integer sortOrder) {}

  record DeliveryDetailItemInput(
      String goodsType,
      String selfDepartment,
      String destinationAddress,
      Integer quantity,
      String purpose,
      String remark,
      Integer sortOrder) {}

  record CustomerRequirementsInput(List<CustomerRequirementInput> requirements) {}

  record CustomerRequirementInput(
      Long requirementId,
      String requirementType,
      String title,
      String description,
      Integer sortOrder) {}

  record SuppliedMaterialsInput(List<SuppliedMaterialInput> items) {}

  record SuppliedMaterialInput(
      Long sourceGridWorkbookId,
      String sourceGridSheetName,
      String sourceRowKey,
      String remark) {}

  record InspectionPlanInput(
      Boolean inspectionRequired,
      String inspectionType,
      String inspectionSite,
      String plannedInspectionDate,
      String inspectionNote) {}

}
