package com.drcoffee.tcperp.production.api;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.drcoffee.tcperp.common.api.ApiError;
import com.drcoffee.tcperp.common.domain.CaseStatus;
import com.drcoffee.tcperp.common.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/production/v1")
class ProductionWorkflowController {
  private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();
  private static final String PROOF_REQUEST_CREATED = "PROOF_REQUEST_CREATED";
  private static final String PLATEMAKING_IN_PROGRESS = "PLATEMAKING_IN_PROGRESS";
  private static final String PROOF_SAMPLE_IN_PROGRESS = "PROOF_SAMPLE_IN_PROGRESS";
  private static final String PROOF_SAMPLE_SHIPPED = "PROOF_SAMPLE_SHIPPED";
  private static final String PROOF_SAMPLE_RECEIVING = "PROOF_SAMPLE_RECEIVING";
  private static final String REPROOF_REQUIRED = "REPROOF_REQUIRED";
  private static final String PROOF_APPROVED = "PROOF_APPROVED";
  private static final String WAITING_PLATE_RELEASE = "WAITING_PLATE_RELEASE";
  private static final String SALES_EFFECTIVE_RECEIVE = "SALES_EFFECTIVE_RECEIVE";
  private static final String INTERNAL_DISTRIBUTION = "INTERNAL_DISTRIBUTION";
  private static final String SALES_KEEP = "SALES_KEEP";
  private static final String CUSTOMER_SEND = "CUSTOMER_SEND";
  private static final String SAMPLE_NOT_REQUIRED = "SAMPLE_NOT_REQUIRED";
  private static final Set<String> EDITABLE_SAMPLE_STATUSES = Set.of("PLANNED", SAMPLE_NOT_REQUIRED);
  private static final Set<String> NON_PRODUCTION_SAMPLE_STATUSES = Set.of(SAMPLE_NOT_REQUIRED);
  private static final Set<String> PROOF_PATTERN_DECISIONS = Set.of("OK", "NG");
  private static final Set<String> STOCK_MOVEMENT_TYPES =
      Set.of(SALES_EFFECTIVE_RECEIVE, INTERNAL_DISTRIBUTION, SALES_KEEP, CUSTOMER_SEND);
  private final JdbcTemplate jdbcTemplate;

  ProductionWorkflowController(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @ExceptionHandler(ProofBusinessException.class)
  ResponseEntity<ApiError> handleProofBusinessException(
      ProofBusinessException exception, HttpServletRequest request) {
    return ResponseEntity.status(exception.status())
        .body(ApiError.of(exception.code(), exception.getMessage(), List.of(), request.getRequestURI()));
  }

  @GetMapping("/proofs")
  List<ProofListDto> proofs(CurrentUser user) {
    String scope = proofScopeSql(user);
    return jdbcTemplate.query(
        ("""
        select r.proof_request_id, r.management_no, r.case_id, c.case_no, c.customer_name,
               r.product_name, r.planned_delivery_date, r.status, r.assignee_name,
               f.factory_name, r.round_no,
               (select count(*) from production_proof_requests rp where rp.case_id = r.case_id and rp.round_no > 1) as reproof_count,
               exists(
                 select 1 from production_proof_requests fp
                 where fp.case_id = r.case_id and fp.round_no = 1
                   and fp.status <> 'PROOF_REQUEST_CREATED'
               ) as first_proof_done,
               r.reproof_reason_types
        from production_proof_requests r
        join core_cases c on c.case_id = r.case_id
        left join production_proof_handoffs h on h.proof_request_id = r.proof_request_id
        left join platform_factories f on f.factory_id = 1
        %s
        order by r.proof_request_id desc
        """).formatted(scope),
        this::proofList);
  }

  private String proofScopeSql(CurrentUser user) {
    if (user == null || "ADMIN".equals(user.roleCode()) || "SALES_MANAGER".equals(user.roleCode()) || "SALES".equals(user.roleCode())) {
      return "";
    }
    if ("PREPRESS".equals(user.roleCode())) {
      return "where r.status = 'PLATEMAKING_IN_PROGRESS'";
    }
    if ("FACTORY".equals(user.roleCode())) {
      return "where h.factory_share_status = '工場共有済み' and r.status <> 'PROOF_REQUEST_CREATED'";
    }
    return "where 1 = 0";
  }

  private static String escapeSql(String value) {
    return value == null ? "" : value.replace("'", "''");
  }

  private void requireProofVisible(String proofNo, CurrentUser user) {
    String role = user == null ? "ADMIN" : user.roleCode();
    if ("ADMIN".equals(role) || "SALES".equals(role) || "SALES_MANAGER".equals(role)) {
      return;
    }
    Long proofRequestId = parseLongOrNull(proofNo);
    List<ProofVisibility> rows =
        jdbcTemplate.query(
            """
            select r.proof_request_id, r.status, h.factory_share_status
            from production_proof_requests r
            left join production_proof_handoffs h on h.proof_request_id = r.proof_request_id
            where r.management_no = ? or (? is not null and r.proof_request_id = ?)
            """,
            (rs, rowNum) ->
                new ProofVisibility(
                    rs.getLong("proof_request_id"),
                    rs.getString("status"),
                    rs.getString("factory_share_status")),
            proofNo,
            proofRequestId,
            proofRequestId);
    if (rows.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "校正依頼が見つかりません。");
    }
    ProofVisibility proof = rows.getFirst();
    if ("PREPRESS".equals(role) && PLATEMAKING_IN_PROGRESS.equals(proof.status())) {
      return;
    }
    if ("FACTORY".equals(role)
        && "工場共有済み".equals(proof.factoryShareStatus())
        && !PROOF_REQUEST_CREATED.equals(proof.status())) {
      return;
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "現在のロールではこの校正依頼を表示できません。");
  }

  @GetMapping("/proofs/{proofNo}")
  ProofDetailDto proof(@PathVariable("proofNo") String proofNo, CurrentUser user) {
    requireProofVisible(proofNo, user);
    return proofDetail(proofNo);
  }

  private ProofDetailDto proof(String proofNo) {
    return proofDetail(proofNo);
  }

  private ProofDetailDto proofDetail(String proofNo) {
    Long proofRequestId = parseLongOrNull(proofNo);
    ProofMainDto main =
        jdbcTemplate.queryForObject(
            """
            select r.proof_request_id, r.management_no, r.case_id, c.case_no, c.customer_id, c.customer_name,
                   r.product_name, c.product_category, r.request_date, r.planned_delivery_date, r.planned_quantity,
                   r.color_setting_notes, r.shipping_address_notes, r.remark, r.status,
                   r.assignee_name, r.round_no, r.parent_proof_no, r.reproof_reason_types,
                   r.reproof_comment
            from production_proof_requests r
            join core_cases c on c.case_id = r.case_id
            where r.management_no = ? or (? is not null and r.proof_request_id = ?)
            """,
            this::proofMain,
            proofNo,
            proofRequestId,
            proofRequestId);
    ensureInitialProofSampleItems(main.proofRequestId(), main.caseId(), main.roundNo());
    return new ProofDetailDto(
        main,
        handoff(main.proofRequestId()),
        handoffFiles(main.proofRequestId()),
        receiving(main.proofRequestId()),
        sorting(main.proofRequestId()),
        feedback(main.proofRequestId()),
        sampleItems(main.proofRequestId()),
        sampleShipments(main.proofRequestId()),
        sampleStockMovements(main.proofRequestId()),
        requestFormRevisions(main.proofRequestId()),
        suppliedMaterials(main.proofRequestId()),
        proofRounds(main.caseId()));
  }

  @GetMapping("/proof-request-templates")
  List<ProofRequestTemplateSummaryDto> proofRequestTemplates(
      @RequestParam(value = "productCategory", required = false) String productCategory,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER", "PREPRESS", "FACTORY");
    String category = blankToNull(productCategory);
    return jdbcTemplate.query(
        """
        select template_id, template_name, owner_user_id, visibility, status,
               product_category, default_for_category, created_at, updated_at
        from production_proof_request_templates
        where status = 'ACTIVE'
          and (visibility = 'PUBLIC' or owner_user_id = ? or ? in ('ADMIN', 'SALES_MANAGER'))
          and (? is null or product_category is null or product_category = '' or product_category = ?)
        order by
          case when product_category = ? and default_for_category = true then 0 else 1 end,
          case when product_category = ? then 0 else 1 end,
          case when product_category is null or product_category = '' then 0 else 1 end,
          case when visibility = 'PUBLIC' then 0 else 1 end,
          template_id desc
        """,
        this::mapProofTemplateSummary,
        user == null ? null : user.userId(),
        user == null ? null : user.roleCode(),
        category,
        category,
        category,
        category);
  }

  @GetMapping("/proof-request-templates/{templateId}")
  ProofRequestTemplateDetailDto proofRequestTemplate(
      @PathVariable("templateId") long templateId, CurrentUser user) {
    ProofRequestTemplateSummaryDto template = proofTemplateSummary(templateId);
    requireProofTemplateReadable(template, user);
    return proofRequestTemplateDetail(templateId);
  }

  @PostMapping("/proof-request-templates")
  @ResponseStatus(HttpStatus.CREATED)
  ProofRequestTemplateDetailDto createProofRequestTemplate(
      @RequestBody SaveProofRequestTemplateInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into production_proof_request_templates
                    (template_name, owner_user_id, visibility, status, product_category, default_for_category)
                  values (?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          String productCategory = blankToNull(input.productCategory());
          statement.setString(1, defaultString(input.templateName(), "校正依頼書テンプレート"));
          statement.setObject(2, user == null ? null : user.userId());
          statement.setString(3, defaultString(input.visibility(), "PRIVATE"));
          statement.setString(4, defaultString(input.status(), "ACTIVE"));
          statement.setString(5, productCategory);
          statement.setBoolean(6, productCategory != null && Boolean.TRUE.equals(input.defaultForCategory()));
          return statement;
        },
        keyHolder);
    long templateId = keyHolder.getKey().longValue();
    normalizeTemplateCategoryDefault(templateId, input.productCategory(), input.defaultForCategory());
    replaceProofTemplateFields(templateId, input.fields());
    return proofRequestTemplate(templateId, user);
  }

  @PutMapping("/proof-request-templates/{templateId}")
  ProofRequestTemplateDetailDto updateProofRequestTemplate(
      @PathVariable("templateId") long templateId,
      @RequestBody SaveProofRequestTemplateInput input,
      CurrentUser user) {
    ProofRequestTemplateSummaryDto template = proofTemplateSummary(templateId);
    requireProofTemplateEditable(template, user);
    jdbcTemplate.update(
        """
        update production_proof_request_templates
        set template_name = ?, visibility = ?, status = ?,
            product_category = ?, default_for_category = ?, updated_at = current_timestamp
        where template_id = ?
        """,
        defaultString(input.templateName(), template.templateName()),
        defaultString(input.visibility(), template.visibility()),
        defaultString(input.status(), template.status()),
        blankToNull(input.productCategory()),
        blankToNull(input.productCategory()) != null && Boolean.TRUE.equals(input.defaultForCategory()),
        templateId);
    normalizeTemplateCategoryDefault(templateId, input.productCategory(), input.defaultForCategory());
    replaceProofTemplateFields(templateId, input.fields());
    return proofRequestTemplate(templateId, user);
  }

  @GetMapping("/proofs/{proofNo}/request-form")
  ProofRequestFormDto proofRequestForm(
      @PathVariable("proofNo") String proofNo,
      @RequestParam(value = "templateId", required = false) Long templateId,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER", "PREPRESS", "FACTORY");
    requireProofVisible(proofNo, user);
    long proofRequestId = proofRequestId(proofNo);
    String productCategory = proofProductCategory(proofRequestId);
    Long selectedTemplateId = templateId == null ? savedProofRequestTemplateId(proofRequestId) : templateId;
    if (selectedTemplateId == null) {
      selectedTemplateId = defaultProofRequestTemplateId(productCategory);
    }
    ProofRequestTemplateDetailDto template = proofRequestTemplateDetail(selectedTemplateId);
    requireProofTemplateAllowedForCategory(template.template(), productCategory);
    Map<String, ProofRequestFormValueDto> saved = savedProofRequestValues(proofRequestId);
    Map<String, String> upstreamDefaults = proofRequestFormDefaults(proofRequestId);
    List<ProofRequestFormValueDto> fields =
        template.fields().stream()
            .map(
                field -> {
                  ProofRequestFormValueDto value = saved.get(field.fieldKey());
                  String defaultValue = defaultString(upstreamDefaults.get(field.fieldKey()), field.defaultValue());
                  return new ProofRequestFormValueDto(
                      field.fieldKey(),
                      field.fieldLabel(),
                      field.valueType(),
                      field.dropdownCategoryKey(),
                      field.required(),
                      value == null ? defaultValue : value.valueText(),
                      value == null ? null : value.fileId(),
                      value == null ? null : value.fileName(),
                      field.placeholderText(),
                      field.sortOrder());
                })
            .toList();
    return new ProofRequestFormDto(
        template.template().templateId(),
        template.template().templateName(),
        template.template().productCategory(),
        template.template().defaultForCategory(),
        fields);
  }

  @PutMapping("/proofs/{proofNo}/request-form")
  ProofRequestFormDto saveProofRequestForm(
      @PathVariable("proofNo") String proofNo,
      @RequestBody SaveProofRequestFormInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER", "PREPRESS");
    long proofRequestId = proofRequestId(proofNo);
    requireProofRequestFormEditable(proofRequestId, user);
    String productCategory = proofProductCategory(proofRequestId);
    long templateId = input.templateId() == null ? defaultProofRequestTemplateId(productCategory) : input.templateId();
    ProofRequestTemplateDetailDto template = proofRequestTemplate(templateId, user);
    requireProofTemplateAllowedForCategory(template.template(), productCategory);
    Map<String, ProofRequestFormValueInput> values = new LinkedHashMap<>();
    if (input.fields() != null) {
      for (ProofRequestFormValueInput field : input.fields()) {
        values.put(field.fieldKey(), field);
      }
    }
    Map<String, Object> before = proofRequestValueSnapshot(proofRequestId);
    jdbcTemplate.update("delete from production_proof_request_values where proof_request_id = ?", proofRequestId);
    int sort = 1;
    for (ProofRequestTemplateFieldDto field : template.fields()) {
      ProofRequestFormValueInput value = values.get(field.fieldKey());
      jdbcTemplate.update(
          """
          insert into production_proof_request_values
            (proof_request_id, template_id, field_key, field_label, value_type, dropdown_category_key,
             value_text, file_id, sort_order, updated_by)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          """,
          proofRequestId,
          templateId,
          field.fieldKey(),
          field.fieldLabel(),
          field.valueType(),
          field.dropdownCategoryKey(),
          value == null ? null : value.valueText(),
          value == null ? null : value.fileId(),
          sort++,
          user == null ? null : user.userId());
    }
    syncProofRequestMainFields(proofRequestId, values);
    Map<String, Object> after = proofRequestValueSnapshot(proofRequestId);
    if (!before.equals(after)) {
      saveProofRequestFormRevision(proofRequestId, templateId, before, after, user);
    }
    return proofRequestForm(proofNo, templateId, user);
  }

  @PostMapping("/proofs/{proofNo}/reproof")
  @ResponseStatus(HttpStatus.CREATED)
  ReproofResultDto createReproof(
      @PathVariable("proofNo") String proofNo,
      @RequestBody ReproofInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    ProofRequestSource current =
        jdbcTemplate.queryForObject(
            """
            select proof_request_id, case_id, artwork_data_id, management_no, requested_by,
                   assignee_user_id, assignee_name, product_name, part_sizes_text, design_count,
                   planned_delivery_date, planned_quantity, direct_ship_flag, pattern_output_flag,
                   machine_mode, color_setting_notes, proof_arrival_desired_at, required_quantity,
                   accessories_notes, proof_spec_notes, shipping_address_notes, remark, round_no
            from production_proof_requests
            where management_no = ? or cast(proof_request_id as char) = ?
            """,
            this::proofSource,
            proofNo,
            proofNo);
    if (hasNextProofRound(current.proofRequestId())) {
      throw business(HttpStatus.CONFLICT, "REPROOF_ALREADY_EXISTS", "再校正依頼はすでに作成済みです。");
    }
    requireProofOperation(current.proofRequestId(), Set.of(REPROOF_REQUIRED));
    if (!hasReproofPattern(current.proofRequestId())) {
      throw business(HttpStatus.CONFLICT, "NO_REPROOF_PATTERN_ITEMS", "再校正対象の柄がありません。");
    }
    Integer nextRound =
        jdbcTemplate.queryForObject(
            "select coalesce(max(round_no), 0) + 1 from production_proof_requests where case_id = ?",
            Integer.class,
            current.caseId());
    String newProofNo = "%s-R%d".formatted(current.managementNo(), nextRound == null ? current.roundNo() + 1 : nextRound);
    String reasons = String.join(",", input.reasonTypes() == null ? List.of() : input.reasonTypes());
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into production_proof_requests
                    (case_id, artwork_data_id, management_no, request_date, requested_by,
                     assignee_user_id, assignee_name, product_name, part_sizes_text, design_count,
                     planned_delivery_date, planned_quantity, direct_ship_flag, pattern_output_flag,
                     machine_mode, color_setting_notes, proof_arrival_desired_at, required_quantity,
                     accessories_notes, proof_spec_notes, shipping_address_notes, remark, status,
                     round_no, previous_proof_id, parent_proof_no, reproof_reason_types, reproof_comment)
                  values (?, ?, ?, current_date, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PROOF_REQUEST_CREATED',
                          ?, ?, ?, ?, ?)
                  """,
                  new String[] {"proof_request_id"});
          statement.setLong(1, current.caseId());
          statement.setObject(2, current.artworkDataId());
          statement.setString(3, newProofNo);
          statement.setObject(4, current.requestedBy());
          statement.setObject(5, current.assigneeUserId());
          statement.setString(6, current.assigneeName());
          statement.setString(7, current.productName());
          statement.setString(8, current.partSizesText());
          statement.setObject(9, current.designCount());
          statement.setObject(10, input.desiredDueDate() == null || input.desiredDueDate().isBlank() ? current.plannedDeliveryDate() : LocalDate.parse(input.desiredDueDate()));
          statement.setString(11, input.sampleCount() == null ? current.plannedQuantity() : input.sampleCount().toString());
          statement.setBoolean(12, current.directShipFlag());
          statement.setBoolean(13, current.patternOutputFlag());
          statement.setString(14, current.machineMode());
          statement.setString(15, input.colorCount() == null ? current.colorSettingNotes() : input.colorCount() + "色");
          statement.setString(16, current.proofArrivalDesiredAt());
          statement.setString(17, current.requiredQuantity());
          statement.setString(18, current.accessoriesNotes());
          statement.setString(19, current.proofSpecNotes());
          statement.setString(20, current.shippingAddressNotes());
          statement.setString(21, defaultString(input.comment(), current.remark()));
          statement.setInt(22, nextRound == null ? current.roundNo() + 1 : nextRound);
          statement.setLong(23, current.proofRequestId());
          statement.setString(24, current.managementNo());
          statement.setString(25, reasons);
          statement.setString(26, input.comment());
          return statement;
        },
        keyHolder);
    long newProofRequestId = keyHolder.getKey().longValue();
    int copiedHandoffRows = jdbcTemplate.update(
        """
        insert into production_proof_handoffs
          (proof_request_id, case_id, prepress_status, factory_share_status, assignee_name,
           sample_factory_type, sample_factory_id, production_factory_type, production_factory_id,
           factories_same_flag, factory_selection_note)
        select ?, ?, '未依頼', '未共有', ?,
               sample_factory_type, sample_factory_id, production_factory_type, production_factory_id,
               factories_same_flag, factory_selection_note
        from production_proof_handoffs
        where proof_request_id = ?
        """,
        newProofRequestId,
        current.caseId(),
        current.assigneeName(),
        current.proofRequestId());
    if (copiedHandoffRows == 0) {
      jdbcTemplate.update(
          """
          insert into production_proof_handoffs
            (proof_request_id, case_id, prepress_status, factory_share_status, assignee_name)
          values (?, ?, '未依頼', '未共有', ?)
          """,
          newProofRequestId,
          current.caseId(),
          current.assigneeName());
    }
    if (!Boolean.FALSE.equals(input.copyFiles())) {
      copyProofFiles(current.proofRequestId(), newProofRequestId, current.caseId());
    }
    copyProofRequestFormValues(current.proofRequestId(), newProofRequestId, user);
    copyReproofPatternItems(current.proofRequestId(), newProofRequestId, current.caseId());
    copySuppliedMaterials(current.proofRequestId(), newProofRequestId, current.caseId(), user);
    Long receivingId = latestReceivingId(current.proofRequestId());
    if (receivingId != null) {
      jdbcTemplate.update(
          """
          insert into production_sample_feedback
            (proof_receiving_id, proof_request_id, case_id, decision, reasons, comment, registered_by)
          values (?, ?, ?, 'reproof', ?, ?, ?)
          """,
          receivingId,
          current.proofRequestId(),
          current.caseId(),
          reasons,
          input.comment(),
          user == null ? null : user.userId());
      jdbcTemplate.update(
          "update production_proof_receivings set status = '再校正', updated_at = current_timestamp where proof_receiving_id = ?",
          receivingId);
    }
    jdbcTemplate.update(
        """
        update production_proof_requests
        set status = 'REPROOF_REQUIRED', reproof_reason_types = ?, reproof_comment = ?
        where proof_request_id = ?
        """,
        reasons,
        input.comment(),
        current.proofRequestId());
    updateCaseStatus(current.caseId(), PROOF_REQUEST_CREATED, "再校正依頼作成 " + newProofNo);
    return new ReproofResultDto(newProofRequestId, newProofNo, nextRound == null ? current.roundNo() + 1 : nextRound, current.managementNo(), proof(newProofNo));
  }

  @PostMapping("/proof-handoffs/{proofRequestId}/send-prepress")
  ProofDetailDto sendPrepress(@PathVariable("proofRequestId") long proofRequestId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    requireReproofRoundHasCurrentPattern(proofRequestId);
    requireProofRequestArtworkFields(proofRequestId);
    jdbcTemplate.update(
        """
        update production_proof_handoffs
        set prepress_status = '制版依頼済み', updated_at = current_timestamp
        where proof_request_id = ?
        """,
        proofRequestId);
    updateProofStatus(proofRequestId, PLATEMAKING_IN_PROGRESS, "制版へ送信");
    NotificationContext context = notificationContext(proofRequestId);
    createRoleNotifications(
        "PREPRESS",
        "制版依頼が届きました",
        "%s / %s".formatted(context.caseNo(), context.productName()),
        "proof",
        String.valueOf(proofRequestId),
        "/proofs/%s/prepress".formatted(context.proofNo()),
        user);
    return proof(String.valueOf(proofRequestId));
  }

  @PostMapping("/proof-handoffs/{proofRequestId}/return-sales")
  ProofDetailDto returnToSalesPreparation(@PathVariable("proofRequestId") long proofRequestId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    requireProofOperation(proofRequestId, Set.of(PLATEMAKING_IN_PROGRESS));
    jdbcTemplate.update(
        """
        update production_proof_handoffs
        set prepress_status = '営業差戻し', factory_share_status = '未共有',
            shared_at = null, shared_by = null,
            prepress_material_checked_flag = false,
            prepress_material_checked_at = null,
            prepress_material_checked_by = null,
            updated_at = current_timestamp
        where proof_request_id = ?
        """,
        proofRequestId);
    updateProofStatus(proofRequestId, PROOF_REQUEST_CREATED, "営業へ差し戻し・校正依頼準備中");
    return proof(String.valueOf(proofRequestId));
  }

  @PostMapping("/proof-handoffs/{proofRequestId}/confirm-materials")
  ProofDetailDto confirmPrepressMaterials(@PathVariable("proofRequestId") long proofRequestId, CurrentUser user) {
    requireRole(user, "ADMIN", "PREPRESS", "SALES_MANAGER");
    requireProofOperation(proofRequestId, Set.of(PLATEMAKING_IN_PROGRESS));
    jdbcTemplate.update(
        """
        update production_proof_handoffs
        set prepress_material_checked_flag = true,
            prepress_material_checked_at = current_timestamp,
            prepress_material_checked_by = ?,
            updated_at = current_timestamp
        where proof_request_id = ?
        """,
        user == null ? null : user.userId(),
        proofRequestId);
    return proof(String.valueOf(proofRequestId));
  }

  @PostMapping("/proof-handoffs/{proofRequestId}/share-factory")
  ProofDetailDto shareFactory(
      @PathVariable("proofRequestId") long proofRequestId,
      @RequestBody(required = false) ShareFactoryInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "PREPRESS", "SALES_MANAGER");
    requirePrepressMaterialsChecked(proofRequestId);
    Long sampleFactoryId = input == null ? null : input.sampleFactoryId();
    Long productionFactoryId =
        input == null || Boolean.TRUE.equals(input.factoriesSame()) ? sampleFactoryId : input.productionFactoryId();
    if (sampleFactoryId == null) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "サンプル工場を入力してください。");
    }
    FactoryIdentity sampleFactory = requireSelfFactory(sampleFactoryId);
    if (productionFactoryId == null) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "量産工場を入力してください。");
    }
    FactoryIdentity productionFactory = requireSelfFactory(productionFactoryId);
    boolean factoriesSame = input == null || Boolean.TRUE.equals(input.factoriesSame());
    String sampleFactoryType = sampleFactory.factoryType();
    String productionFactoryType = productionFactory.factoryType();
    jdbcTemplate.update(
        """
        update production_proof_handoffs
        set factory_share_status = '工場共有済み', shared_at = current_timestamp,
            shared_by = ?, sample_factory_type = ?, sample_factory_id = ?,
            production_factory_type = ?, production_factory_id = ?, factories_same_flag = ?,
            factory_selection_note = ?, updated_at = current_timestamp
        where proof_request_id = ?
        """,
        user == null ? null : user.userId(),
        sampleFactoryType,
        sampleFactoryId,
        productionFactoryType,
        productionFactoryId,
        factoriesSame,
        blankToNull(input == null ? null : input.factorySelectionNote()),
        proofRequestId);
    updateProofStatus(proofRequestId, PROOF_SAMPLE_IN_PROGRESS, "工場へ共有");
    NotificationContext context = notificationContext(proofRequestId);
    createRoleNotifications(
        "FACTORY",
        "校正サンプル制作依頼が届きました",
        "%s / %s / %s".formatted(context.caseNo(), context.productName(), sampleFactory.factoryName()),
        "proof",
        String.valueOf(proofRequestId),
        "/proofs/%s/factory".formatted(context.proofNo()),
        user);
    return proof(String.valueOf(proofRequestId));
  }

  @PostMapping("/proof-receivings/{proofReceivingId}/feedback")
  @ResponseStatus(HttpStatus.CREATED)
  ProofDetailDto sampleFeedback(
      @PathVariable("proofReceivingId") long proofReceivingId,
      @RequestBody SampleFeedbackInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    Long proofRequestId =
        jdbcTemplate.queryForObject(
            "select proof_request_id from production_proof_receivings where proof_receiving_id = ?",
            Long.class,
            proofReceivingId);
    Long caseId =
        jdbcTemplate.queryForObject(
            "select case_id from production_proof_receivings where proof_receiving_id = ?",
            Long.class,
            proofReceivingId);
    if (formalProductionPackageExists(proofRequestId)) {
      throw business(HttpStatus.FORBIDDEN, "PROOF_FORMAL_PRODUCTION_LOCKED", "正式生産用データが確定済みのため、校正依頼書は編集できません。");
    }
    jdbcTemplate.update(
        """
        insert into production_sample_feedback
          (proof_receiving_id, proof_request_id, case_id, decision, reasons, comment, registered_by)
        values (?, ?, ?, ?, ?, ?, ?)
        """,
        proofReceivingId,
        proofRequestId,
        caseId,
        input.decision(),
        input.reasons(),
        input.comment(),
        user == null ? null : user.userId());
    if ("ok".equals(input.decision())) {
      updateProofOnlyStatus(proofRequestId, PROOF_APPROVED);
      updateCaseStatus(caseId, WAITING_PLATE_RELEASE, "サンプルOK・下版待ち");
      ensureProductionDeliveryPackage(caseId, proofRequestId, user);
      jdbcTemplate.update(
          "update production_proof_receivings set status = 'OK', updated_at = current_timestamp where proof_receiving_id = ?",
          proofReceivingId);
    } else if ("reproof".equals(input.decision())) {
      updateProofOnlyStatus(proofRequestId, REPROOF_REQUIRED);
      updateCaseStatus(caseId, REPROOF_REQUIRED, "再校正");
      jdbcTemplate.update(
          "update production_proof_receivings set status = '再校正', updated_at = current_timestamp where proof_receiving_id = ?",
          proofReceivingId);
    }
    return proof(String.valueOf(proofRequestId));
  }

  @PutMapping("/proofs/{proofNo}/sample-items")
  ProofDetailDto saveSampleItems(
      @PathVariable("proofNo") String proofNo,
      @RequestBody SaveSampleItemsInput input,
      CurrentUser user) {
    ProofIdentity identity = proofIdentity(proofNo);
    requireProofRequestFormEditable(identity.proofRequestId(), user);
    Set<Long> keepIds = new LinkedHashSet<>();
    int fallbackSort = 1;
    if (input.items() != null) {
      for (SaveSampleItemInput item : input.items()) {
        int itemIndex = fallbackSort - 1;
        int sortOrder = item.sortOrder() == null ? fallbackSort * 10 : item.sortOrder();
        fallbackSort++;
        if (item.sampleItemId() == null) {
          String status = editableSampleStatus(item.status());
          requireSampleNotRequiredChangeNote(status, item.customerRequirement());
          Integer plannedQuantity = samplePlannedQuantity(item);
          KeyHolder keyHolder = new GeneratedKeyHolder();
          jdbcTemplate.update(
              connection -> {
                var statement =
                    connection.prepareStatement(
                        """
                        insert into production_proof_sample_items
                          (proof_request_id, case_id, item_name, customer_requirement,
                           customer_file_id, planned_quantity, status, sort_order)
                        values (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        Statement.RETURN_GENERATED_KEYS);
                statement.setLong(1, identity.proofRequestId());
                statement.setLong(2, identity.caseId());
                statement.setString(3, defaultString(item.itemName(), samplePatternName(itemIndex)));
                statement.setString(4, item.customerRequirement());
                statement.setObject(5, item.customerFileId());
                statement.setObject(6, plannedQuantity);
                statement.setString(7, status);
                statement.setInt(8, sortOrder);
                return statement;
              },
              keyHolder);
          long sampleItemId = keyHolder.getKey().longValue();
          keepIds.add(sampleItemId);
          saveSampleItemColors(sampleItemId, identity, item.colorCandidates());
        } else {
          String status = editableSampleStatus(item.status());
          requireSampleNotRequiredChangeNote(status, item.customerRequirement());
          Integer plannedQuantity = samplePlannedQuantity(item);
          jdbcTemplate.update(
              """
              update production_proof_sample_items
              set item_name = ?, customer_requirement = ?, customer_file_id = ?,
                  planned_quantity = ?, status = ?, sort_order = ?
              where sample_item_id = ? and proof_request_id = ?
              """,
              defaultString(item.itemName(), samplePatternName(itemIndex)),
              item.customerRequirement(),
              item.customerFileId(),
              plannedQuantity,
              status,
              sortOrder,
              item.sampleItemId(),
              identity.proofRequestId());
          saveSampleItemColors(item.sampleItemId(), identity, item.colorCandidates());
          keepIds.add(item.sampleItemId());
        }
      }
    }
    for (Long existingId : sampleItemIds(identity.proofRequestId())) {
      if (!keepIds.contains(existingId)) {
        deleteSampleItem(existingId);
      }
    }
    return proof(proofNo);
  }

  private Integer samplePlannedQuantity(SaveSampleItemInput item) {
    if (item.colorCandidates() == null || item.colorCandidates().isEmpty()) {
      return item.plannedQuantity();
    }
    int total = 0;
    for (SaveSampleItemColorInput color : item.colorCandidates()) {
      if (blankToNull(color.colorName()) == null) {
        continue;
      }
      total += requireNonNegative(color.plannedQuantity());
    }
    return total;
  }

  private void saveSampleItemColors(
      long sampleItemId, ProofIdentity identity, List<SaveSampleItemColorInput> colors) {
    jdbcTemplate.update("delete from production_proof_sample_item_colors where sample_item_id = ?", sampleItemId);
    if (colors == null || colors.isEmpty()) {
      return;
    }
    boolean finalSelected = false;
    int fallbackSort = 1;
    for (SaveSampleItemColorInput color : colors) {
      String colorName = blankToNull(color.colorName());
      if (colorName == null) {
        continue;
      }
      boolean selected = Boolean.TRUE.equals(color.finalSelected());
      if (selected && finalSelected) {
        throw business(HttpStatus.BAD_REQUEST, "PROOF_COLOR_FINAL_SELECTION_DUPLICATED", "最終採用色は1つの柄につき1色だけ選択してください。");
      }
      finalSelected = finalSelected || selected;
      jdbcTemplate.update(
          """
          insert into production_proof_sample_item_colors
            (sample_item_id, proof_request_id, case_id, color_name, planned_quantity, final_selected, sort_order)
          values (?, ?, ?, ?, ?, ?, ?)
          """,
          sampleItemId,
          identity.proofRequestId(),
          identity.caseId(),
          colorName,
          requireNonNegative(color.plannedQuantity()),
          selected,
          color.sortOrder() == null ? fallbackSort * 10 : color.sortOrder());
      fallbackSort++;
    }
  }

  @PostMapping("/proofs/{proofNo}/sample-shipments")
  @ResponseStatus(HttpStatus.CREATED)
  ProofDetailDto createSampleShipment(
      @PathVariable("proofNo") String proofNo,
      @RequestBody SaveSampleShipmentInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "FACTORY");
    ProofIdentity proof = proofIdentity(proofNo);
    requireProofOperation(proof.proofRequestId(), Set.of(PROOF_SAMPLE_IN_PROGRESS));
    SampleItemIdentity item = sampleItemIdentity(input.sampleItemId());
    if (item.proofRequestId() != proof.proofRequestId()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "指定された柄はこの校正依頼に紐づいていません。");
    }
    if (!sampleRequiresProduction(input.sampleItemId())) {
      throw business(HttpStatus.BAD_REQUEST, "PROOF_SAMPLE_NOT_PRODUCTION_TARGET", "サンプル提出不要または前回引き継ぎの柄は発送登録できません。");
    }
    int quantity = requirePositive(input.quantity());
    SampleColorIdentity color = sampleColorIdentity(input.colorCandidateId(), input.sampleItemId(), proof.proofRequestId());
    String destinationType = defaultString(input.destinationType(), "SALES");
    validateShipmentDestinationType(destinationType);
    insertSampleShipment(
        proof,
        input.sampleItemId(),
        color.colorCandidateId(),
        color.colorName(),
        destinationType,
        input.recipientName(),
        quantity,
        input.shippedDate(),
        input.trackingNo(),
        input.deliveryCompany(),
        input.remark(),
        user);
    return proof(proofNo);
  }

  @PostMapping("/proofs/{proofNo}/sample-shipments/batch")
  @ResponseStatus(HttpStatus.CREATED)
  @Transactional
  ProofDetailDto createSampleShipmentBatch(
      @PathVariable("proofNo") String proofNo,
      @RequestBody SaveSampleShipmentBatchInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "FACTORY");
    ProofIdentity proof = proofIdentity(proofNo);
    requireProofOperation(proof.proofRequestId(), Set.of(PROOF_SAMPLE_IN_PROGRESS));
    String destinationType = defaultString(input.destinationType(), "SALES");
    validateShipmentDestinationType(destinationType);
    int created = 0;
    if (input.items() != null) {
      for (SaveSampleShipmentBatchItemInput item : input.items()) {
        if (item.quantity() == null || item.quantity() == 0) {
          continue;
        }
        if (item.sampleItemId() == null) {
          throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "校正品IDを入力してください。");
        }
        int quantity = requirePositive(item.quantity());
        SampleItemIdentity sampleItem = sampleItemIdentity(item.sampleItemId());
        if (sampleItem.proofRequestId() != proof.proofRequestId()) {
          throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "指定された柄はこの校正依頼に紐づいていません。");
        }
        if (!sampleRequiresProduction(item.sampleItemId())) {
          continue;
        }
        SampleColorIdentity color = sampleColorIdentity(item.colorCandidateId(), item.sampleItemId(), proof.proofRequestId());
        insertSampleShipment(
            proof,
            item.sampleItemId(),
            color.colorCandidateId(),
            color.colorName(),
            destinationType,
            input.recipientName(),
            quantity,
            input.shippedDate(),
            input.trackingNo(),
            input.deliveryCompany(),
            input.remark(),
            user);
        created++;
      }
    }
    if (created == 0) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "発送数量を1件以上入力してください。");
    }
    return proof(proofNo);
  }

  @PostMapping("/proofs/{proofNo}/factory-complete")
  ProofDetailDto completeFactoryProofSampleAndShipment(
      @PathVariable("proofNo") String proofNo,
      CurrentUser user) {
    requireRole(user, "ADMIN", "FACTORY");
    ProofIdentity proof = proofIdentity(proofNo);
    requireProofOperation(proof.proofRequestId(), Set.of(PROOF_SAMPLE_IN_PROGRESS));
    updateProofStatus(proof.proofRequestId(), PROOF_SAMPLE_RECEIVING, "校正サンプル制作完了");
    return proof(proofNo);
  }

  private void validateShipmentDestinationType(String destinationType) {
    if (!"CUSTOMER".equals(destinationType) && !"SALES".equals(destinationType)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "発送先区分を正しく選択してください。");
    }
  }

  private void insertSampleShipment(
      ProofIdentity proof,
      Long sampleItemId,
      Long colorCandidateId,
      String colorName,
      String destinationType,
      String recipientName,
      int quantity,
      String shippedDate,
      String trackingNo,
      String deliveryCompany,
      String remark,
      CurrentUser user) {
    jdbcTemplate.update(
        """
        insert into production_proof_sample_shipments
          (proof_request_id, sample_item_id, color_candidate_id, color_name, case_id, destination_type, recipient_name,
           quantity, shipped_date, tracking_no, delivery_company, remark, created_by)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        proof.proofRequestId(),
        sampleItemId,
        colorCandidateId,
        colorName,
        proof.caseId(),
        destinationType,
        defaultString(recipientName, destinationType),
        quantity,
        parseDate(shippedDate),
        trackingNo,
        deliveryCompany,
        remark,
        user == null ? null : user.userId());
  }

  private void insertSampleStockMovement(
      long proofRequestId,
      long sampleItemId,
      long caseId,
      Long sourceShipmentId,
      String movementType,
      String destinationName,
      int quantity,
      Object movedDate,
      String operatorName,
      String remark,
      Long createdBy) {
    jdbcTemplate.update(
        """
        insert into production_proof_sample_stock_movements
          (proof_request_id, sample_item_id, case_id, source_shipment_id, movement_type,
           destination_name, quantity, moved_date, operator_name, remark, created_by)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        proofRequestId,
        sampleItemId,
        caseId,
        sourceShipmentId,
        movementType,
        destinationName,
        quantity,
        movedDate,
        operatorName,
        remark,
        createdBy);
  }

  @PostMapping("/proofs/{proofNo}/return-prepress")
  ProofDetailDto returnProofToPrepress(
      @PathVariable("proofNo") String proofNo,
      @RequestBody(required = false) ReturnPrepressInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "FACTORY");
    ProofIdentity proof = proofIdentity(proofNo);
    requireProofOperation(proof.proofRequestId(), Set.of(PROOF_SAMPLE_IN_PROGRESS));
    String reason = blankToNull(input == null ? null : input.reason());
    jdbcTemplate.update(
        """
        update production_proof_handoffs
        set prepress_status = '工場差戻し', factory_share_status = '未共有',
            factory_selection_note = ?, updated_at = current_timestamp
        where proof_request_id = ?
        """,
        reason,
        proof.proofRequestId());
    if (reason != null) {
      jdbcTemplate.update(
          """
          update production_proof_requests
          set remark = concat(coalesce(remark, ''), case when coalesce(remark, '') = '' then '' else '\n' end, ?)
          where proof_request_id = ?
          """,
          "工場から制版へ差戻し: " + reason,
          proof.proofRequestId());
    }
    updateProofStatus(proof.proofRequestId(), PLATEMAKING_IN_PROGRESS, "工場から制版へ差戻し");
    return proof(proofNo);
  }

  @PutMapping("/proofs/{proofNo}/supplied-materials")
  ProofDetailDto saveSuppliedMaterials(
      @PathVariable("proofNo") String proofNo,
      @RequestBody SaveSuppliedMaterialsInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "FACTORY");
    ProofIdentity proof = proofIdentity(proofNo);
    requireProofOperation(proof.proofRequestId(), Set.of(PROOF_SAMPLE_IN_PROGRESS));
    List<Long> keepIds = new ArrayList<>();
    int fallbackSort = 1;
    if (input.items() != null) {
      for (SaveSuppliedMaterialInput item : input.items()) {
        String materialName = blankToNull(item.materialName());
        if (materialName == null) {
          continue;
        }
        LocalDate plannedFromDate = parseDate(item.plannedFromDate());
        LocalDate plannedToDate = parseDate(item.plannedToDate());
        int sortOrder = item.sortOrder() == null ? fallbackSort * 10 : item.sortOrder();
        fallbackSort++;
        if (item.suppliedMaterialId() == null) {
          KeyHolder keyHolder = new GeneratedKeyHolder();
          jdbcTemplate.update(
              connection -> {
                var statement =
                    connection.prepareStatement(
                        """
                        insert into production_proof_supplied_materials
                          (proof_request_id, case_id, material_name, order_target, quantity, planned_from_date, planned_to_date,
                           detail_text, checked_flag, sort_order, created_by, updated_by)
                        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        Statement.RETURN_GENERATED_KEYS);
                statement.setLong(1, proof.proofRequestId());
                statement.setLong(2, proof.caseId());
                statement.setString(3, materialName);
                statement.setString(4, blankToNull(item.orderTarget()));
                statement.setObject(5, item.quantity());
                statement.setObject(6, plannedFromDate);
                statement.setObject(7, plannedToDate);
                statement.setString(8, item.detailText());
                statement.setBoolean(9, Boolean.TRUE.equals(item.checked()));
                statement.setInt(10, sortOrder);
                statement.setObject(11, user == null ? null : user.userId());
                statement.setObject(12, user == null ? null : user.userId());
                return statement;
              },
              keyHolder);
          keepIds.add(keyHolder.getKey().longValue());
        } else {
          jdbcTemplate.update(
              """
              update production_proof_supplied_materials
              set material_name = ?, order_target = ?, quantity = ?, planned_from_date = ?, planned_to_date = ?, detail_text = ?, checked_flag = ?,
                  sort_order = ?, updated_by = ?
              where supplied_material_id = ? and proof_request_id = ?
              """,
              materialName,
              blankToNull(item.orderTarget()),
              item.quantity(),
              plannedFromDate,
              plannedToDate,
              item.detailText(),
              Boolean.TRUE.equals(item.checked()),
              sortOrder,
              user == null ? null : user.userId(),
              item.suppliedMaterialId(),
              proof.proofRequestId());
          keepIds.add(item.suppliedMaterialId());
        }
      }
    }
    List<Long> existingIds =
        jdbcTemplate.query(
            "select supplied_material_id from production_proof_supplied_materials where proof_request_id = ?",
            (rs, rowNum) -> rs.getLong("supplied_material_id"),
            proof.proofRequestId());
    for (Long existingId : existingIds) {
      if (!keepIds.contains(existingId)) {
        jdbcTemplate.update(
            "delete from production_proof_supplied_materials where supplied_material_id = ? and proof_request_id = ?",
            existingId,
            proof.proofRequestId());
      }
    }
    return proof(proofNo);
  }

  @PostMapping("/proofs/{proofNo}/sample-stock-movements")
  @ResponseStatus(HttpStatus.CREATED)
  ProofDetailDto createSampleStockMovement(
      @PathVariable("proofNo") String proofNo,
      @RequestBody SaveSampleStockMovementInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    ProofIdentity proof = proofIdentity(proofNo);
    requireProofOperation(proof.proofRequestId(), Set.of(PROOF_SAMPLE_RECEIVING));
    SampleItemIdentity item = sampleItemIdentity(input.sampleItemId());
    if (item.proofRequestId() != proof.proofRequestId()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "指定された柄はこの校正依頼に紐づいていません。");
    }
    if (!sampleRequiresProduction(input.sampleItemId())) {
      throw business(HttpStatus.BAD_REQUEST, "PROOF_SAMPLE_NOT_PRODUCTION_TARGET", "サンプル提出不要または前回引き継ぎの柄は在庫移動を登録できません。");
    }
    String movementType = input.movementType();
    if (movementType == null || movementType.isBlank() || !STOCK_MOVEMENT_TYPES.contains(movementType)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "この在庫移動区分は利用できません。");
    }
    int quantity = requirePositive(input.quantity());
    if (SALES_EFFECTIVE_RECEIVE.equals(movementType)) {
      validateSalesEffectiveReceiveQuantity(
          proof.proofRequestId(), input.sampleItemId(), input.sourceShipmentId(), quantity);
    } else if (quantity > salesAvailableQuantity(proof.proofRequestId(), input.sampleItemId())) {
      throw business(HttpStatus.CONFLICT, "SAMPLE_STOCK_NOT_ENOUGH", "校正品の在庫が不足しています。");
    }
    insertSampleStockMovement(
        proof.proofRequestId(),
        input.sampleItemId(),
        proof.caseId(),
        input.sourceShipmentId(),
        movementType,
        defaultString(input.destinationName(), "営業"),
        quantity,
        parseDate(input.movedDate()),
        input.operatorName(),
        input.remark(),
        user == null ? null : user.userId());
    return proof(proofNo);
  }

  @PostMapping("/proofs/{proofNo}/sample-stock-movements/batch")
  @ResponseStatus(HttpStatus.CREATED)
  @Transactional
  ProofDetailDto createSampleStockMovementBatch(
      @PathVariable("proofNo") String proofNo,
      @RequestBody SaveSampleStockMovementBatchInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    ProofIdentity proof = proofIdentity(proofNo);
    requireProofOperation(proof.proofRequestId(), Set.of(PROOF_SAMPLE_RECEIVING));
    String movementType = input.movementType();
    if (movementType == null || movementType.isBlank() || !STOCK_MOVEMENT_TYPES.contains(movementType)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "この在庫移動区分は利用できません。");
    }
    int quantity = requirePositive(input.quantity());
    List<Long> sampleIds = productionSampleItemIds(proof.proofRequestId());
    if (sampleIds.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "配布できる校正品がありません。");
    }
    if (!SALES_EFFECTIVE_RECEIVE.equals(movementType)) {
      for (Long sampleId : sampleIds) {
        if (quantity > salesAvailableQuantity(proof.proofRequestId(), sampleId)) {
          throw business(HttpStatus.CONFLICT, "SAMPLE_STOCK_NOT_ENOUGH", "校正品の在庫が不足しています。");
        }
      }
    }
    for (Long sampleId : sampleIds) {
      insertSampleStockMovement(
          proof.proofRequestId(),
          sampleId,
          proof.caseId(),
          null,
          movementType,
          defaultString(input.destinationName(), "営業"),
          quantity,
          parseDate(input.movedDate()),
          input.operatorName(),
          input.remark(),
          user == null ? null : user.userId());
    }
    return proof(proofNo);
  }

  @PutMapping("/proofs/{proofNo}/sample-feedback")
  ProofDetailDto saveSampleFeedbackItems(
      @PathVariable("proofNo") String proofNo,
      @RequestBody SaveSampleFeedbackItemsInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    ProofIdentity proof = proofIdentity(proofNo);
    requireProofOperation(proof.proofRequestId(), Set.of(PROOF_SAMPLE_RECEIVING));
    if (input.items() != null) {
      for (SaveSampleFeedbackItemInput item : input.items()) {
        SampleItemIdentity sampleItem = sampleItemIdentity(item.sampleItemId());
        if (sampleItem.proofRequestId() != proof.proofRequestId()) {
          throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "指定された柄はこの校正依頼に紐づいていません。");
        }
        String decision = defaultString(item.decision(), "OK");
        if (!PROOF_PATTERN_DECISIONS.contains(decision)) {
          throw business(HttpStatus.BAD_REQUEST, "INVALID_PROOF_PATTERN_DECISION", "判定は OK / NG から選択してください。");
        }
        if (isNonOkProofDecision(decision) && (item.reason() == null || item.reason().isBlank())) {
          throw business(HttpStatus.BAD_REQUEST, "PROOF_PATTERN_REASON_REQUIRED", "通過図案 / 未通過理由 / 変更点を入力してください。");
        }
        jdbcTemplate.update(
            """
            insert into production_proof_sample_feedback_items
              (proof_request_id, sample_item_id, case_id, decision, reason, comment, registered_by)
            values (?, ?, ?, ?, ?, ?, ?)
            on duplicate key update
              decision = values(decision),
              reason = values(reason),
              comment = values(comment),
              registered_by = values(registered_by),
              registered_at = current_timestamp
            """,
            proof.proofRequestId(),
            item.sampleItemId(),
            proof.caseId(),
            decision,
            item.reason(),
            item.comment(),
            user == null ? null : user.userId());
      }
    }
    if (hasReproofPattern(proof.proofRequestId())) {
      updateProofStatus(proof.proofRequestId(), REPROOF_REQUIRED, "柄フィードバック: NGあり");
    } else if (allSamplesHaveOkFeedback(proof.proofRequestId())) {
      requireFinalSelectedColors(proof.proofRequestId());
      updateProofOnlyStatus(proof.proofRequestId(), PROOF_APPROVED);
      updateCaseStatus(proof.caseId(), WAITING_PLATE_RELEASE, "柄フィードバック: 全柄OK");
      ensureProductionDeliveryPackage(proof.caseId(), proof.proofRequestId(), user);
    }
    return proof(proofNo);
  }

  @GetMapping("/plate-releases/{caseId}")
  PlateReleaseDto plateRelease(@PathVariable("caseId") long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select p.plate_release_id, p.case_id, p.approval_content, p.final_spec, p.mass_quantity,
               p.delivery_schedule, p.production_route, f.factory_name, p.status
        from production_plate_releases p
        left join platform_factories f on f.factory_id = p.factory_id
        where p.case_id = ?
        order by p.plate_release_id desc
        limit 1
        """,
        this::plate,
        caseId);
  }

  @PostMapping("/plate-releases")
  @ResponseStatus(HttpStatus.CREATED)
  PlateReleaseDto createPlateRelease(@RequestBody PlateReleaseInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into production_plate_releases
                    (case_id, proof_request_id, approval_content, final_spec, mass_quantity,
                     delivery_schedule, production_route, factory_id, status, released_by, released_at)
                  values (?, ?, ?, ?, ?, ?, ?, ?, '下版済み', ?, current_timestamp)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, input.caseId());
          statement.setObject(2, input.proofRequestId());
          statement.setString(3, input.approvalContent());
          statement.setString(4, input.finalSpec());
          statement.setObject(5, input.massQuantity());
          statement.setString(6, input.deliverySchedule());
          statement.setString(7, input.productionRoute());
          statement.setObject(8, input.factoryId());
          statement.setObject(9, user == null ? null : user.userId());
          return statement;
        },
        keyHolder);
    updateCaseStatus(input.caseId(), "PLATE_RELEASED_BOM_LOCKED", "下版・BOMロック");
    return plateRelease(input.caseId());
  }

  @GetMapping("/production-instructions/{caseId}")
  ProductionInstructionDto instruction(@PathVariable("caseId") long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select i.production_instruction_id, i.case_id, i.notification_method, i.status,
               f.factory_name, i.sent_at, i.fax_marked_at
        from production_instructions i
        left join platform_factories f on f.factory_id = i.factory_id
        where i.case_id = ?
        order by i.production_instruction_id desc
        limit 1
        """,
        this::instruction,
        caseId);
  }

  @PostMapping("/production-instructions/{instructionId}/send")
  ProductionInstructionDto sendInstruction(@PathVariable("instructionId") long instructionId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    return updateInstructionStatus(instructionId, "生産連絡済み", "生産連絡送信", "PRODUCTION_INSTRUCTION_SENT", user, null);
  }

  @PostMapping("/production-instructions/{instructionId}/status")
  ProductionInstructionDto updateInstructionStatus(
      @PathVariable("instructionId") long instructionId,
      @RequestBody ProductionStatusInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "FACTORY");
    return updateInstructionStatus(
        instructionId,
        input.toStatus(),
        input.action(),
        caseStatusForProduction(input.toStatus()),
        user,
        input.remark());
  }

  @GetMapping("/production-instructions/{instructionId}/status-history")
  List<ProductionStatusHistoryDto> productionStatusHistory(
      @PathVariable("instructionId") long instructionId) {
    return jdbcTemplate.query(
        """
        select id, case_id, production_instruction_id, from_status, to_status, action,
               operator, operated_at, remark
        from production_status_history
        where production_instruction_id = ?
        order by id desc
        """,
        this::statusHistory,
        instructionId);
  }

  private ProductionInstructionDto updateInstructionStatus(
      long instructionId,
      String toStatus,
      String action,
      String caseStatus,
      CurrentUser user,
      String remark) {
    ProductionInstructionDto current =
        jdbcTemplate.queryForObject(
            """
            select i.production_instruction_id, i.case_id, i.notification_method, i.status,
                   f.factory_name, i.sent_at, i.fax_marked_at
            from production_instructions i
            left join platform_factories f on f.factory_id = i.factory_id
            where i.production_instruction_id = ?
            """,
            this::instruction,
            instructionId);
    jdbcTemplate.update(
        """
        update production_instructions
        set status = ?, sent_at = case when ? = '生産連絡済み' then current_timestamp else sent_at end
        where production_instruction_id = ?
        """,
        toStatus,
        toStatus,
        instructionId);
    jdbcTemplate.update(
        """
        insert into production_status_history
          (case_id, production_instruction_id, from_status, to_status, action, operator, remark)
        values (?, ?, ?, ?, ?, ?, ?)
        """,
        current.caseId(),
        instructionId,
        current.status(),
        toStatus,
        action,
        user == null ? null : user.userId(),
        remark);
    updateCaseStatus(current.caseId(), caseStatus, action);
    return instruction(current.caseId());
  }

  private void updateProofStatus(long proofRequestId, String caseStatus, String action) {
    CaseStatus.valueOf(caseStatus);
    jdbcTemplate.update("update production_proof_requests set status = ? where proof_request_id = ?", caseStatus, proofRequestId);
    Long caseId =
        jdbcTemplate.queryForObject(
            "select case_id from production_proof_requests where proof_request_id = ?",
            Long.class,
            proofRequestId);
    updateCaseStatus(caseId, caseStatus, action);
  }

  private void updateCaseStatus(Long caseId, String status, String action) {
    CaseStatus.valueOf(status);
    String fromStatus =
        jdbcTemplate.queryForObject("select status from core_cases where case_id = ?", String.class, caseId);
    jdbcTemplate.update(
        "update core_cases set status = ?, updated_at = current_timestamp where case_id = ?",
        status,
        caseId);
    if (fromStatus == null || !fromStatus.equals(status)) {
      jdbcTemplate.update(
          """
          insert into core_case_status_history
            (case_id, from_status, to_status, reason, related_document_type, related_document_id, remark)
          values (?, ?, ?, ?, 'PRODUCTION', null, ?)
          """,
          caseId,
          fromStatus,
          status,
          action,
          action);
    }
    jdbcTemplate.update(
        """
        insert into core_business_activities (case_id, actor_name, action_text, activity_type, color)
        values (?, 'QuoteFlow', ?, 'PRODUCTION', 'blue')
        """,
        caseId,
        action);
  }

  private void updateProofOnlyStatus(long proofRequestId, String proofStatus) {
    CaseStatus.valueOf(proofStatus);
    jdbcTemplate.update("update production_proof_requests set status = ? where proof_request_id = ?", proofStatus, proofRequestId);
  }

  private long proofRequestId(String proofNo) {
    return jdbcTemplate.queryForObject(
        """
        select proof_request_id
        from production_proof_requests
        where management_no = ? or cast(proof_request_id as char) = ?
        """,
        Long.class,
        proofNo,
        proofNo);
  }

  private Long savedProofRequestTemplateId(long proofRequestId) {
    List<Long> ids =
        jdbcTemplate.query(
            """
            select template_id
            from production_proof_request_values
            where proof_request_id = ?
            group by template_id
            order by max(value_id) desc
            limit 1
            """,
            (rs, rowNum) -> rs.getLong("template_id"),
            proofRequestId);
    return ids.isEmpty() ? null : ids.getFirst();
  }

  private long defaultProofRequestTemplateId(String productCategory) {
    String category = blankToNull(productCategory);
    List<Long> ids =
        jdbcTemplate.query(
            """
            select template_id
            from production_proof_request_templates
            where status = 'ACTIVE'
              and (? is null or product_category is null or product_category = '' or product_category = ?)
            order by
              case when ? is not null and product_category = ? and default_for_category = true then 0 else 1 end,
              case when ? is not null and product_category = ? then 0 else 1 end,
              case when product_category is null or product_category = '' then 0 else 1 end,
              case when visibility = 'PUBLIC' then 0 else 1 end,
              template_id
            limit 1
            """,
            (rs, rowNum) -> rs.getLong("template_id"),
            category,
            category,
            category,
            category,
            category,
            category);
    if (ids.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "校正依頼書テンプレートが見つかりません。");
    }
    return ids.getFirst();
  }

  private String proofProductCategory(long proofRequestId) {
    List<String> values =
        jdbcTemplate.query(
            """
            select c.product_category
            from production_proof_requests r
            join core_cases c on c.case_id = r.case_id
            where r.proof_request_id = ?
            """,
            (rs, rowNum) -> rs.getString("product_category"),
            proofRequestId);
    return values.isEmpty() ? null : values.getFirst();
  }

  private ProofRequestTemplateSummaryDto proofTemplateSummary(long templateId) {
    return jdbcTemplate.queryForObject(
        """
        select template_id, template_name, owner_user_id, visibility, status,
               product_category, default_for_category, created_at, updated_at
        from production_proof_request_templates
        where template_id = ?
        """,
        this::mapProofTemplateSummary,
        templateId);
  }

  private ProofRequestTemplateDetailDto proofRequestTemplateDetail(long templateId) {
    return new ProofRequestTemplateDetailDto(proofTemplateSummary(templateId), proofTemplateFields(templateId));
  }

  private ProofRequestTemplateSummaryDto mapProofTemplateSummary(ResultSet rs, int rowNum) throws SQLException {
    return new ProofRequestTemplateSummaryDto(
        rs.getLong("template_id"),
        rs.getString("template_name"),
        rs.getObject("owner_user_id", Long.class),
        rs.getString("visibility"),
        rs.getString("status"),
        rs.getString("product_category"),
        rs.getBoolean("default_for_category"),
        rs.getTimestamp("created_at") == null ? null : rs.getTimestamp("created_at").toLocalDateTime().toString(),
        rs.getTimestamp("updated_at") == null ? null : rs.getTimestamp("updated_at").toLocalDateTime().toString());
  }

  private List<ProofRequestTemplateFieldDto> proofTemplateFields(long templateId) {
    return jdbcTemplate.query(
        """
        select field_id, field_key, field_label, value_type, dropdown_category_key,
               required_flag, default_value, placeholder_text, sort_order
        from production_proof_request_template_fields
        where template_id = ?
        order by sort_order, field_id
        """,
        (rs, rowNum) ->
            new ProofRequestTemplateFieldDto(
                rs.getLong("field_id"),
                rs.getString("field_key"),
                rs.getString("field_label"),
                rs.getString("value_type"),
                rs.getString("dropdown_category_key"),
                rs.getBoolean("required_flag"),
                rs.getString("default_value"),
                rs.getString("placeholder_text"),
                rs.getInt("sort_order")),
        templateId);
  }

  private void normalizeTemplateCategoryDefault(long templateId, String productCategory, Boolean defaultForCategory) {
    String category = blankToNull(productCategory);
    if (category == null || !Boolean.TRUE.equals(defaultForCategory)) {
      jdbcTemplate.update(
          "update production_proof_request_templates set default_for_category = false where template_id = ? and product_category is null",
          templateId);
      return;
    }
    jdbcTemplate.update(
        """
        update production_proof_request_templates
        set default_for_category = false
        where template_id <> ?
          and product_category = ?
        """,
        templateId,
        category);
    jdbcTemplate.update(
        """
        update production_proof_request_templates
        set default_for_category = true
        where template_id = ?
          and product_category = ?
        """,
        templateId,
        category);
  }

  private void requireProofTemplateAllowedForCategory(
      ProofRequestTemplateSummaryDto template, String productCategory) {
    String category = blankToNull(productCategory);
    String templateCategory = blankToNull(template.productCategory());
    if (category == null || templateCategory == null || category.equals(templateCategory)) {
      return;
    }
    throw new ResponseStatusException(
        HttpStatus.BAD_REQUEST,
        "案件の商品タイプと異なる校正依頼書テンプレートは選択できません。");
  }

  private void requireProofRequestArtworkFields(long proofRequestId) {
    Map<String, ProofRequestFormValueDto> saved = savedProofRequestValues(proofRequestId);
    List<String> missing = new ArrayList<>();
    requireSavedText(saved, "customerArtworkReceivedAt", "入稿メール受領日", missing);
    requireSavedText(saved, "customerArtworkSourceUrl", "顧客原稿リンク", missing);
    requireSavedText(saved, "customerArtworkFileList", "受領ファイル一覧", missing);
    if (!missing.isEmpty()) {
      throw business(
          HttpStatus.BAD_REQUEST,
          "PROOF_REQUEST_ARTWORK_REQUIRED",
          String.join("、", missing) + "を保存してから制版へ送信してください。");
    }
  }

  private void requireSavedText(
      Map<String, ProofRequestFormValueDto> saved,
      String fieldKey,
      String fieldLabel,
      List<String> missing) {
    ProofRequestFormValueDto value = saved.get(fieldKey);
    if (value == null || value.valueText() == null || value.valueText().isBlank()) {
      missing.add(fieldLabel);
    }
  }

  private void requirePrepressMaterialsChecked(long proofRequestId) {
    Boolean checked =
        jdbcTemplate.queryForObject(
            """
            select prepress_material_checked_flag
            from production_proof_handoffs
            where proof_request_id = ?
            """,
            Boolean.class,
            proofRequestId);
    if (!Boolean.TRUE.equals(checked)) {
      throw business(
          HttpStatus.BAD_REQUEST,
          "PREPRESS_MATERIAL_CHECK_REQUIRED",
          "制版が顧客原稿リンク内の資料確認を完了してから工場へ共有してください。");
    }
  }

  private Map<String, ProofRequestFormValueDto> savedProofRequestValues(long proofRequestId) {
    Map<String, ProofRequestFormValueDto> values = new LinkedHashMap<>();
    jdbcTemplate.query(
        """
        select v.field_key, v.field_label, v.value_type, v.dropdown_category_key, v.value_text,
               v.file_id, f.file_name, v.sort_order
        from production_proof_request_values v
        left join business_files f on f.id = v.file_id
        where v.proof_request_id = ?
        order by v.sort_order, v.value_id
        """,
        rs -> {
          values.put(
              rs.getString("field_key"),
              new ProofRequestFormValueDto(
                  rs.getString("field_key"),
                  rs.getString("field_label"),
                  rs.getString("value_type"),
                  rs.getString("dropdown_category_key"),
                  false,
                  rs.getString("value_text"),
                  rs.getObject("file_id", Long.class),
                  rs.getString("file_name"),
                  null,
                  rs.getInt("sort_order")));
        },
        proofRequestId);
    return values;
  }

  private Map<String, String> proofRequestFormDefaults(long proofRequestId) {
    ProofRequestSource source =
        jdbcTemplate.queryForObject(
            """
            select proof_request_id, case_id, artwork_data_id, management_no, requested_by,
                   assignee_user_id, assignee_name, product_name, part_sizes_text, design_count,
                   planned_delivery_date, planned_quantity, direct_ship_flag, pattern_output_flag,
                   machine_mode, color_setting_notes, proof_arrival_desired_at, required_quantity,
                   accessories_notes, proof_spec_notes, shipping_address_notes, remark, round_no
            from production_proof_requests
            where proof_request_id = ?
            """,
            this::proofSource,
            proofRequestId);
    Map<String, String> defaults = new LinkedHashMap<>();
    putDefault(defaults, "plannedDeliveryDate", source.plannedDeliveryDate() == null ? null : source.plannedDeliveryDate().toString());
    putDefault(defaults, "plannedQuantity", source.plannedQuantity());
    putDefault(defaults, "proofArrivalDesiredAt", source.proofArrivalDesiredAt());
    putDefault(defaults, "requiredQuantity", source.requiredQuantity());
    putDefault(defaults, "accessoriesNotes", source.accessoriesNotes());
    if (source.directShipFlag()) {
      putDefault(defaults, "directShipping", "yes");
    }
    if (source.patternOutputFlag()) {
      putDefault(defaults, "patternOutput", "yes");
    }
    List<String> partSizes = splitLines(source.partSizesText());
    if (!partSizes.isEmpty()) {
      putDefault(defaults, "part1Size", partSizes.get(0));
    }
    if (partSizes.size() > 1) {
      putDefault(defaults, "part2Size", partSizes.get(1));
    }
    putDefault(defaults, "mimakiPrintMode", source.machineMode());
    putDefault(defaults, "rolandPrintMode", source.machineMode());
    putDefault(defaults, "proofSpecNotes", source.proofSpecNotes());
    putDefault(defaults, "shippingAddressNotes", source.shippingAddressNotes());
    putDefault(defaults, "remark", source.remark());
    return defaults;
  }

  private void putDefault(Map<String, String> defaults, String key, String value) {
    if (value != null && !value.isBlank()) {
      defaults.put(key, value);
    }
  }

  private List<String> splitLines(String value) {
    if (value == null || value.isBlank()) {
      return List.of();
    }
    List<String> lines = new ArrayList<>();
    for (String line : value.split("\\R")) {
      if (!line.isBlank()) {
        lines.add(line.trim());
      }
    }
    return lines;
  }

  private Map<String, Object> proofRequestValueSnapshot(long proofRequestId) {
    Map<String, Object> values = new LinkedHashMap<>();
    savedProofRequestValues(proofRequestId)
        .forEach(
            (fieldKey, value) -> {
              Map<String, Object> field = new LinkedHashMap<>();
              field.put("fieldLabel", value.fieldLabel());
              field.put("valueType", value.valueType());
              field.put("valueText", value.valueText());
              field.put("fileId", value.fileId());
              field.put("fileName", value.fileName());
              values.put(fieldKey, field);
            });
    return values;
  }

  private void saveProofRequestFormRevision(
      long proofRequestId,
      long templateId,
      Map<String, Object> before,
      Map<String, Object> after,
      CurrentUser user) {
    jdbcTemplate.update(
        """
        insert into production_proof_request_form_revisions
          (proof_request_id, template_id, before_fields_json, after_fields_json,
           edited_by, editor_name, editor_role, remark)
        values (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        proofRequestId,
        templateId,
        toJson(before),
        toJson(after),
        user == null ? null : user.userId(),
        user == null ? null : user.displayName(),
        user == null ? null : user.roleCode(),
        user == null || "PREPRESS".equals(user.roleCode()) ? "制版が校正依頼書を修正" : "営業が校正依頼書を保存");
  }

  private String toJson(Object value) {
    try {
      return OBJECT_MAPPER.writeValueAsString(value);
    } catch (JsonProcessingException exception) {
      throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "校正依頼書の履歴保存に失敗しました。", exception);
    }
  }

  private List<ProofRequestFormRevisionDto> requestFormRevisions(long proofRequestId) {
    return jdbcTemplate.query(
        """
        select revision_id, proof_request_id, template_id, before_fields_json, after_fields_json,
               edited_by, editor_name, editor_role, edited_at, remark
        from production_proof_request_form_revisions
        where proof_request_id = ?
        order by revision_id desc
        """,
        (rs, rowNum) ->
            new ProofRequestFormRevisionDto(
                rs.getLong("revision_id"),
                rs.getLong("proof_request_id"),
                rs.getLong("template_id"),
                rs.getString("before_fields_json"),
                rs.getString("after_fields_json"),
                rs.getObject("edited_by", Long.class),
                rs.getString("editor_name"),
                rs.getString("editor_role"),
                rs.getTimestamp("edited_at") == null ? null : rs.getTimestamp("edited_at").toLocalDateTime().toString(),
                rs.getString("remark")),
        proofRequestId);
  }

  private void requireProofRequestFormEditable(long proofRequestId, CurrentUser user) {
    ProofEditState state =
        proofEditState(proofRequestId);
    if (formalProductionPackageExists(proofRequestId)) {
      throw business(HttpStatus.FORBIDDEN, "PROOF_FORMAL_PRODUCTION_LOCKED", "正式生産用データが確定済みのため、校正依頼書は編集できません。");
    }
    if (state == null || state.roundNo() < state.latestRound() || isClosedProofStatus(state.status())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "この校正ラウンドは参照専用です。");
    }
    String role = user == null ? "" : user.roleCode();
    if ("PREPRESS".equals(role)) {
      if (!isPrepressEditableStatus(state.status())) {
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "この校正依頼はまだ制版へ送信されていません。");
      }
      return;
    }
    if ("ADMIN".equals(role) || "SALES".equals(role) || "SALES_MANAGER".equals(role)) {
      if (!"ADMIN".equals(role) && !isSalesOrPrepressEditableStatus(state.status())) {
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "営業・制版が編集できるのは校正依頼準備中または制版処理中のみです。");
      }
      return;
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "校正依頼書を編集する権限がありません。");
  }

  private boolean isClosedProofStatus(String status) {
    return REPROOF_REQUIRED.equals(status) || PROOF_APPROVED.equals(status) || "COMPLETED".equals(status) || "已完结".equals(status);
  }

  private boolean isSalesEditableStatus(String status) {
    return status == null || status.isBlank() || PROOF_REQUEST_CREATED.equals(status);
  }

  private boolean isSalesOrPrepressEditableStatus(String status) {
    return isSalesEditableStatus(status) || isPrepressEditableStatus(status);
  }

  private boolean isPrepressEditableStatus(String status) {
    return PLATEMAKING_IN_PROGRESS.equals(status) || "制版処理中".equals(status);
  }

  private ProofEditState proofEditState(long proofRequestId) {
    return jdbcTemplate.queryForObject(
        """
        select r.status, r.round_no,
               (select max(round_no) from production_proof_requests where case_id = r.case_id) as latest_round
        from production_proof_requests r
        where r.proof_request_id = ?
        """,
        (rs, rowNum) ->
            new ProofEditState(
                rs.getString("status"),
                rs.getInt("round_no"),
                rs.getInt("latest_round")),
        proofRequestId);
  }

  private void requireProofOperation(long proofRequestId, Set<String> allowedStatuses) {
    ProofEditState state = proofEditState(proofRequestId);
    if (formalProductionPackageExists(proofRequestId)) {
      throw business(HttpStatus.FORBIDDEN, "PROOF_FORMAL_PRODUCTION_LOCKED", "正式生産用データが確定済みのため、校正依頼書は編集できません。");
    }
    if (state == null || state.roundNo() < state.latestRound()) {
      throw business(HttpStatus.FORBIDDEN, "PROOF_ROUND_READONLY", "この校正ラウンドは参照専用です。");
    }
    if (isClosedProofStatus(state.status()) && !allowedStatuses.contains(state.status())) {
      throw business(HttpStatus.FORBIDDEN, "PROOF_ROUND_READONLY", "この校正ラウンドは参照専用です。");
    }
    if (!allowedStatuses.contains(state.status())) {
      throw business(HttpStatus.CONFLICT, "INVALID_PROOF_STATUS", "校正ステータスが正しくありません。");
    }
  }

  private int requirePositive(Integer quantity) {
    if (quantity == null || quantity <= 0) {
      throw business(HttpStatus.BAD_REQUEST, "INVALID_QUANTITY", "数量は1以上で入力してください。");
    }
    return quantity;
  }

  private int requireNonNegative(Integer quantity) {
    if (quantity == null) {
      return 0;
    }
    if (quantity < 0) {
      throw business(HttpStatus.BAD_REQUEST, "INVALID_QUANTITY", "数量は0以上で入力してください。");
    }
    return quantity;
  }

  private void ensureProductionDeliveryPackage(long caseId, long proofRequestId, CurrentUser user) {
    jdbcTemplate.update(
        """
        insert into production_delivery_packages
          (case_id, source_proof_request_id, package_status, created_by)
        select ?, ?, 'DRAFT', ?
        where not exists (
          select 1
          from production_delivery_packages
          where case_id = ? and active_marker = 'CURRENT'
        )
        """,
        caseId,
        proofRequestId,
        user == null ? null : user.userId(),
        caseId);
    Long packageId =
        jdbcTemplate.queryForObject(
            """
            select production_delivery_package_id
            from production_delivery_packages
            where case_id = ? and active_marker = 'CURRENT'
            order by production_delivery_package_id desc
            limit 1
            """,
            Long.class,
            caseId);
    if (packageId == null) {
      return;
    }
    jdbcTemplate.update(
        """
        insert into production_product_specifications
          (package_id, source_proof_request_id, product_type, pattern_count)
        select ?, ?, c.product_category, c.style_count
        from core_cases c
        where c.case_id = ?
          and not exists (select 1 from production_product_specifications where package_id = ?)
        """,
        packageId,
        proofRequestId,
        caseId,
        packageId);
    jdbcTemplate.update(
        """
        insert into production_routes (package_id)
        select ?
        where not exists (select 1 from production_routes where package_id = ?)
        """,
        packageId,
        packageId);
    jdbcTemplate.update(
        """
        insert into production_inspection_plans (package_id, inspection_required)
        select ?, false
        where not exists (select 1 from production_inspection_plans where package_id = ?)
        """,
        packageId,
        packageId);
    jdbcTemplate.update(
        """
        insert into production_sku_items
          (package_id, source_sample_item_id, sort_order, pattern_name, product_name,
           carton_label_name)
        select ?, i.sample_item_id, i.sort_order, i.item_name, i.item_name, i.item_name
        from production_proof_sample_items i
        where i.proof_request_id = ?
          and not exists (
            select 1
            from production_sku_items s
            where s.package_id = ? and s.source_sample_item_id = i.sample_item_id
          )
        order by i.sort_order, i.sample_item_id
        """,
        packageId,
        proofRequestId,
        packageId);
  }

  private boolean formalProductionPackageExists(long proofRequestId) {
    Long count =
        jdbcTemplate.queryForObject(
            """
            select count(*)
            from production_delivery_packages
            where source_proof_request_id = ? and active_marker = 'CURRENT'
            """,
            Long.class,
            proofRequestId);
    return count != null && count > 0;
  }

  private int salesAvailableQuantity(long proofRequestId, long sampleItemId) {
    Integer received =
        jdbcTemplate.queryForObject(
            """
            select coalesce(sum(quantity), 0)
            from production_proof_sample_stock_movements
            where proof_request_id = ?
              and sample_item_id = ?
              and movement_type = ?
            """,
            Integer.class,
            proofRequestId,
            sampleItemId,
            SALES_EFFECTIVE_RECEIVE);
    Integer outbound =
        jdbcTemplate.queryForObject(
            """
            select coalesce(sum(quantity), 0)
            from production_proof_sample_stock_movements
            where proof_request_id = ?
              and sample_item_id = ?
              and movement_type in (?, ?, ?)
            """,
            Integer.class,
            proofRequestId,
            sampleItemId,
            INTERNAL_DISTRIBUTION,
            SALES_KEEP,
            CUSTOMER_SEND);
    return (received == null ? 0 : received) - (outbound == null ? 0 : outbound);
  }

  private void validateSalesEffectiveReceiveQuantity(
      long proofRequestId, long sampleItemId, Long sourceShipmentId, int quantity) {
    if (sourceShipmentId != null) {
      List<Integer> remainingRows =
          jdbcTemplate.query(
              """
              select s.quantity - coalesce(sum(m.quantity), 0) as remaining_quantity
              from production_proof_sample_shipments s
              left join production_proof_sample_stock_movements m
                on m.source_shipment_id = s.shipment_id
               and m.movement_type = ?
              where s.shipment_id = ?
                and s.proof_request_id = ?
                and s.sample_item_id = ?
                and s.destination_type = 'SALES'
              group by s.shipment_id, s.quantity
              """,
              (rs, rowNum) -> rs.getInt("remaining_quantity"),
              SALES_EFFECTIVE_RECEIVE,
              sourceShipmentId,
              proofRequestId,
              sampleItemId);
      if (remainingRows.isEmpty()) {
        throw business(HttpStatus.BAD_REQUEST, "PROOF_SAMPLE_SHIPMENT_NOT_FOUND", "参照工場発送が見つかりません。");
      }
      if (quantity > Math.max(remainingRows.getFirst(), 0)) {
        throw business(HttpStatus.CONFLICT, "SALES_EFFECTIVE_SAMPLE_EXCEEDS_FACTORY_SHIPMENT", "営業有効サンプル数量が未登録の工場発送数量を超えています。");
      }
      return;
    }

    int factoryToSales = factoryShipmentQuantity(proofRequestId, sampleItemId, "SALES");
    if (factoryToSales <= 0) {
      return;
    }
    int unregistered = factoryToSales - stockMovementQuantity(proofRequestId, sampleItemId, SALES_EFFECTIVE_RECEIVE);
    if (quantity > Math.max(unregistered, 0)) {
      throw business(HttpStatus.CONFLICT, "SALES_EFFECTIVE_SAMPLE_EXCEEDS_FACTORY_SHIPMENT", "営業有効サンプル数量が未登録の工場発送数量を超えています。");
    }
  }

  private int factoryShipmentQuantity(long proofRequestId, long sampleItemId, String destinationType) {
    Integer quantity =
        jdbcTemplate.queryForObject(
            """
            select coalesce(sum(quantity), 0)
            from production_proof_sample_shipments
            where proof_request_id = ?
              and sample_item_id = ?
              and destination_type = ?
            """,
            Integer.class,
            proofRequestId,
            sampleItemId,
            destinationType);
    return quantity == null ? 0 : quantity;
  }

  private int stockMovementQuantity(long proofRequestId, long sampleItemId, String movementType) {
    Integer quantity =
        jdbcTemplate.queryForObject(
            """
            select coalesce(sum(quantity), 0)
            from production_proof_sample_stock_movements
            where proof_request_id = ?
              and sample_item_id = ?
              and movement_type = ?
            """,
            Integer.class,
            proofRequestId,
            sampleItemId,
            movementType);
    return quantity == null ? 0 : quantity;
  }

  private boolean hasNextProofRound(long proofRequestId) {
    Integer count =
        jdbcTemplate.queryForObject(
            """
            select count(*)
            from production_proof_requests child
            join production_proof_requests parent on parent.proof_request_id = ?
            where child.previous_proof_id = parent.proof_request_id
               or child.parent_proof_no = parent.management_no
            """,
            Integer.class,
            proofRequestId);
    return count != null && count > 0;
  }

  private void requireReproofRoundHasCurrentPattern(long proofRequestId) {
    Integer roundNo =
        jdbcTemplate.queryForObject(
            "select round_no from production_proof_requests where proof_request_id = ?",
            Integer.class,
            proofRequestId);
    if (roundNo == null || roundNo <= 1) {
      return;
    }
    if (currentRoundSampleItemCount(proofRequestId) == 0) {
      throw business(
          HttpStatus.BAD_REQUEST,
          "REPROOF_CURRENT_PATTERN_REQUIRED",
          "再校正では今回の校正柄を1件以上登録してください。");
    }
  }

  private ProofBusinessException business(HttpStatus status, String code, String message) {
    return new ProofBusinessException(status, code, message);
  }

  private FactoryIdentity requireSelfFactory(long factoryId) {
    List<FactoryIdentity> rows =
        jdbcTemplate.query(
            """
            select factory_id, factory_name, factory_type
            from platform_factories
            where factory_id = ?
              and status = 'ACTIVE'
            """,
            (rs, rowNum) ->
                new FactoryIdentity(
                    rs.getLong("factory_id"),
                    rs.getString("factory_name"),
                    rs.getString("factory_type")),
            factoryId);
    if (rows.isEmpty()) {
      throw business(HttpStatus.BAD_REQUEST, "PROOF_FACTORY_NOT_FOUND", "有効な工場を選択してください。");
    }
    FactoryIdentity factory = rows.getFirst();
    if (factory.factoryType() == null || !factory.factoryType().contains("自社")) {
      throw business(HttpStatus.BAD_REQUEST, "PROOF_FACTORY_MUST_BE_IN_HOUSE", "校正サンプル制作は自社工場のみ選択できます。");
    }
    return factory;
  }

  private NotificationContext notificationContext(long proofRequestId) {
    return jdbcTemplate.queryForObject(
        """
        select coalesce(nullif(r.management_no, ''), cast(r.proof_request_id as char)) as proof_no,
               c.case_no,
               r.product_name
        from production_proof_requests r
        join core_cases c on c.case_id = r.case_id
        where r.proof_request_id = ?
        """,
        (rs, rowNum) ->
            new NotificationContext(
                rs.getString("proof_no"), rs.getString("case_no"), rs.getString("product_name")),
        proofRequestId);
  }

  private void createRoleNotifications(
      String roleCode,
      String title,
      String body,
      String businessObjectType,
      String businessObjectId,
      String jumpPath,
      CurrentUser user) {
    List<Long> userIds =
        jdbcTemplate.query(
            """
            select user_id
            from platform_users
            where role_code = ?
              and status = 'ACTIVE'
            order by user_id
            """,
            (rs, rowNum) -> rs.getLong("user_id"),
            roleCode);
    for (Long userId : userIds) {
      jdbcTemplate.update(
          """
          insert into platform_notifications
            (recipient_user_id, recipient_role_code, title, body, business_object_type,
             business_object_id, jump_path, created_by)
          values (?, ?, ?, ?, ?, ?, ?, ?)
          """,
          userId,
          roleCode,
          title,
          body,
          businessObjectType,
          businessObjectId,
          jumpPath,
          user == null ? null : user.userId());
    }
  }

  private void replaceProofTemplateFields(long templateId, List<SaveProofRequestTemplateFieldInput> fields) {
    jdbcTemplate.update("delete from production_proof_request_template_fields where template_id = ?", templateId);
    if (fields == null || fields.isEmpty()) {
      return;
    }
    int fallbackSort = 1;
    for (SaveProofRequestTemplateFieldInput field : fields) {
      String fieldKey = defaultString(field.fieldKey(), slugKey(field.fieldLabel(), fallbackSort));
      jdbcTemplate.update(
          """
          insert into production_proof_request_template_fields
            (template_id, field_key, field_label, value_type, dropdown_category_key,
             required_flag, default_value, placeholder_text, sort_order)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?)
          """,
          templateId,
          fieldKey,
          defaultString(field.fieldLabel(), fieldKey),
          defaultString(field.valueType(), "input"),
          field.dropdownCategoryKey(),
          Boolean.TRUE.equals(field.required()),
          field.defaultValue(),
          field.placeholderText(),
          field.sortOrder() == null ? fallbackSort * 10 : field.sortOrder());
      fallbackSort++;
    }
  }

  private String slugKey(String label, int index) {
    if (label == null || label.isBlank()) {
      return "field" + index;
    }
    String normalized = label.trim().replaceAll("[^A-Za-z0-9_]+", "_");
    return normalized.isBlank() || "_".equals(normalized) ? "field" + index : normalized;
  }

  private void syncProofRequestMainFields(long proofRequestId, Map<String, ProofRequestFormValueInput> values) {
    if (values.containsKey("productName")) {
      jdbcTemplate.update(
          "update production_proof_requests set product_name = ? where proof_request_id = ?",
          values.get("productName").valueText(),
          proofRequestId);
    }
    if (values.containsKey("plannedQuantity")) {
      jdbcTemplate.update(
          "update production_proof_requests set planned_quantity = ? where proof_request_id = ?",
          values.get("plannedQuantity").valueText(),
          proofRequestId);
    }
    if (values.containsKey("colorSettingNotes")) {
      jdbcTemplate.update(
          "update production_proof_requests set color_setting_notes = ? where proof_request_id = ?",
          values.get("colorSettingNotes").valueText(),
          proofRequestId);
    }
    if (values.containsKey("shippingAddressNotes")) {
      jdbcTemplate.update(
          "update production_proof_requests set shipping_address_notes = ? where proof_request_id = ?",
          values.get("shippingAddressNotes").valueText(),
          proofRequestId);
    }
    if (values.containsKey("proofArrivalDesiredAt")) {
      jdbcTemplate.update(
          "update production_proof_requests set proof_arrival_desired_at = ? where proof_request_id = ?",
          values.get("proofArrivalDesiredAt").valueText(),
          proofRequestId);
    }
    if (values.containsKey("requiredQuantity")) {
      jdbcTemplate.update(
          "update production_proof_requests set required_quantity = ? where proof_request_id = ?",
          values.get("requiredQuantity").valueText(),
          proofRequestId);
    }
    if (values.containsKey("accessoriesNotes")) {
      jdbcTemplate.update(
          "update production_proof_requests set accessories_notes = ? where proof_request_id = ?",
          values.get("accessoriesNotes").valueText(),
          proofRequestId);
    }
    if (values.containsKey("proofSpecNotes")) {
      jdbcTemplate.update(
          "update production_proof_requests set proof_spec_notes = ? where proof_request_id = ?",
          values.get("proofSpecNotes").valueText(),
          proofRequestId);
    }
    if (values.containsKey("directShipping")) {
      jdbcTemplate.update(
          "update production_proof_requests set direct_ship_flag = ? where proof_request_id = ?",
          isYes(values.get("directShipping").valueText()),
          proofRequestId);
    }
    if (values.containsKey("patternOutput")) {
      jdbcTemplate.update(
          "update production_proof_requests set pattern_output_flag = ? where proof_request_id = ?",
          isYes(values.get("patternOutput").valueText()),
          proofRequestId);
    }
    if (values.containsKey("remark")) {
      jdbcTemplate.update(
          "update production_proof_requests set remark = ? where proof_request_id = ?",
          values.get("remark").valueText(),
          proofRequestId);
    }
    if (values.containsKey("plannedDeliveryDate")) {
      String value = values.get("plannedDeliveryDate").valueText();
      jdbcTemplate.update(
          "update production_proof_requests set planned_delivery_date = ? where proof_request_id = ?",
          value == null || value.isBlank() ? null : LocalDate.parse(value),
          proofRequestId);
    }
  }

  private boolean isYes(String value) {
    return "yes".equalsIgnoreCase(value) || "有".equals(value) || "true".equalsIgnoreCase(value);
  }

  private void copyProofRequestFormValues(long previousProofId, long newProofId, CurrentUser user) {
    jdbcTemplate.update(
        """
        insert into production_proof_request_values
          (proof_request_id, template_id, field_key, field_label, value_type, dropdown_category_key,
           value_text, file_id, sort_order, updated_by)
        select ?, template_id, field_key, field_label, value_type, dropdown_category_key,
               value_text, file_id, sort_order, ?
        from production_proof_request_values
        where proof_request_id = ?
        """,
        newProofId,
        user == null ? null : user.userId(),
        previousProofId);
  }

  private void copyReproofPatternItems(long previousProofId, long newProofId, long caseId) {
    List<Long> previousPatternIds =
        jdbcTemplate.query(
            """
            select i.sample_item_id
            from production_proof_sample_items i
            join production_proof_sample_feedback_items f on f.sample_item_id = i.sample_item_id
            where i.proof_request_id = ?
              and f.proof_request_id = ?
              and f.decision <> 'OK'
            order by i.sort_order, i.sample_item_id
            """,
            (rs, rowNum) -> rs.getLong("sample_item_id"),
            previousProofId,
            previousProofId);
    int sort = 10;
    for (Long previousPatternId : previousPatternIds) {
      Long newSampleItemId = copySampleItem(previousPatternId, newProofId, caseId, sort);
      copySampleItemColors(previousPatternId, newSampleItemId, newProofId, caseId);
      sort += 10;
    }
  }

  private void copySuppliedMaterials(long previousProofId, long newProofId, long caseId, CurrentUser user) {
    jdbcTemplate.update(
        """
        insert into production_proof_supplied_materials
          (proof_request_id, case_id, material_name, quantity, planned_from_date, planned_to_date,
           detail_text, checked_flag, sort_order, created_by, updated_by)
        select ?, ?, material_name, quantity, planned_from_date, planned_to_date,
               detail_text, checked_flag, sort_order, ?, ?
        from production_proof_supplied_materials
        where proof_request_id = ?
        order by sort_order, supplied_material_id
        """,
        newProofId,
        caseId,
        user == null ? null : user.userId(),
        user == null ? null : user.userId(),
        previousProofId);
  }

  private Long copySampleItem(long sourceSampleItemId, long newProofId, long caseId, int sortOrder) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into production_proof_sample_items
                    (proof_request_id, case_id, source_sample_item_id, item_name, customer_requirement,
                     customer_file_id, planned_quantity, status, sort_order)
                  select ?, ?, coalesce(i.source_sample_item_id, i.sample_item_id), item_name,
                         coalesce(nullif(f.reason, ''), i.customer_requirement),
                         i.customer_file_id, i.planned_quantity, 'PLANNED', ?
                  from production_proof_sample_items
                  i
                  join production_proof_sample_feedback_items f on f.sample_item_id = i.sample_item_id
                  where i.sample_item_id = ?
                  """,
                  new String[] {"sample_item_id"});
          statement.setLong(1, newProofId);
          statement.setLong(2, caseId);
          statement.setInt(3, sortOrder);
          statement.setLong(4, sourceSampleItemId);
          return statement;
        },
        keyHolder);
    return keyHolder.getKey().longValue();
  }

  private void copySampleItemColors(long sourceSampleItemId, long newSampleItemId, long newProofId, long caseId) {
    jdbcTemplate.update(
        """
        insert into production_proof_sample_item_colors
          (sample_item_id, proof_request_id, case_id, color_name, planned_quantity, final_selected, sort_order)
        select ?, ?, ?, color_name, planned_quantity, final_selected, sort_order
        from production_proof_sample_item_colors
        where sample_item_id = ?
        order by sort_order, color_candidate_id
        """,
        newSampleItemId,
        newProofId,
        caseId,
        sourceSampleItemId);
  }

  private ProofIdentity proofIdentity(String proofNo) {
    Long proofRequestId = parseLongOrNull(proofNo);
    return jdbcTemplate.queryForObject(
        """
        select proof_request_id, case_id
        from production_proof_requests
        where management_no = ? or (? is not null and proof_request_id = ?)
        """,
        (rs, rowNum) -> new ProofIdentity(rs.getLong("proof_request_id"), rs.getLong("case_id")),
        proofNo,
        proofRequestId,
        proofRequestId);
  }

  private static Long parseLongOrNull(String value) {
    if (value == null || value.isBlank()) {
      return null;
    }
    try {
      return Long.parseLong(value.trim());
    } catch (NumberFormatException ignored) {
      return null;
    }
  }

  private SampleItemIdentity sampleItemIdentity(Long sampleItemId) {
    if (sampleItemId == null) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "校正品IDを入力してください。");
    }
    return jdbcTemplate.queryForObject(
        """
        select sample_item_id, proof_request_id, case_id
        from production_proof_sample_items
        where sample_item_id = ?
        """,
        (rs, rowNum) -> new SampleItemIdentity(rs.getLong("sample_item_id"), rs.getLong("proof_request_id"), rs.getLong("case_id")),
        sampleItemId);
  }

  private SampleColorIdentity sampleColorIdentity(Long colorCandidateId, long sampleItemId, long proofRequestId) {
    if (colorCandidateId == null) {
      throw business(HttpStatus.BAD_REQUEST, "PROOF_SAMPLE_COLOR_REQUIRED", "校正サンプル発送は柄と色を選択してください。");
    }
    List<SampleColorIdentity> colors =
        jdbcTemplate.query(
            """
            select color_candidate_id, sample_item_id, proof_request_id, color_name
            from production_proof_sample_item_colors
            where color_candidate_id = ?
            """,
            (rs, rowNum) ->
                new SampleColorIdentity(
                    rs.getLong("color_candidate_id"),
                    rs.getLong("sample_item_id"),
                    rs.getLong("proof_request_id"),
                    rs.getString("color_name")),
            colorCandidateId);
    if (colors.isEmpty()) {
      throw business(HttpStatus.BAD_REQUEST, "PROOF_SAMPLE_COLOR_NOT_FOUND", "指定された校正色候補が見つかりません。");
    }
    SampleColorIdentity color = colors.getFirst();
    if (color.sampleItemId() != sampleItemId || color.proofRequestId() != proofRequestId) {
      throw business(HttpStatus.BAD_REQUEST, "PROOF_SAMPLE_COLOR_MISMATCH", "指定された色候補はこの柄に紐づいていません。");
    }
    return color;
  }

  private List<Long> sampleItemIds(long proofRequestId) {
    return jdbcTemplate.query(
        "select sample_item_id from production_proof_sample_items where proof_request_id = ?",
        (rs, rowNum) -> rs.getLong("sample_item_id"),
        proofRequestId);
  }

  private int currentRoundSampleItemCount(long proofRequestId) {
    Integer count =
        jdbcTemplate.queryForObject(
            "select count(*) from production_proof_sample_items where proof_request_id = ?",
            Integer.class,
            proofRequestId);
    return count == null ? 0 : count;
  }

  private List<Long> productionSampleItemIds(long proofRequestId) {
    return jdbcTemplate.query(
        """
        select sample_item_id
        from production_proof_sample_items
        where proof_request_id = ?
          and status <> ?
        order by sort_order, sample_item_id
        """,
        (rs, rowNum) -> rs.getLong("sample_item_id"),
        proofRequestId,
        SAMPLE_NOT_REQUIRED);
  }

  private boolean sampleRequiresProduction(long sampleItemId) {
    return !NON_PRODUCTION_SAMPLE_STATUSES.contains(sampleItemStatus(sampleItemId));
  }

  private String sampleItemStatus(long sampleItemId) {
    return jdbcTemplate.queryForObject(
        "select status from production_proof_sample_items where sample_item_id = ?",
        String.class,
        sampleItemId);
  }

  private String editableSampleStatus(String status) {
    String normalized = defaultString(status, "PLANNED");
    if (!EDITABLE_SAMPLE_STATUSES.contains(normalized)) {
      throw business(
          HttpStatus.BAD_REQUEST,
          "INVALID_SAMPLE_ITEM_STATUS",
          "今回追加する柄のサンプル提出区分は サンプル提出あり / サンプル提出不要 から選択してください。");
    }
    return normalized;
  }

  private void requireSampleNotRequiredChangeNote(String status, String customerRequirement) {
    if (SAMPLE_NOT_REQUIRED.equals(status) && (customerRequirement == null || customerRequirement.isBlank())) {
      throw business(
          HttpStatus.BAD_REQUEST,
          "SAMPLE_NOT_REQUIRED_CHANGE_NOTE_REQUIRED",
          "サンプル提出不要の柄は顧客原稿要望 / 変更点を入力してください。");
    }
  }

  private void deleteSampleItem(long sampleItemId) {
    jdbcTemplate.update("delete from production_proof_sample_item_colors where sample_item_id = ?", sampleItemId);
    jdbcTemplate.update("delete from production_proof_sample_feedback_items where sample_item_id = ?", sampleItemId);
    jdbcTemplate.update("delete from production_proof_sample_stock_movements where sample_item_id = ?", sampleItemId);
    jdbcTemplate.update("delete from production_proof_sample_shipments where sample_item_id = ?", sampleItemId);
    jdbcTemplate.update("delete from business_files where biz_type = 'proof-sample-item' and biz_id = ?", String.valueOf(sampleItemId));
    jdbcTemplate.update("delete from production_proof_sample_items where sample_item_id = ?", sampleItemId);
  }

  private boolean hasReproofPattern(long proofRequestId) {
    Integer count =
        jdbcTemplate.queryForObject(
            """
            select count(*)
            from production_proof_sample_feedback_items f
            join production_proof_sample_items i on i.sample_item_id = f.sample_item_id
            where f.proof_request_id = ?
              and f.decision <> 'OK'
            """,
            Integer.class,
            proofRequestId);
    return count != null && count > 0;
  }

  private static boolean isNonOkProofDecision(String decision) {
    return decision != null && !"OK".equals(decision);
  }

  private boolean allSamplesHaveOkFeedback(long proofRequestId) {
    Integer count =
        jdbcTemplate.queryForObject(
            """
            select count(*)
            from production_proof_sample_items i
            left join production_proof_sample_feedback_items f on f.sample_item_id = i.sample_item_id
            where i.proof_request_id = ?
              and coalesce(f.decision, '') <> 'OK'
            """,
            Integer.class,
            proofRequestId);
    return currentRoundSampleItemCount(proofRequestId) > 0 && count != null && count == 0;
  }

  private void requireFinalSelectedColors(long proofRequestId) {
    List<String> missingItems =
        jdbcTemplate.query(
            """
            select i.item_name
            from production_proof_sample_items i
            where i.proof_request_id = ?
              and not exists (
                select 1
                from production_proof_sample_item_colors c
                where c.sample_item_id = i.sample_item_id
                  and c.final_selected = true
              )
            order by i.sort_order, i.sample_item_id
            """,
            (rs, rowNum) -> rs.getString("item_name"),
            proofRequestId);
    if (!missingItems.isEmpty()) {
      throw business(
          HttpStatus.BAD_REQUEST,
          "PROOF_FINAL_COLOR_REQUIRED",
          "下版へ進む前に最終採用色を選択してください: " + missingItems.getFirst());
    }
  }

  private LocalDate parseDate(String value) {
    return value == null || value.isBlank() ? null : LocalDate.parse(value);
  }

  private void requireProofTemplateReadable(ProofRequestTemplateSummaryDto template, CurrentUser user) {
    if ("PUBLIC".equals(template.visibility())
        || (user != null && template.ownerUserId() != null && template.ownerUserId().equals(user.userId()))
        || hasRole(user, "ADMIN", "SALES_MANAGER")) {
      return;
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "この操作を行う権限がありません。");
  }

  private void requireProofTemplateEditable(ProofRequestTemplateSummaryDto template, CurrentUser user) {
    if ((user != null && template.ownerUserId() != null && template.ownerUserId().equals(user.userId()))
        || ("PUBLIC".equals(template.visibility()) && hasRole(user, "SALES"))
        || hasRole(user, "ADMIN", "SALES_MANAGER")) {
      return;
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "この操作を行う権限がありません。");
  }

  private void requireRole(CurrentUser user, String... roles) {
    if (hasRole(user, roles)) {
      return;
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "この操作を行う権限がありません。");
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

  private ProofListDto proofList(ResultSet rs, int rowNum) throws SQLException {
    return new ProofListDto(
        rs.getLong("proof_request_id"),
        rs.getString("management_no"),
        rs.getString("case_no"),
        rs.getString("customer_name"),
        rs.getString("product_name"),
        rs.getDate("planned_delivery_date") == null
            ? null
            : rs.getDate("planned_delivery_date").toLocalDate().toString(),
        rs.getString("status"),
        rs.getString("assignee_name"),
        rs.getString("factory_name"),
        rs.getInt("round_no"),
        rs.getInt("reproof_count"),
        rs.getBoolean("first_proof_done"),
        rs.getString("reproof_reason_types"));
  }

  private ProofMainDto proofMain(ResultSet rs, int rowNum) throws SQLException {
    return new ProofMainDto(
        rs.getLong("proof_request_id"),
        rs.getString("management_no"),
        rs.getLong("case_id"),
        rs.getString("case_no"),
        rs.getObject("customer_id", Long.class),
        rs.getString("customer_name"),
        rs.getString("product_name"),
        rs.getString("product_category"),
        rs.getDate("request_date") == null ? null : rs.getDate("request_date").toLocalDate().toString(),
        rs.getDate("planned_delivery_date") == null
            ? null
            : rs.getDate("planned_delivery_date").toLocalDate().toString(),
        rs.getString("planned_quantity"),
        rs.getString("color_setting_notes"),
        rs.getString("shipping_address_notes"),
        rs.getString("remark"),
        rs.getString("status"),
        rs.getString("assignee_name"),
        rs.getInt("round_no"),
        rs.getString("parent_proof_no"),
        rs.getString("reproof_reason_types"),
        rs.getString("reproof_comment"));
  }

  private HandoffDto handoff(long proofRequestId) {
    return jdbcTemplate.queryForObject(
        """
        select h.proof_handoff_id, h.prepress_status, h.factory_share_status, h.shared_at, h.assignee_name,
               h.sample_factory_type, h.sample_factory_id,
               h.production_factory_type, h.production_factory_id,
               h.factories_same_flag, h.factory_selection_note,
               h.prepress_material_checked_flag, h.prepress_material_checked_at,
               u.display_name as prepress_material_checked_by_name
        from production_proof_handoffs h
        left join platform_users u on u.user_id = h.prepress_material_checked_by
        where proof_request_id = ?
        """,
        (rs, rowNum) ->
            new HandoffDto(
                rs.getLong("proof_handoff_id"),
                rs.getString("prepress_status"),
                rs.getString("factory_share_status"),
                rs.getTimestamp("shared_at") == null
                    ? null
                    : rs.getTimestamp("shared_at").toLocalDateTime().toString(),
                rs.getString("assignee_name"),
                rs.getString("sample_factory_type"),
                rs.getObject("sample_factory_id", Long.class),
                null,
                rs.getString("production_factory_type"),
                rs.getObject("production_factory_id", Long.class),
                null,
                rs.getBoolean("factories_same_flag"),
                rs.getString("factory_selection_note"),
                rs.getBoolean("prepress_material_checked_flag"),
                rs.getTimestamp("prepress_material_checked_at") == null
                    ? null
                    : rs.getTimestamp("prepress_material_checked_at").toLocalDateTime().toString(),
                rs.getString("prepress_material_checked_by_name")),
        proofRequestId);
  }

  private List<HandoffFileDto> handoffFiles(long proofRequestId) {
    return jdbcTemplate.query(
        """
        select f.proof_handoff_file_id, f.file_role, f.file_name, f.owner_name, f.status
        from production_proof_handoff_files f
        join production_proof_handoffs h on h.proof_handoff_id = f.proof_handoff_id
        where h.proof_request_id = ?
        order by f.proof_handoff_file_id
        """,
        (rs, rowNum) ->
            new HandoffFileDto(
                rs.getLong("proof_handoff_file_id"),
                rs.getString("file_role"),
                rs.getString("file_name"),
                rs.getString("owner_name"),
                rs.getString("status")),
        proofRequestId);
  }

  private ReceivingDto receiving(long proofRequestId) {
    List<ReceivingDto> records = jdbcTemplate.query(
        """
        select proof_receiving_id, received_date, receiver_name, received_quantity,
               appearance_result, tracking_no, delivery_company, shipped_date, arrived_date,
               status, remark
        from production_proof_receivings
        where proof_request_id = ?
        order by proof_receiving_id desc
        limit 1
        """,
        (rs, rowNum) ->
            new ReceivingDto(
                rs.getLong("proof_receiving_id"),
                rs.getDate("received_date") == null ? null : rs.getDate("received_date").toLocalDate().toString(),
                rs.getString("receiver_name"),
                rs.getObject("received_quantity", Integer.class),
                rs.getString("appearance_result"),
                rs.getString("tracking_no"),
                rs.getString("delivery_company"),
                rs.getDate("shipped_date") == null ? null : rs.getDate("shipped_date").toLocalDate().toString(),
                rs.getDate("arrived_date") == null ? null : rs.getDate("arrived_date").toLocalDate().toString(),
                rs.getString("status"),
                rs.getString("remark")),
        proofRequestId);
    return records.isEmpty() ? new ReceivingDto(0, null, null, null, null, null, null, null, null, "未受入", null) : records.getFirst();
  }

  private List<SortingDto> sorting(long proofRequestId) {
    return jdbcTemplate.query(
        """
        select s.sorting_id, s.destination_name, s.quantity, s.delivery_method, s.status
        from production_proof_sorting_destinations s
        join production_proof_receivings r on r.proof_receiving_id = s.proof_receiving_id
        where r.proof_request_id = ?
        order by s.sorting_id
        """,
        (rs, rowNum) ->
            new SortingDto(
                rs.getLong("sorting_id"),
                rs.getString("destination_name"),
                rs.getInt("quantity"),
                rs.getString("delivery_method"),
                rs.getString("status")),
        proofRequestId);
  }

  private List<SampleFeedbackDto> feedback(long proofRequestId) {
    return jdbcTemplate.query(
        """
        select sample_feedback_id, decision, reasons, comment, registered_at
        from production_sample_feedback
        where proof_request_id = ?
        order by sample_feedback_id desc
        """,
        (rs, rowNum) ->
            new SampleFeedbackDto(
                rs.getLong("sample_feedback_id"),
                rs.getString("decision"),
                rs.getString("reasons"),
                rs.getString("comment"),
                rs.getTimestamp("registered_at").toLocalDateTime().toString()),
        proofRequestId);
  }

  private List<ProofSampleItemDto> sampleItems(long proofRequestId) {
    return jdbcTemplate.query(
        """
        select i.sample_item_id, i.proof_request_id, i.case_id, i.source_sample_item_id,
               i.item_name, i.customer_requirement, i.customer_file_id, i.planned_quantity,
               i.status, i.sort_order
        from production_proof_sample_items i
        where i.proof_request_id = ?
        order by i.sort_order, i.sample_item_id
        """,
        (rs, rowNum) -> {
          long sampleItemId = rs.getLong("sample_item_id");
          Long sourceSampleItemId = rs.getObject("source_sample_item_id", Long.class);
          return new ProofSampleItemDto(
              sampleItemId,
              rs.getLong("proof_request_id"),
              rs.getLong("case_id"),
              sourceSampleItemId,
              rs.getString("item_name"),
              rs.getString("customer_requirement"),
              rs.getObject("customer_file_id", Long.class),
              rs.getObject("planned_quantity", Integer.class),
              rs.getString("status"),
              rs.getInt("sort_order"),
              sampleItemColors(sampleItemId),
              sampleItemFiles(sampleItemId),
              sampleFeedbackItemForDisplay(sampleItemId, sourceSampleItemId));
        },
        proofRequestId);
  }

  private void ensureInitialProofSampleItems(long proofRequestId, long caseId, int roundNo) {
    if (roundNo != 1) {
      return;
    }
    Integer existing =
        jdbcTemplate.queryForObject(
            "select count(*) from production_proof_sample_items where proof_request_id = ?",
            Integer.class,
            proofRequestId);
    if (existing != null && existing > 0) {
      return;
    }
    Integer styleCount =
        jdbcTemplate.queryForObject(
            "select style_count from core_cases where case_id = ?",
            Integer.class,
            caseId);
    if (styleCount == null || styleCount < 1) {
      return;
    }
    for (int index = 1; index <= styleCount; index++) {
      jdbcTemplate.update(
          """
          insert into production_proof_sample_items
            (proof_request_id, case_id, item_name, customer_requirement, planned_quantity, status, sort_order)
          values (?, ?, ?, null, null, 'PLANNED', ?)
          """,
          proofRequestId,
          caseId,
          "柄" + index,
          index * 10);
    }
  }

  private List<ProofSampleItemColorDto> sampleItemColors(long sampleItemId) {
    return jdbcTemplate.query(
        """
        select color_candidate_id, sample_item_id, color_name, planned_quantity, final_selected, sort_order
        from production_proof_sample_item_colors
        where sample_item_id = ?
        order by sort_order, color_candidate_id
        """,
        (rs, rowNum) ->
            new ProofSampleItemColorDto(
                rs.getLong("color_candidate_id"),
                rs.getLong("sample_item_id"),
                rs.getString("color_name"),
                rs.getInt("planned_quantity"),
                rs.getBoolean("final_selected"),
                rs.getInt("sort_order")),
        sampleItemId);
  }

  private List<ProofSampleItemFileDto> sampleItemFiles(long sampleItemId) {
    return jdbcTemplate.query(
        """
        select id, file_type, file_name, file_url, remark, uploaded_at
        from business_files
        where biz_type = 'proof-sample-item'
          and biz_id = ?
        order by id desc
        """,
        (rs, rowNum) ->
            new ProofSampleItemFileDto(
                rs.getLong("id"),
                rs.getString("file_type"),
                rs.getString("file_name"),
                rs.getString("file_url"),
                rs.getString("remark"),
                rs.getTimestamp("uploaded_at") == null ? null : rs.getTimestamp("uploaded_at").toLocalDateTime().toString()),
        String.valueOf(sampleItemId));
  }

  private ProofSampleFeedbackItemDto sampleFeedbackItem(long sampleItemId) {
    List<ProofSampleFeedbackItemDto> rows =
        jdbcTemplate.query(
            """
            select feedback_item_id, sample_item_id, decision, reason, comment, registered_at
            from production_proof_sample_feedback_items
            where sample_item_id = ?
            """,
            (rs, rowNum) ->
                new ProofSampleFeedbackItemDto(
                    rs.getLong("feedback_item_id"),
                    rs.getLong("sample_item_id"),
                    rs.getString("decision"),
                    rs.getString("reason"),
                    rs.getString("comment"),
                    rs.getTimestamp("registered_at") == null ? null : rs.getTimestamp("registered_at").toLocalDateTime().toString()),
            sampleItemId);
    return rows.isEmpty() ? null : rows.getFirst();
  }

  private ProofSampleFeedbackItemDto sampleFeedbackItemForDisplay(long sampleItemId, Long sourceSampleItemId) {
    ProofSampleFeedbackItemDto own = sampleFeedbackItem(sampleItemId);
    if (own != null || sourceSampleItemId == null) {
      return own;
    }
    return sampleFeedbackItem(sourceSampleItemId);
  }

  private List<ProofSampleShipmentDto> sampleShipments(long proofRequestId) {
    return jdbcTemplate.query(
        """
        select s.shipment_id, s.proof_request_id, s.sample_item_id, i.item_name,
               s.color_candidate_id, coalesce(s.color_name, c.color_name) as color_name,
               s.destination_type, s.recipient_name, s.quantity, s.shipped_date, s.tracking_no, s.delivery_company,
               s.remark, s.created_at
        from production_proof_sample_shipments s
        join production_proof_sample_items i on i.sample_item_id = s.sample_item_id
        left join production_proof_sample_item_colors c on c.color_candidate_id = s.color_candidate_id
        where s.proof_request_id = ?
        order by s.shipment_id desc
        """,
        (rs, rowNum) ->
            new ProofSampleShipmentDto(
                rs.getLong("shipment_id"),
                rs.getLong("proof_request_id"),
                rs.getLong("sample_item_id"),
                rs.getString("item_name"),
                rs.getObject("color_candidate_id", Long.class),
                rs.getString("color_name"),
                rs.getString("destination_type"),
                rs.getString("recipient_name"),
                rs.getInt("quantity"),
                rs.getDate("shipped_date") == null ? null : rs.getDate("shipped_date").toLocalDate().toString(),
                rs.getString("tracking_no"),
                rs.getString("delivery_company"),
                rs.getString("remark"),
                rs.getTimestamp("created_at") == null ? null : rs.getTimestamp("created_at").toLocalDateTime().toString()),
        proofRequestId);
  }

  private List<ProofSampleStockMovementDto> sampleStockMovements(long proofRequestId) {
    return jdbcTemplate.query(
        """
        select m.movement_id, m.proof_request_id, m.sample_item_id, i.item_name, m.source_shipment_id,
               m.movement_type, m.destination_name, m.quantity, m.moved_date, m.operator_name,
               m.remark, m.created_at
        from production_proof_sample_stock_movements m
        join production_proof_sample_items i on i.sample_item_id = m.sample_item_id
        where m.proof_request_id = ?
        order by m.movement_id desc
        """,
        (rs, rowNum) ->
            new ProofSampleStockMovementDto(
                rs.getLong("movement_id"),
                rs.getLong("proof_request_id"),
                rs.getLong("sample_item_id"),
                rs.getString("item_name"),
                rs.getObject("source_shipment_id", Long.class),
                rs.getString("movement_type"),
                rs.getString("destination_name"),
                rs.getInt("quantity"),
                rs.getDate("moved_date") == null ? null : rs.getDate("moved_date").toLocalDate().toString(),
                rs.getString("operator_name"),
                rs.getString("remark"),
                rs.getTimestamp("created_at") == null ? null : rs.getTimestamp("created_at").toLocalDateTime().toString()),
        proofRequestId);
  }

  private List<ProofSuppliedMaterialDto> suppliedMaterials(long proofRequestId) {
    List<ProofSuppliedMaterialDto> saved = jdbcTemplate.query(
        """
        select supplied_material_id, proof_request_id, case_id, material_name, order_target, quantity,
               planned_from_date, planned_to_date, detail_text, checked_flag, sort_order, updated_at
        from production_proof_supplied_materials
        where proof_request_id = ?
        order by sort_order, supplied_material_id
        """,
        (rs, rowNum) ->
            new ProofSuppliedMaterialDto(
                rs.getLong("supplied_material_id"),
                rs.getLong("proof_request_id"),
                rs.getLong("case_id"),
                rs.getString("material_name"),
                rs.getString("order_target"),
                rs.getObject("quantity", Integer.class),
                rs.getDate("planned_from_date") == null ? null : rs.getDate("planned_from_date").toLocalDate().toString(),
                rs.getDate("planned_to_date") == null ? null : rs.getDate("planned_to_date").toLocalDate().toString(),
                rs.getString("detail_text"),
                rs.getBoolean("checked_flag"),
                rs.getInt("sort_order"),
                rs.getTimestamp("updated_at") == null ? null : rs.getTimestamp("updated_at").toLocalDateTime().toString()),
        proofRequestId);
    if (!saved.isEmpty()) {
      return supplementSavedSuppliedMaterialDetails(proofRequestId, saved);
    }
    return derivedSuppliedMaterials(proofRequestId);
  }

  private List<ProofSuppliedMaterialDto> supplementSavedSuppliedMaterialDetails(
      long proofRequestId, List<ProofSuppliedMaterialDto> saved) {
    List<ProofSuppliedMaterialDto> derived = derivedSuppliedMaterials(proofRequestId);
    if (derived.isEmpty()) {
      return saved;
    }
    Map<String, String> derivedDetails = new LinkedHashMap<>();
    for (ProofSuppliedMaterialDto item : derived) {
      if (item.detailText() != null && !item.detailText().isBlank()) {
        derivedDetails.put(suppliedMaterialKey(item.materialName(), item.orderTarget()), item.detailText());
      }
    }
    if (derivedDetails.isEmpty()) {
      return saved;
    }
    List<ProofSuppliedMaterialDto> supplemented = new ArrayList<>();
    for (ProofSuppliedMaterialDto item : saved) {
      String detailText = blankToNull(item.detailText());
      if (detailText == null) {
        detailText = derivedDetails.get(suppliedMaterialKey(item.materialName(), item.orderTarget()));
      }
      supplemented.add(
          new ProofSuppliedMaterialDto(
              item.suppliedMaterialId(),
              item.proofRequestId(),
              item.caseId(),
              item.materialName(),
              item.orderTarget(),
              item.quantity(),
              item.plannedFromDate(),
              item.plannedToDate(),
              detailText,
              item.checked(),
              item.sortOrder(),
              item.updatedAt()));
    }
    return supplemented;
  }

  private static String suppliedMaterialKey(String materialName, String orderTarget) {
    return defaultString(cleanCostGridText(materialName), "") + "|" + defaultString(cleanCostGridText(orderTarget), "");
  }

  private List<ProofSuppliedMaterialDto> derivedSuppliedMaterials(long proofRequestId) {
    ProofIdentity proof = proofIdentity(String.valueOf(proofRequestId));
    Long sheetId = currentQuoteFirstQuantitySheetId(proof.caseId());
    if (sheetId == null) {
      return List.of();
    }
    int quantity = sampleRequestedQuantityTotal(proofRequestId);
    List<ProofSuppliedMaterialSource> sources =
        jdbcTemplate.query(
            """
            select r.row_key, r.sort_order,
                   coalesce(nullif(part.raw_value, ''), nullif(part.calculated_value, ''), r.label) as material_name,
                   coalesce(nullif(target.raw_value, ''), nullif(target.calculated_value, '')) as order_target,
                   coalesce(nullif(material.raw_value, ''), nullif(material.calculated_value, '')) as material_detail,
                   coalesce(nullif(size.raw_value, ''), nullif(size.calculated_value, '')) as size_detail,
                   coalesce(nullif(print.raw_value, ''), nullif(print.calculated_value, '')) as print_detail,
                   coalesce(nullif(process.raw_value, ''), nullif(process.calculated_value, '')) as process_detail,
                   coalesce(nullif(delivery.raw_value, ''), nullif(delivery.calculated_value, '')) as delivery_detail,
                   coalesce(nullif(order_qty.raw_value, ''), nullif(order_qty.calculated_value, '')) as order_quantity,
                   coalesce(nullif(unit_price.raw_value, ''), nullif(unit_price.calculated_value, '')) as unit_price,
                   coalesce(nullif(amount.raw_value, ''), nullif(amount.calculated_value, '')) as amount
            from quote_cost_grid_workbook_rows r
            left join quote_cost_grid_workbook_cells part
              on part.workbook_sheet_id = r.workbook_sheet_id
             and part.row_key = r.row_key
             and part.column_key = 'B'
            left join quote_cost_grid_workbook_cells material
              on material.workbook_sheet_id = r.workbook_sheet_id
             and material.row_key = r.row_key
             and material.column_key = 'D'
            left join quote_cost_grid_workbook_cells size
              on size.workbook_sheet_id = r.workbook_sheet_id
             and size.row_key = r.row_key
             and size.column_key = 'G'
            left join quote_cost_grid_workbook_cells print
              on print.workbook_sheet_id = r.workbook_sheet_id
             and print.row_key = r.row_key
             and print.column_key = 'J'
            left join quote_cost_grid_workbook_cells process
              on process.workbook_sheet_id = r.workbook_sheet_id
             and process.row_key = r.row_key
             and process.column_key = 'Q'
            left join quote_cost_grid_workbook_cells delivery
              on delivery.workbook_sheet_id = r.workbook_sheet_id
             and delivery.row_key = r.row_key
             and delivery.column_key = 'Y'
            left join quote_cost_grid_workbook_cells target
              on target.workbook_sheet_id = r.workbook_sheet_id
             and target.row_key = r.row_key
             and target.column_key = 'R'
            left join quote_cost_grid_workbook_cells order_qty
              on order_qty.workbook_sheet_id = r.workbook_sheet_id
             and order_qty.row_key = r.row_key
             and order_qty.column_key = 'AC'
            left join quote_cost_grid_workbook_cells unit_price
              on unit_price.workbook_sheet_id = r.workbook_sheet_id
             and unit_price.row_key = r.row_key
             and unit_price.column_key = 'AF'
            left join quote_cost_grid_workbook_cells amount
              on amount.workbook_sheet_id = r.workbook_sheet_id
             and amount.row_key = r.row_key
             and amount.column_key = 'AH'
            where r.workbook_sheet_id = ?
            order by r.sort_order, r.workbook_row_id
            """,
            (rs, rowNum) ->
                new ProofSuppliedMaterialSource(
                    rs.getString("row_key"),
                    rs.getInt("sort_order"),
                    cleanCostGridText(rs.getString("material_name")),
                    cleanCostGridText(rs.getString("order_target")),
                    cleanCostGridText(rs.getString("order_quantity")),
                    cleanCostGridText(rs.getString("amount")),
                    costDetailText(
                        rs.getString("material_detail"),
                        rs.getString("size_detail"),
                        rs.getString("print_detail"),
                        rs.getString("process_detail"),
                        rs.getString("delivery_detail"),
                        rs.getString("order_quantity"),
                        rs.getString("unit_price"),
                        rs.getString("amount"))),
            sheetId);
    List<ProofSuppliedMaterialDto> materials = new ArrayList<>();
    for (ProofSuppliedMaterialSource source : sources) {
      if (!isActionableSuppliedMaterial(source.materialName(), source.orderQuantity(), source.amount())) {
        continue;
      }
      materials.add(
          new ProofSuppliedMaterialDto(
              null,
              proof.proofRequestId(),
              proof.caseId(),
              source.materialName(),
              meaningfulCostGridText(source.orderTarget()),
              quantity,
              null,
              null,
              source.detailText(),
              true,
              materials.size() * 10 + 10,
              null));
    }
    return materials;
  }

  private Long currentQuoteFirstQuantitySheetId(long caseId) {
    List<Long> sheetIds =
        jdbcTemplate.query(
            """
            select s.workbook_sheet_id
            from quote_versions q
            join quote_cost_grid_workbooks w on w.quote_version_id = q.quote_version_id
            join quote_cost_grid_workbook_sheets s on s.grid_workbook_id = w.grid_workbook_id
            where q.case_id = ?
              and s.sheet_role = 'cost_quantity'
            order by case when q.status = '現行' then 0 else 1 end,
                     q.quote_version_id desc,
                     s.sort_order,
                     s.workbook_sheet_id
            limit 1
            """,
            (rs, rowNum) -> rs.getLong("workbook_sheet_id"),
            caseId);
    return sheetIds.isEmpty() ? null : sheetIds.getFirst();
  }

  private int sampleRequestedQuantityTotal(long proofRequestId) {
    Integer total =
        jdbcTemplate.queryForObject(
            """
            select coalesce(sum(coalesce(item.planned_quantity, 0)), 0)
            from production_proof_sample_items item
            where item.proof_request_id = ?
            """,
            Integer.class,
            proofRequestId);
    return total == null ? 0 : total;
  }

  private static String cleanCostGridText(String value) {
    if (value == null) {
      return null;
    }
    String cleaned = value.trim();
    return cleaned.isEmpty() ? null : cleaned;
  }

  private static String meaningfulCostGridText(String value) {
    String cleaned = cleanCostGridText(value);
    if (cleaned == null || "0".equals(cleaned) || "-".equals(cleaned)) {
      return null;
    }
    return cleaned;
  }

  private static boolean isActionableSuppliedMaterial(String materialName, String orderQuantity, String amount) {
    if (materialName == null) {
      return false;
    }
    if ("0".equals(materialName) || "-".equals(materialName)) {
      return false;
    }
    if ("本体".equals(materialName) || "合計".equals(materialName)) {
      return false;
    }
    return isPositiveCostNumber(orderQuantity) && isPositiveCostNumber(amount);
  }

  private static boolean isPositiveCostNumber(String value) {
    String cleaned = meaningfulCostGridText(value);
    if (cleaned == null) {
      return false;
    }
    try {
      return new BigDecimal(cleaned.replace(",", "")).compareTo(BigDecimal.ZERO) > 0;
    } catch (NumberFormatException ignored) {
      return false;
    }
  }

  private static String costDetailText(
      String material,
      String size,
      String print,
      String process,
      String delivery,
      String orderQuantity,
      String unitPrice,
      String amount) {
    List<String> details = new ArrayList<>();
    addCostDetail(details, "材料", material);
    addCostDetail(details, "サイズ", size);
    addCostDetail(details, "印刷色", print);
    addCostDetail(details, "加工", process);
    addCostDetail(details, "部材納期", delivery);
    addCostDetail(details, "発注数量", orderQuantity);
    addCostDetail(details, "単価", unitPrice);
    addCostDetail(details, "金額", amount);
    return details.isEmpty() ? null : String.join(" / ", details);
  }

  private static void addCostDetail(List<String> details, String label, String value) {
    String cleaned = cleanCostGridText(value);
    if (cleaned == null || "0".equals(cleaned) || "-".equals(cleaned)) {
      return;
    }
    details.add(label + ": " + cleaned);
  }

  private List<ProofRoundDto> proofRounds(long caseId) {
    return jdbcTemplate.query(
        """
        select proof_request_id, management_no, round_no, status, parent_proof_no,
               reproof_reason_types, reproof_comment
        from production_proof_requests
        where case_id = ?
        order by round_no, proof_request_id
        """,
        (rs, rowNum) ->
            new ProofRoundDto(
                rs.getLong("proof_request_id"),
                rs.getString("management_no"),
                rs.getInt("round_no"),
                rs.getString("status"),
                rs.getString("parent_proof_no"),
                rs.getString("reproof_reason_types"),
                rs.getString("reproof_comment")),
        caseId);
  }

  private ProofRequestSource proofSource(ResultSet rs, int rowNum) throws SQLException {
    return new ProofRequestSource(
        rs.getLong("proof_request_id"),
        rs.getLong("case_id"),
        rs.getObject("artwork_data_id", Long.class),
        rs.getString("management_no"),
        rs.getObject("requested_by", Long.class),
        rs.getObject("assignee_user_id", Long.class),
        rs.getString("assignee_name"),
        rs.getString("product_name"),
        rs.getString("part_sizes_text"),
        rs.getObject("design_count", Integer.class),
        rs.getDate("planned_delivery_date") == null ? null : rs.getDate("planned_delivery_date").toLocalDate(),
        rs.getString("planned_quantity"),
        rs.getBoolean("direct_ship_flag"),
        rs.getBoolean("pattern_output_flag"),
        rs.getString("machine_mode"),
        rs.getString("color_setting_notes"),
        rs.getString("proof_arrival_desired_at"),
        rs.getString("required_quantity"),
        rs.getString("accessories_notes"),
        rs.getString("proof_spec_notes"),
        rs.getString("shipping_address_notes"),
        rs.getString("remark"),
        rs.getInt("round_no"));
  }

  private void copyProofFiles(long previousProofId, long newProofId, long caseId) {
    jdbcTemplate.update(
        """
        insert into business_files
          (biz_type, biz_id, case_id, file_type, file_name, file_url, file_size,
           mime_type, storage_provider, storage_key, uploaded_by, remark)
        select biz_type, ?, ?, file_type, file_name, file_url, file_size,
               mime_type, storage_provider, storage_key, uploaded_by,
               concat('前回ラウンドからコピー: ', coalesce(remark, ''))
        from business_files
        where biz_type = 'proof'
          and biz_id = cast(? as char)
          and file_type in ('customer_original', 'sample_jpg', 'artwork_data', 'proof_pdf', 'prepress_design', 'plate_file', 'production_file')
        """,
        String.valueOf(newProofId),
        caseId,
        previousProofId);
  }

  private Long latestReceivingId(long proofRequestId) {
    List<Long> ids =
        jdbcTemplate.query(
            """
            select proof_receiving_id
            from production_proof_receivings
            where proof_request_id = ?
            order by proof_receiving_id desc
            limit 1
            """,
            (rs, rowNum) -> rs.getLong("proof_receiving_id"),
            proofRequestId);
    return ids.isEmpty() ? null : ids.getFirst();
  }

  private PlateReleaseDto plate(ResultSet rs, int rowNum) throws SQLException {
    return new PlateReleaseDto(
        rs.getLong("plate_release_id"),
        rs.getLong("case_id"),
        rs.getString("approval_content"),
        rs.getString("final_spec"),
        rs.getObject("mass_quantity", Integer.class),
        rs.getString("delivery_schedule"),
        rs.getString("production_route"),
        rs.getString("factory_name"),
        rs.getString("status"));
  }

  private ProductionInstructionDto instruction(ResultSet rs, int rowNum) throws SQLException {
    return new ProductionInstructionDto(
        rs.getLong("production_instruction_id"),
        rs.getLong("case_id"),
        rs.getString("notification_method"),
        rs.getString("status"),
        rs.getString("factory_name"),
        rs.getTimestamp("sent_at") == null ? null : rs.getTimestamp("sent_at").toLocalDateTime().toString(),
        rs.getTimestamp("fax_marked_at") == null
            ? null
            : rs.getTimestamp("fax_marked_at").toLocalDateTime().toString());
  }

  private ProductionStatusHistoryDto statusHistory(ResultSet rs, int rowNum) throws SQLException {
    return new ProductionStatusHistoryDto(
        rs.getLong("id"),
        rs.getLong("case_id"),
        rs.getLong("production_instruction_id"),
        rs.getString("from_status"),
        rs.getString("to_status"),
        rs.getString("action"),
        rs.getObject("operator", Long.class),
        rs.getTimestamp("operated_at") == null ? null : rs.getTimestamp("operated_at").toLocalDateTime().toString(),
        rs.getString("remark"));
  }

  private static String caseStatusForProduction(String status) {
    return switch (status) {
      case "生産連絡済み" -> "PRODUCTION_INSTRUCTION_SENT";
      case "生産中" -> "PRODUCTION_IN_PROGRESS";
      case "生産完了" -> "PRODUCTION_COMPLETED";
      case "出荷済み" -> "SHIPPED";
      default -> "PRODUCTION_IN_PROGRESS";
    };
  }

  private static String defaultString(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }

  private static String samplePatternName(int index) {
    int cursor = index + 1;
    StringBuilder label = new StringBuilder();
    while (cursor > 0) {
      cursor--;
      label.insert(0, (char) ('A' + (cursor % 26)));
      cursor = cursor / 26;
    }
    return "柄" + label;
  }

  private static String blankToNull(String value) {
    return value == null || value.isBlank() ? null : value;
  }

  record ProofListDto(
      long proofRequestId,
      String proofNo,
      String caseNo,
      String customerName,
      String productName,
      String plannedDeliveryDate,
      String status,
      String assigneeName,
      String factoryName,
      int roundNo,
      int reproofCount,
      boolean firstProofDone,
      String reproofReasonTypes) {}

  record ProofDetailDto(
      ProofMainDto main,
      HandoffDto handoff,
      List<HandoffFileDto> handoffFiles,
      ReceivingDto receiving,
      List<SortingDto> sorting,
      List<SampleFeedbackDto> feedback,
      List<ProofSampleItemDto> sampleItems,
      List<ProofSampleShipmentDto> sampleShipments,
      List<ProofSampleStockMovementDto> sampleStockMovements,
      List<ProofRequestFormRevisionDto> requestFormRevisions,
      List<ProofSuppliedMaterialDto> suppliedMaterials,
      List<ProofRoundDto> rounds) {}

  record ProofMainDto(
      long proofRequestId,
      String proofNo,
      long caseId,
      String caseNo,
      Long customerId,
      String customerName,
      String productName,
      String productCategory,
      String requestDate,
      String plannedDeliveryDate,
      String plannedQuantity,
      String colorSettingNotes,
      String shippingAddressNotes,
      String remark,
      String status,
      String assigneeName,
      int roundNo,
      String parentProofNo,
      String reproofReasonTypes,
      String reproofComment) {}

  record HandoffDto(
      long proofHandoffId,
      String prepressStatus,
      String factoryShareStatus,
      String sharedAt,
      String assigneeName,
      String sampleFactoryType,
      Long sampleFactoryId,
      String sampleFactoryName,
      String productionFactoryType,
      Long productionFactoryId,
      String productionFactoryName,
      boolean factoriesSame,
      String factorySelectionNote,
      boolean prepressMaterialChecked,
      String prepressMaterialCheckedAt,
      String prepressMaterialCheckedByName) {}

  record ShareFactoryInput(
      String sampleFactoryType,
      Long sampleFactoryId,
      Boolean factoriesSame,
      String productionFactoryType,
      Long productionFactoryId,
      String factorySelectionNote) {}

  record HandoffFileDto(long id, String fileRole, String fileName, String ownerName, String status) {}

  record ReceivingDto(
      long proofReceivingId,
      String receivedDate,
      String receiverName,
      Integer receivedQuantity,
      String appearanceResult,
      String trackingNo,
      String deliveryCompany,
      String shippedDate,
      String arrivedDate,
      String status,
      String remark) {}

  record SortingDto(long sortingId, String destinationName, int quantity, String deliveryMethod, String status) {}

  record SampleFeedbackDto(long sampleFeedbackId, String decision, String reasons, String comment, String registeredAt) {}

  record SampleFeedbackInput(String decision, String reasons, String comment) {}

  record ProofSampleItemDto(
      long sampleItemId,
      long proofRequestId,
      long caseId,
      Long sourceSampleItemId,
      String itemName,
      String customerRequirement,
      Long customerFileId,
      Integer plannedQuantity,
      String status,
      int sortOrder,
      List<ProofSampleItemColorDto> colorCandidates,
      List<ProofSampleItemFileDto> files,
      ProofSampleFeedbackItemDto feedback) {}

  record ProofSampleItemColorDto(
      long colorCandidateId,
      long sampleItemId,
      String colorName,
      int plannedQuantity,
      boolean finalSelected,
      int sortOrder) {}

  record ProofSampleItemFileDto(
      long id,
      String fileType,
      String fileName,
      String fileUrl,
      String remark,
      String uploadedAt) {}

  record ProofSampleFeedbackItemDto(
      long feedbackItemId,
      long sampleItemId,
      String decision,
      String reason,
      String comment,
      String registeredAt) {}

  record ProofSampleShipmentDto(
      long shipmentId,
      long proofRequestId,
      long sampleItemId,
      String itemName,
      Long colorCandidateId,
      String colorName,
      String destinationType,
      String recipientName,
      int quantity,
      String shippedDate,
      String trackingNo,
      String deliveryCompany,
      String remark,
      String createdAt) {}

  record ProofSampleStockMovementDto(
      long movementId,
      long proofRequestId,
      long sampleItemId,
      String itemName,
      Long sourceShipmentId,
      String movementType,
      String destinationName,
      int quantity,
      String movedDate,
      String operatorName,
      String remark,
      String createdAt) {}

  record ProofSuppliedMaterialDto(
      Long suppliedMaterialId,
      long proofRequestId,
      long caseId,
      String materialName,
      String orderTarget,
      Integer quantity,
      String plannedFromDate,
      String plannedToDate,
      String detailText,
      boolean checked,
      int sortOrder,
      String updatedAt) {}

  record ReturnPrepressInput(String reason) {}

  record SaveSuppliedMaterialsInput(List<SaveSuppliedMaterialInput> items) {}

  record SaveSuppliedMaterialInput(
      Long suppliedMaterialId,
      String materialName,
      String orderTarget,
      Integer quantity,
      String plannedFromDate,
      String plannedToDate,
      String detailText,
      Boolean checked,
      Integer sortOrder) {}

  record ProofSuppliedMaterialSource(
      String rowKey,
      int sortOrder,
      String materialName,
      String orderTarget,
      String orderQuantity,
      String amount,
      String detailText) {}

  record SaveSampleItemsInput(List<SaveSampleItemInput> items) {}

  record SaveSampleItemInput(
      Long sampleItemId,
      String itemName,
      String customerRequirement,
      Long customerFileId,
      Integer plannedQuantity,
      String status,
      Integer sortOrder,
      List<SaveSampleItemColorInput> colorCandidates) {}

  record SaveSampleItemColorInput(
      Long colorCandidateId,
      String colorName,
      Integer plannedQuantity,
      Boolean finalSelected,
      Integer sortOrder) {}

  record SaveSampleShipmentInput(
      Long sampleItemId,
      Long colorCandidateId,
      String destinationType,
      String recipientName,
      Integer quantity,
      String shippedDate,
      String trackingNo,
      String deliveryCompany,
      String remark) {}

  record SaveSampleShipmentBatchInput(
      String destinationType,
      String recipientName,
      String shippedDate,
      String trackingNo,
      String deliveryCompany,
      String remark,
      List<SaveSampleShipmentBatchItemInput> items) {}

  record SaveSampleShipmentBatchItemInput(Long sampleItemId, Long colorCandidateId, Integer quantity) {}

  record SaveSampleStockMovementInput(
      Long sampleItemId,
      Long sourceShipmentId,
      String movementType,
      String destinationName,
      Integer quantity,
      String movedDate,
      String operatorName,
      String remark) {}

  record SaveSampleStockMovementBatchInput(
      String movementType,
      String destinationName,
      Integer quantity,
      String movedDate,
      String operatorName,
      String remark) {}

  record SaveSampleFeedbackItemsInput(List<SaveSampleFeedbackItemInput> items) {}

  record SaveSampleFeedbackItemInput(
      Long sampleItemId,
      String decision,
      String reason,
      String comment) {}

  record ProofIdentity(long proofRequestId, long caseId) {}

  record ProofVisibility(long proofRequestId, String status, String factoryShareStatus) {}

  record SampleItemIdentity(long sampleItemId, long proofRequestId, long caseId) {}

  record SampleColorIdentity(long colorCandidateId, long sampleItemId, long proofRequestId, String colorName) {}

  record FactoryIdentity(long factoryId, String factoryName, String factoryType) {}

  record NotificationContext(String proofNo, String caseNo, String productName) {}

  static final class ProofBusinessException extends RuntimeException {
    private final HttpStatus status;
    private final String code;

    ProofBusinessException(HttpStatus status, String code, String message) {
      super(message);
      this.status = status;
      this.code = code;
    }

    HttpStatus status() {
      return status;
    }

    String code() {
      return code;
    }
  }

  record ReproofInput(
      List<String> reasonTypes,
      String comment,
      Boolean copyFiles,
      String desiredDueDate,
      Integer sampleCount,
      Integer colorCount) {}

  record ReproofResultDto(long proofRequestId, String proofNo, int roundNo, String parentProofNo, ProofDetailDto proof) {}

  record ProofRequestTemplateSummaryDto(
      long templateId,
      String templateName,
      Long ownerUserId,
      String visibility,
      String status,
      String productCategory,
      boolean defaultForCategory,
      String createdAt,
      String updatedAt) {}

  record ProofRequestTemplateDetailDto(
      ProofRequestTemplateSummaryDto template,
      List<ProofRequestTemplateFieldDto> fields) {}

  record ProofRequestTemplateFieldDto(
      Long fieldId,
      String fieldKey,
      String fieldLabel,
      String valueType,
      String dropdownCategoryKey,
      boolean required,
      String defaultValue,
      String placeholderText,
      int sortOrder) {}

  record SaveProofRequestTemplateInput(
      String templateName,
      String visibility,
      String status,
      String productCategory,
      Boolean defaultForCategory,
      List<SaveProofRequestTemplateFieldInput> fields) {}

  record SaveProofRequestTemplateFieldInput(
      String fieldKey,
      String fieldLabel,
      String valueType,
      String dropdownCategoryKey,
      Boolean required,
      String defaultValue,
      String placeholderText,
      Integer sortOrder) {}

  record ProofRequestFormDto(
      Long templateId,
      String templateName,
      String productCategory,
      boolean defaultForCategory,
      List<ProofRequestFormValueDto> fields) {}

  record ProofRequestFormValueDto(
      String fieldKey,
      String fieldLabel,
      String valueType,
      String dropdownCategoryKey,
      boolean required,
      String valueText,
      Long fileId,
      String fileName,
      String placeholderText,
      int sortOrder) {}

  record SaveProofRequestFormInput(Long templateId, List<ProofRequestFormValueInput> fields) {}

  record ProofRequestFormValueInput(String fieldKey, String valueText, Long fileId) {}

  record ProofRequestFormRevisionDto(
      long revisionId,
      long proofRequestId,
      long templateId,
      String beforeFieldsJson,
      String afterFieldsJson,
      Long editedBy,
      String editorName,
      String editorRole,
      String editedAt,
      String remark) {}

  record ProofEditState(String status, int roundNo, int latestRound) {}

  record ProofRoundDto(
      long proofRequestId,
      String proofNo,
      int roundNo,
      String status,
      String parentProofNo,
      String reproofReasonTypes,
      String reproofComment) {}

  record ProofRequestSource(
      long proofRequestId,
      long caseId,
      Long artworkDataId,
      String managementNo,
      Long requestedBy,
      Long assigneeUserId,
      String assigneeName,
      String productName,
      String partSizesText,
      Integer designCount,
      LocalDate plannedDeliveryDate,
      String plannedQuantity,
      boolean directShipFlag,
      boolean patternOutputFlag,
      String machineMode,
      String colorSettingNotes,
      String proofArrivalDesiredAt,
      String requiredQuantity,
      String accessoriesNotes,
      String proofSpecNotes,
      String shippingAddressNotes,
      String remark,
      int roundNo) {}

  record PlateReleaseDto(
      long plateReleaseId,
      long caseId,
      String approvalContent,
      String finalSpec,
      Integer massQuantity,
      String deliverySchedule,
      String productionRoute,
      String factoryName,
      String status) {}

  record PlateReleaseInput(
      long caseId,
      Long proofRequestId,
      String approvalContent,
      String finalSpec,
      Integer massQuantity,
      String deliverySchedule,
      String productionRoute,
      Long factoryId) {}

  record ProductionInstructionDto(
      long productionInstructionId,
      long caseId,
      String notificationMethod,
      String status,
      String factoryName,
      String sentAt,
      String faxMarkedAt) {}

  record ProductionStatusInput(String toStatus, String action, String remark) {}

  record ProductionStatusHistoryDto(
      long id,
      long caseId,
      long productionInstructionId,
      String fromStatus,
      String toStatus,
      String action,
      Long operator,
      String operatedAt,
      String remark) {}
}
