package com.drcoffee.tcperp.production.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/production/v1")
class ProductionWorkflowController {
  private final JdbcTemplate jdbcTemplate;

  ProductionWorkflowController(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @GetMapping("/proofs")
  List<ProofListDto> proofs() {
    return jdbcTemplate.query(
        """
        select r.proof_request_id, r.management_no, r.case_id, c.case_no, c.customer_name,
               r.product_name, r.planned_delivery_date, r.status, r.assignee_name,
               f.factory_name
        from production_proof_requests r
        join core_cases c on c.case_id = r.case_id
        left join platform_factories f on f.factory_id = 1
        order by r.proof_request_id desc
        """,
        this::proofList);
  }

  @GetMapping("/proofs/{proofNo}")
  ProofDetailDto proof(@PathVariable("proofNo") String proofNo) {
    ProofMainDto main =
        jdbcTemplate.queryForObject(
            """
            select r.proof_request_id, r.management_no, r.case_id, c.case_no, c.customer_name,
                   r.product_name, r.request_date, r.planned_delivery_date, r.planned_quantity,
                   r.color_setting_notes, r.shipping_address_notes, r.remark, r.status,
                   r.assignee_name
            from production_proof_requests r
            join core_cases c on c.case_id = r.case_id
            where r.management_no = ? or cast(r.proof_request_id as char) = ?
            """,
            this::proofMain,
            proofNo,
            proofNo);
    return new ProofDetailDto(
        main,
        handoff(main.proofRequestId()),
        handoffFiles(main.proofRequestId()),
        receiving(main.proofRequestId()),
        sorting(main.proofRequestId()),
        feedback(main.proofRequestId()));
  }

  @PostMapping("/proof-handoffs/{proofRequestId}/send-prepress")
  ProofDetailDto sendPrepress(@PathVariable("proofRequestId") long proofRequestId) {
    jdbcTemplate.update(
        """
        update production_proof_handoffs
        set prepress_status = '制版依頼済み', updated_at = current_timestamp
        where proof_request_id = ?
        """,
        proofRequestId);
    updateProofStatus(proofRequestId, "PLATEMAKING_IN_PROGRESS", "制版へ送信");
    return proof(String.valueOf(proofRequestId));
  }

  @PostMapping("/proof-handoffs/{proofRequestId}/share-factory")
  ProofDetailDto shareFactory(@PathVariable("proofRequestId") long proofRequestId, CurrentUser user) {
    jdbcTemplate.update(
        """
        update production_proof_handoffs
        set factory_share_status = '工場共有済み', shared_at = current_timestamp,
            shared_by = ?, updated_at = current_timestamp
        where proof_request_id = ?
        """,
        user == null ? null : user.userId(),
        proofRequestId);
    updateProofStatus(proofRequestId, "PROOF_SAMPLE_IN_PROGRESS", "工場へ共有");
    return proof(String.valueOf(proofRequestId));
  }

  @PostMapping("/proof-receivings/{proofReceivingId}/feedback")
  @ResponseStatus(HttpStatus.CREATED)
  ProofDetailDto sampleFeedback(
      @PathVariable("proofReceivingId") long proofReceivingId,
      @RequestBody SampleFeedbackInput input,
      CurrentUser user) {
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
      updateCaseStatus(caseId, "WAITING_PLATE_RELEASE", "样品OK・待下版");
      jdbcTemplate.update(
          "update production_proof_receivings set status = 'OK', updated_at = current_timestamp where proof_receiving_id = ?",
          proofReceivingId);
    } else if ("reproof".equals(input.decision())) {
      updateCaseStatus(caseId, "REPROOF_REQUIRED", "再校正");
      jdbcTemplate.update(
          "update production_proof_receivings set status = '再校正', updated_at = current_timestamp where proof_receiving_id = ?",
          proofReceivingId);
    }
    return proof(String.valueOf(proofRequestId));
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
    return updateInstructionStatus(instructionId, "生産連絡済み", "生産連絡送信", "PRODUCTION_INSTRUCTION_SENT", user, null);
  }

  @PostMapping("/production-instructions/{instructionId}/status")
  ProductionInstructionDto updateInstructionStatus(
      @PathVariable("instructionId") long instructionId,
      @RequestBody ProductionStatusInput input,
      CurrentUser user) {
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
    jdbcTemplate.update("update production_proof_requests set status = ? where proof_request_id = ?", caseStatus, proofRequestId);
    Long caseId =
        jdbcTemplate.queryForObject(
            "select case_id from production_proof_requests where proof_request_id = ?",
            Long.class,
            proofRequestId);
    updateCaseStatus(caseId, caseStatus, action);
  }

  private void updateCaseStatus(Long caseId, String status, String action) {
    jdbcTemplate.update(
        "update core_cases set status = ?, updated_at = current_timestamp where case_id = ?",
        status,
        caseId);
    jdbcTemplate.update(
        """
        insert into core_business_activities (case_id, actor_name, action_text, activity_type, color)
        values (?, 'QuoteFlow', ?, 'PRODUCTION', 'blue')
        """,
        caseId,
        action);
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
        rs.getString("factory_name"));
  }

  private ProofMainDto proofMain(ResultSet rs, int rowNum) throws SQLException {
    return new ProofMainDto(
        rs.getLong("proof_request_id"),
        rs.getString("management_no"),
        rs.getLong("case_id"),
        rs.getString("case_no"),
        rs.getString("customer_name"),
        rs.getString("product_name"),
        rs.getDate("request_date") == null ? null : rs.getDate("request_date").toLocalDate().toString(),
        rs.getDate("planned_delivery_date") == null
            ? null
            : rs.getDate("planned_delivery_date").toLocalDate().toString(),
        rs.getString("planned_quantity"),
        rs.getString("color_setting_notes"),
        rs.getString("shipping_address_notes"),
        rs.getString("remark"),
        rs.getString("status"),
        rs.getString("assignee_name"));
  }

  private HandoffDto handoff(long proofRequestId) {
    return jdbcTemplate.queryForObject(
        """
        select proof_handoff_id, prepress_status, factory_share_status, shared_at, assignee_name
        from production_proof_handoffs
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
                rs.getString("assignee_name")),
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
    return jdbcTemplate.queryForObject(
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

  record ProofListDto(
      long proofRequestId,
      String proofNo,
      String caseNo,
      String customerName,
      String productName,
      String plannedDeliveryDate,
      String status,
      String assigneeName,
      String factoryName) {}

  record ProofDetailDto(
      ProofMainDto main,
      HandoffDto handoff,
      List<HandoffFileDto> handoffFiles,
      ReceivingDto receiving,
      List<SortingDto> sorting,
      List<SampleFeedbackDto> feedback) {}

  record ProofMainDto(
      long proofRequestId,
      String proofNo,
      long caseId,
      String caseNo,
      String customerName,
      String productName,
      String requestDate,
      String plannedDeliveryDate,
      String plannedQuantity,
      String colorSettingNotes,
      String shippingAddressNotes,
      String remark,
      String status,
      String assigneeName) {}

  record HandoffDto(
      long proofHandoffId,
      String prepressStatus,
      String factoryShareStatus,
      String sharedAt,
      String assigneeName) {}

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
