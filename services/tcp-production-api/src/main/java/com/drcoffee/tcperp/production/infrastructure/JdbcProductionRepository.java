package com.drcoffee.tcperp.production.infrastructure;

import com.drcoffee.tcperp.production.api.CreateArtworkDataRequest;
import com.drcoffee.tcperp.production.api.CreateProofAssetRequest;
import com.drcoffee.tcperp.production.api.CreateProofRequestRequest;
import com.drcoffee.tcperp.production.domain.ArtworkData;
import com.drcoffee.tcperp.production.domain.ProofAsset;
import com.drcoffee.tcperp.production.domain.ProofConfirmation;
import com.drcoffee.tcperp.production.domain.ProofConfirmationDecision;
import com.drcoffee.tcperp.production.domain.ProofRequest;
import com.drcoffee.tcperp.production.domain.ProofStatus;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcProductionRepository {
  private final JdbcTemplate jdbcTemplate;

  public JdbcProductionRepository(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  public ArtworkData createArtworkData(CreateArtworkDataRequest request) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          PreparedStatement statement =
              connection.prepareStatement(
                  """
                  insert into production_artwork_data
                    (case_id, product_name, design_count, expected_quantity, artwork_data_url,
                     proof_color_notes, proof_quantity_notes, delivery_schedule_notes,
                     customer_comment, registered_by)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  new String[] {"artwork_data_id"});
          statement.setLong(1, request.caseId());
          statement.setString(2, request.productName());
          setNullableInteger(statement, 3, request.designCount());
          setNullableInteger(statement, 4, request.expectedQuantity());
          statement.setString(5, request.artworkDataUrl());
          statement.setString(6, request.proofColorNotes());
          statement.setString(7, request.proofQuantityNotes());
          statement.setString(8, request.deliveryScheduleNotes());
          statement.setString(9, request.customerComment());
          setNullableLong(statement, 10, request.registeredBy());
          return statement;
        },
        keyHolder);
    return getArtworkData(keyHolder.getKey().longValue());
  }

  public ArtworkData getArtworkData(long artworkDataId) {
    List<ArtworkData> records =
        jdbcTemplate.query(
            """
            select artwork_data_id, case_id, product_name, design_count, expected_quantity,
                   artwork_data_url, proof_color_notes, proof_quantity_notes,
                   delivery_schedule_notes, customer_comment, registered_by, registered_at,
                   created_at
            from production_artwork_data
            where artwork_data_id = ?
            """,
            this::mapArtworkData,
            artworkDataId);
    if (records.isEmpty()) {
      throw new IllegalArgumentException("Artwork data not found: " + artworkDataId);
    }
    return records.getFirst();
  }

  public List<ArtworkData> listArtworkDataByCase(long caseId) {
    return jdbcTemplate.query(
        """
        select artwork_data_id, case_id, product_name, design_count, expected_quantity,
               artwork_data_url, proof_color_notes, proof_quantity_notes,
               delivery_schedule_notes, customer_comment, registered_by, registered_at,
               created_at
        from production_artwork_data
        where case_id = ?
        order by artwork_data_id desc
        """,
        this::mapArtworkData,
        caseId);
  }

  public ProofRequest createProofRequest(CreateProofRequestRequest request, ProofStatus status) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          PreparedStatement statement =
              connection.prepareStatement(
                  """
                  insert into production_proof_requests
                    (case_id, artwork_data_id, management_no, request_date, requested_by,
                     assignee_user_id, assignee_name, product_name, part_sizes_text, design_count,
                     planned_delivery_date, planned_quantity, direct_ship_flag,
                     pattern_output_flag, machine_mode, color_setting_notes,
                     proof_arrival_desired_at, required_quantity, accessories_notes,
                     proof_spec_notes, shipping_address_notes, remark, status)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  new String[] {"proof_request_id"});
          statement.setLong(1, request.caseId());
          statement.setLong(2, request.artworkDataId());
          statement.setString(3, request.managementNo());
          setNullableDate(statement, 4, request.requestDate());
          setNullableLong(statement, 5, request.requestedBy());
          setNullableLong(statement, 6, request.assigneeUserId());
          statement.setString(7, request.assigneeName());
          statement.setString(8, request.productName());
          statement.setString(9, request.partSizesText());
          setNullableInteger(statement, 10, request.designCount());
          setNullableDate(statement, 11, request.plannedDeliveryDate());
          statement.setString(12, request.plannedQuantity());
          statement.setBoolean(13, Boolean.TRUE.equals(request.directShipFlag()));
          statement.setBoolean(14, Boolean.TRUE.equals(request.patternOutputFlag()));
          statement.setString(15, request.machineMode());
          statement.setString(16, request.colorSettingNotes());
          statement.setString(17, request.proofArrivalDesiredAt());
          statement.setString(18, request.requiredQuantity());
          statement.setString(19, request.accessoriesNotes());
          statement.setString(20, request.proofSpecNotes());
          statement.setString(21, request.shippingAddressNotes());
          statement.setString(22, request.remark());
          statement.setString(23, status.name());
          return statement;
        },
        keyHolder);
    return getProofRequest(keyHolder.getKey().longValue());
  }

  public ProofRequest getProofRequest(long proofRequestId) {
    List<ProofRequest> records =
        jdbcTemplate.query(
            """
            select proof_request_id, case_id, artwork_data_id, management_no, request_date,
                   requested_by, assignee_name, product_name, part_sizes_text, design_count,
                   planned_delivery_date, planned_quantity, direct_ship_flag,
                   pattern_output_flag, machine_mode, color_setting_notes,
                   proof_arrival_desired_at, required_quantity, accessories_notes,
                   proof_spec_notes, shipping_address_notes, remark, status, created_at
            from production_proof_requests
            where proof_request_id = ?
            """,
            this::mapProofRequest,
            proofRequestId);
    if (records.isEmpty()) {
      throw new IllegalArgumentException("Proof request not found: " + proofRequestId);
    }
    return records.getFirst();
  }

  public List<ProofRequest> listProofRequestsByCase(long caseId) {
    return jdbcTemplate.query(
        """
        select proof_request_id, case_id, artwork_data_id, management_no, request_date,
               requested_by, assignee_name, product_name, part_sizes_text, design_count,
               planned_delivery_date, planned_quantity, direct_ship_flag, pattern_output_flag,
               machine_mode, color_setting_notes, proof_arrival_desired_at, required_quantity,
               accessories_notes, proof_spec_notes, shipping_address_notes, remark, status,
               created_at
        from production_proof_requests
        where case_id = ?
        order by proof_request_id desc
        """,
        this::mapProofRequest,
        caseId);
  }

  public ProofAsset createProofAsset(
      CreateProofAssetRequest request, String token, ProofStatus status) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          PreparedStatement statement =
              connection.prepareStatement(
                  """
                  insert into production_proof_assets
                    (case_id, proof_request_id, version_no, proof_pdf_url, proof_data_url,
                     remark, status, confirmation_token, uploaded_by)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  new String[] {"proof_asset_id"});
          statement.setLong(1, request.caseId());
          statement.setLong(2, request.proofRequestId());
          statement.setInt(3, request.versionNo());
          statement.setString(4, request.proofPdfUrl());
          statement.setString(5, request.proofDataUrl());
          statement.setString(6, request.remark());
          statement.setString(7, status.name());
          statement.setString(8, token);
          setNullableLong(statement, 9, request.uploadedBy());
          return statement;
        },
        keyHolder);
    return getProofAsset(keyHolder.getKey().longValue());
  }

  public ProofAsset getProofAsset(long proofAssetId) {
    List<ProofAsset> records =
        jdbcTemplate.query(
            """
            select proof_asset_id, case_id, proof_request_id, version_no, proof_pdf_url,
                   proof_data_url, remark, status, confirmation_token, uploaded_by, uploaded_at,
                   created_at
            from production_proof_assets
            where proof_asset_id = ?
            """,
            this::mapProofAsset,
            proofAssetId);
    if (records.isEmpty()) {
      throw new IllegalArgumentException("Proof asset not found: " + proofAssetId);
    }
    return records.getFirst();
  }

  public List<ProofAsset> listProofAssetsByCase(long caseId) {
    return jdbcTemplate.query(
        """
        select proof_asset_id, case_id, proof_request_id, version_no, proof_pdf_url,
               proof_data_url, remark, status, confirmation_token, uploaded_by, uploaded_at,
               created_at
        from production_proof_assets
        where case_id = ?
        order by proof_asset_id desc
        """,
        this::mapProofAsset,
        caseId);
  }

  public void createProofConfirmation(
      long proofAssetId,
      long proofRequestId,
      long caseId,
      String token,
      ProofConfirmationDecision decision,
      String comment) {
    jdbcTemplate.update(
        """
        insert into production_proof_confirmations
          (confirmation_token, proof_asset_id, proof_request_id, case_id, decision, comment)
        values (?, ?, ?, ?, ?, ?)
        """,
        token,
        proofAssetId,
        proofRequestId,
        caseId,
        decision.name(),
        comment);
  }

  public ProofConfirmation getProofConfirmation(String token) {
    List<ProofConfirmation> records =
        jdbcTemplate.query(
            """
            select c.confirmation_token, c.proof_asset_id, c.proof_request_id, c.case_id,
                   c.decision, c.comment, c.responded_at, r.product_name, a.proof_pdf_url,
                   a.proof_data_url, a.version_no
            from production_proof_confirmations c
            join production_proof_assets a on a.proof_asset_id = c.proof_asset_id
            join production_proof_requests r on r.proof_request_id = c.proof_request_id
            where c.confirmation_token = ?
            """,
            this::mapProofConfirmation,
            token);
    if (records.isEmpty()) {
      throw new IllegalArgumentException("Proof confirmation token not found");
    }
    return records.getFirst();
  }

  public ProofConfirmation updateProofConfirmation(
      String token, ProofConfirmationDecision decision, String comment) {
    ProofConfirmation current = getProofConfirmation(token);
    jdbcTemplate.update(
        """
        update production_proof_confirmations
        set decision = ?, comment = ?, responded_at = current_timestamp
        where confirmation_token = ?
        """,
        decision.name(),
        comment,
        token);
    jdbcTemplate.update(
        """
        update production_proof_assets
        set status = ?
        where proof_asset_id = ?
        """,
        proofStatusForDecision(decision).name(),
        current.proofAssetId());
    return getProofConfirmation(token);
  }

  private ArtworkData mapArtworkData(ResultSet rs, int rowNum) throws SQLException {
    return new ArtworkData(
        rs.getLong("artwork_data_id"),
        rs.getLong("case_id"),
        rs.getString("product_name"),
        nullableInteger(rs, "design_count"),
        nullableInteger(rs, "expected_quantity"),
        rs.getString("artwork_data_url"),
        rs.getString("proof_color_notes"),
        rs.getString("proof_quantity_notes"),
        rs.getString("delivery_schedule_notes"),
        rs.getString("customer_comment"),
        nullableLong(rs, "registered_by"),
        instant(rs, "registered_at"),
        instant(rs, "created_at"));
  }

  private ProofRequest mapProofRequest(ResultSet rs, int rowNum) throws SQLException {
    Date requestDate = rs.getDate("request_date");
    Date plannedDeliveryDate = rs.getDate("planned_delivery_date");
    return new ProofRequest(
        rs.getLong("proof_request_id"),
        rs.getLong("case_id"),
        rs.getLong("artwork_data_id"),
        rs.getString("management_no"),
        requestDate == null ? null : requestDate.toLocalDate(),
        nullableLong(rs, "requested_by"),
        rs.getString("assignee_name"),
        rs.getString("product_name"),
        rs.getString("part_sizes_text"),
        nullableInteger(rs, "design_count"),
        plannedDeliveryDate == null ? null : plannedDeliveryDate.toLocalDate(),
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
        ProofStatus.valueOf(rs.getString("status")),
        instant(rs, "created_at"));
  }

  private ProofAsset mapProofAsset(ResultSet rs, int rowNum) throws SQLException {
    return new ProofAsset(
        rs.getLong("proof_asset_id"),
        rs.getLong("case_id"),
        rs.getLong("proof_request_id"),
        rs.getInt("version_no"),
        rs.getString("proof_pdf_url"),
        rs.getString("proof_data_url"),
        rs.getString("remark"),
        ProofStatus.valueOf(rs.getString("status")),
        rs.getString("confirmation_token"),
        nullableLong(rs, "uploaded_by"),
        instant(rs, "uploaded_at"),
        instant(rs, "created_at"));
  }

  private ProofConfirmation mapProofConfirmation(ResultSet rs, int rowNum) throws SQLException {
    return new ProofConfirmation(
        rs.getLong("proof_asset_id"),
        rs.getLong("proof_request_id"),
        rs.getLong("case_id"),
        rs.getString("confirmation_token"),
        rs.getString("product_name"),
        rs.getString("proof_pdf_url"),
        rs.getString("proof_data_url"),
        rs.getInt("version_no"),
        ProofConfirmationDecision.valueOf(rs.getString("decision")),
        rs.getString("comment"),
        instant(rs, "responded_at"));
  }

  private static ProofStatus proofStatusForDecision(ProofConfirmationDecision decision) {
    return switch (decision) {
      case APPROVED -> ProofStatus.CUSTOMER_APPROVED;
      case CHANGE_REQUESTED -> ProofStatus.CHANGE_REQUESTED;
      case SPEC_CHANGE_REQUESTED -> ProofStatus.SPEC_CHANGE_REQUESTED;
      case PENDING -> ProofStatus.PENDING_CUSTOMER_CONFIRMATION;
    };
  }

  private static void setNullableDate(PreparedStatement statement, int index, LocalDate value)
      throws SQLException {
    if (value == null) {
      statement.setDate(index, null);
    } else {
      statement.setDate(index, Date.valueOf(value));
    }
  }

  private static void setNullableInteger(PreparedStatement statement, int index, Integer value)
      throws SQLException {
    if (value == null) {
      statement.setObject(index, null);
    } else {
      statement.setInt(index, value);
    }
  }

  private static void setNullableLong(PreparedStatement statement, int index, Long value)
      throws SQLException {
    if (value == null) {
      statement.setObject(index, null);
    } else {
      statement.setLong(index, value);
    }
  }

  private static Long nullableLong(ResultSet rs, String column) throws SQLException {
    long value = rs.getLong(column);
    return rs.wasNull() ? null : value;
  }

  private static Integer nullableInteger(ResultSet rs, String column) throws SQLException {
    int value = rs.getInt(column);
    return rs.wasNull() ? null : value;
  }

  private static Instant instant(ResultSet rs, String column) throws SQLException {
    Timestamp timestamp = rs.getTimestamp(column);
    return timestamp == null ? null : timestamp.toInstant();
  }
}
