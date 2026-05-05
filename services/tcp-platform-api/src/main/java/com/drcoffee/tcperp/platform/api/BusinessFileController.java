package com.drcoffee.tcperp.platform.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import io.minio.BucketExistsArgs;
import io.minio.GetObjectArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import java.io.InputStream;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/files")
class BusinessFileController {
  private final JdbcTemplate jdbcTemplate;
  private final MinioClient minioClient;
  private final String bucket;

  BusinessFileController(
      JdbcTemplate jdbcTemplate,
      @Value("${tcp-erp.minio.endpoint:${TCP_ERP_MINIO_ENDPOINT:http://localhost:9000}}")
          String endpoint,
      @Value("${tcp-erp.minio.access-key:${TCP_ERP_MINIO_ACCESS_KEY:minioadmin}}")
          String accessKey,
      @Value("${tcp-erp.minio.secret-key:${TCP_ERP_MINIO_SECRET_KEY:minioadmin}}")
          String secretKey,
      @Value("${tcp-erp.minio.bucket:${TCP_ERP_MINIO_BUCKET:tcp-erp}}") String bucket) {
    this.jdbcTemplate = jdbcTemplate;
    this.minioClient = MinioClient.builder().endpoint(endpoint).credentials(accessKey, secretKey).build();
    this.bucket = bucket;
  }

  @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  BusinessFileDto upload(
      @RequestParam("file") MultipartFile file,
      @RequestParam("bizType") String bizType,
      @RequestParam("bizId") String bizId,
      @RequestParam(value = "caseId", required = false) Long caseId,
      @RequestParam("fileType") String fileType,
      @RequestParam(value = "remark", required = false) String remark,
      CurrentUser currentUser)
      throws Exception {
    StorageResult storage = store(file, bizType);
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
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, bizType);
          statement.setString(2, bizId);
          statement.setObject(3, caseId);
          statement.setString(4, fileType);
          statement.setString(5, file.getOriginalFilename());
          statement.setString(6, storage.fileUrl());
          statement.setLong(7, file.getSize());
          statement.setString(8, file.getContentType());
          statement.setString(9, storage.storageProvider());
          statement.setString(10, storage.storageKey());
          statement.setObject(11, currentUser == null ? null : currentUser.userId());
          statement.setString(12, remark);
          return statement;
        },
        keyHolder);
    return get(keyHolder.getKey().longValue());
  }

  @GetMapping
  List<BusinessFileDto> list(
      @RequestParam("bizType") String bizType, @RequestParam("bizId") String bizId) {
    return jdbcTemplate.query(
        """
        select id, biz_type, biz_id, case_id, file_type, file_name, file_url, file_size,
               mime_type, storage_provider, storage_key, uploaded_by, uploaded_at, remark
        from business_files
        where biz_type = ? and biz_id = ?
        order by id desc
        """,
        this::file,
        bizType,
        bizId);
  }

  @DeleteMapping("/{fileId}")
  void delete(@PathVariable("fileId") long fileId) {
    jdbcTemplate.update("delete from business_files where id = ?", fileId);
  }

  @GetMapping("/{fileId}/download")
  ResponseEntity<InputStreamResource> download(@PathVariable("fileId") long fileId) throws Exception {
    StoredFile stored =
        jdbcTemplate.queryForObject(
            """
            select file_name, mime_type, storage_provider, storage_key
            from business_files
            where id = ?
            """,
            (rs, rowNum) ->
                new StoredFile(
                    rs.getString("file_name"),
                    rs.getString("mime_type"),
                    rs.getString("storage_provider"),
                    rs.getString("storage_key")),
            fileId);
    if (stored == null || stored.storageKey() == null || !"minio".equals(stored.storageProvider())) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File content is not available");
    }
    InputStream stream =
        minioClient.getObject(GetObjectArgs.builder().bucket(bucket).object(stored.storageKey()).build());
    String encodedName = URLEncoder.encode(stored.fileName(), StandardCharsets.UTF_8).replace("+", "%20");
    return ResponseEntity.ok()
        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encodedName)
        .contentType(MediaType.parseMediaType(stored.mimeType() == null ? "application/octet-stream" : stored.mimeType()))
        .body(new InputStreamResource(stream));
  }

  private BusinessFileDto get(long fileId) {
    return jdbcTemplate.queryForObject(
        """
        select id, biz_type, biz_id, case_id, file_type, file_name, file_url, file_size,
               mime_type, storage_provider, storage_key, uploaded_by, uploaded_at, remark
        from business_files
        where id = ?
        """,
        this::file,
        fileId);
  }

  private StorageResult store(MultipartFile file, String bizType) {
    String objectKey = "%s/%s/%s".formatted(bizType, UUID.randomUUID(), file.getOriginalFilename());
    try {
      ensureBucket();
      minioClient.putObject(
          PutObjectArgs.builder()
              .bucket(bucket)
              .object(objectKey)
              .stream(file.getInputStream(), file.getSize(), -1)
              .contentType(file.getContentType())
              .build());
      return new StorageResult("minio", objectKey, "minio://%s/%s".formatted(bucket, objectKey));
    } catch (Exception caught) {
      return new StorageResult("metadata", null, null);
    }
  }

  private void ensureBucket() throws Exception {
    boolean exists = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucket).build());
    if (!exists) {
      minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
    }
  }

  private BusinessFileDto file(ResultSet rs, int rowNum) throws SQLException {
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

  record StorageResult(String storageProvider, String storageKey, String fileUrl) {}

  record StoredFile(String fileName, String mimeType, String storageProvider, String storageKey) {}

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
