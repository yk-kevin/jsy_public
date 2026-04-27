package com.drcoffee.tcperp.platform.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import io.minio.BucketExistsArgs;
import io.minio.GetObjectArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/platform/v1/files")
class PlatformFileController {
  private final JdbcTemplate jdbcTemplate;
  private final MinioClient minioClient;
  private final String bucket;

  PlatformFileController(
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

  @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  FileDto upload(
      @RequestParam("file") MultipartFile file,
      @RequestParam(value = "businessDomain", required = false) String businessDomain,
      @RequestParam(value = "businessType", required = false) String businessType,
      @RequestParam(value = "businessId", required = false) String businessId,
      CurrentUser currentUser)
      throws Exception {
    ensureBucket();
    String objectKey = "%s/%s/%s".formatted(nullToDefault(businessDomain, "common"), UUID.randomUUID(), file.getOriginalFilename());
    minioClient.putObject(
        PutObjectArgs.builder()
            .bucket(bucket)
            .object(objectKey)
            .stream(file.getInputStream(), file.getSize(), -1)
            .contentType(file.getContentType())
            .build());
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_files
                    (bucket_name, object_key, original_file_name, content_type, file_size,
                     business_domain, business_type, business_id, uploaded_by)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, bucket);
          statement.setString(2, objectKey);
          statement.setString(3, file.getOriginalFilename());
          statement.setString(4, file.getContentType());
          statement.setLong(5, file.getSize());
          statement.setString(6, businessDomain);
          statement.setString(7, businessType);
          statement.setString(8, businessId);
          statement.setObject(9, currentUser == null ? null : currentUser.userId());
          return statement;
        },
        keyHolder);
    return get(keyHolder.getKey().longValue());
  }

  @GetMapping
  List<FileDto> list(
      @RequestParam(value = "businessDomain", required = false) String businessDomain,
      @RequestParam(value = "businessId", required = false) String businessId) {
    if (businessDomain != null && businessId != null) {
      return jdbcTemplate.query(
          """
          select file_id, bucket_name, object_key, original_file_name, content_type, file_size,
                 business_domain, business_type, business_id, uploaded_by, uploaded_at
          from platform_files
          where business_domain = ? and business_id = ?
          order by file_id desc
          """,
          this::file,
          businessDomain,
          businessId);
    }
    return jdbcTemplate.query(
        """
        select file_id, bucket_name, object_key, original_file_name, content_type, file_size,
               business_domain, business_type, business_id, uploaded_by, uploaded_at
        from platform_files
        order by file_id desc
        """,
        this::file);
  }

  @GetMapping("/{fileId}")
  FileDto get(@PathVariable("fileId") long fileId) {
    return jdbcTemplate.queryForObject(
        """
        select file_id, bucket_name, object_key, original_file_name, content_type, file_size,
               business_domain, business_type, business_id, uploaded_by, uploaded_at
        from platform_files
        where file_id = ?
        """,
        this::file,
        fileId);
  }

  @GetMapping("/{fileId}/content")
  ResponseEntity<InputStreamResource> content(@PathVariable("fileId") long fileId) throws Exception {
    FileDto file = get(fileId);
    var stream =
        minioClient.getObject(
            GetObjectArgs.builder().bucket(file.bucketName()).object(file.objectKey()).build());
    return ResponseEntity.ok()
        .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + file.originalFileName() + "\"")
        .contentType(MediaType.parseMediaType(nullToDefault(file.contentType(), "application/octet-stream")))
        .body(new InputStreamResource(stream));
  }

  private void ensureBucket() throws Exception {
    boolean exists = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucket).build());
    if (!exists) {
      minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
    }
  }

  private FileDto file(ResultSet rs, int rowNum) throws SQLException {
    return new FileDto(
        rs.getLong("file_id"),
        rs.getString("bucket_name"),
        rs.getString("object_key"),
        rs.getString("original_file_name"),
        rs.getString("content_type"),
        rs.getLong("file_size"),
        rs.getString("business_domain"),
        rs.getString("business_type"),
        rs.getString("business_id"),
        rs.getObject("uploaded_by", Long.class),
        rs.getTimestamp("uploaded_at").toInstant().toString());
  }

  private static String nullToDefault(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }

  record FileDto(
      long fileId,
      String bucketName,
      String objectKey,
      String originalFileName,
      String contentType,
      long fileSize,
      String businessDomain,
      String businessType,
      String businessId,
      Long uploadedBy,
      String uploadedAt) {}
}
