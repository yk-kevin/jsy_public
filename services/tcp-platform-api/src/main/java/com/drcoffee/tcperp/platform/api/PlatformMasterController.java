package com.drcoffee.tcperp.platform.api;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/platform/v1/masters")
class PlatformMasterController {
  private final JdbcTemplate jdbcTemplate;

  PlatformMasterController(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @GetMapping("/customers")
  List<CustomerDto> customers() {
    return jdbcTemplate.query(
        """
        select customer_id, customer_no, customer_name, contact_name, email, phone, address,
               payment_terms, sales_owner, sales_customer_code, customer_short_name,
               delivery_destination_code, delivery_destination_short_name, payment_type,
               sales_person_code, status, remark
        from platform_customers
        order by customer_id desc
        """,
        this::customer);
  }

  @PostMapping("/customers")
  @ResponseStatus(HttpStatus.CREATED)
  CustomerDto createCustomer(@RequestBody CustomerInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_customers
                    (customer_no, customer_name, contact_name, email, phone, address,
                     payment_terms, sales_owner, sales_customer_code, customer_short_name,
                     delivery_destination_code, delivery_destination_short_name, payment_type,
                     sales_person_code, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.customerNo(), "C"));
          statement.setString(2, input.customerName());
          statement.setString(3, input.contactName());
          statement.setString(4, input.email());
          statement.setString(5, input.phone());
          statement.setString(6, input.address());
          statement.setString(7, input.paymentTerms());
          statement.setString(8, input.salesOwner());
          statement.setString(9, input.salesCustomerCode());
          statement.setString(10, input.customerShortName());
          statement.setString(11, input.deliveryDestinationCode());
          statement.setString(12, input.deliveryDestinationShortName());
          statement.setString(13, defaultValue(input.paymentType(), "掛け"));
          statement.setString(14, input.salesPersonCode());
          statement.setString(15, defaultValue(input.status(), "ACTIVE"));
          statement.setString(16, input.remark());
          return statement;
        },
        keyHolder);
    return getCustomer(keyHolder.getKey().longValue());
  }

  @GetMapping("/products")
  List<ProductDto> products() {
    return jdbcTemplate.query(
        """
        select product_id, product_code, product_category, product_name, size_text, material,
               print_method, process_method, default_production_route, item_name1, item_name2,
               default_packing_type, qty_per_case, status
        from platform_products
        order by product_id desc
        """,
        this::product);
  }

  @PostMapping("/products")
  @ResponseStatus(HttpStatus.CREATED)
  ProductDto createProduct(@RequestBody ProductInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_products
                    (product_code, product_category, product_name, size_text, material,
                     print_method, process_method, default_production_route, item_name1,
                     item_name2, default_packing_type, qty_per_case, status)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.productCode(), "P"));
          statement.setString(2, input.productCategory());
          statement.setString(3, input.productName());
          statement.setString(4, input.sizeText());
          statement.setString(5, input.material());
          statement.setString(6, input.printMethod());
          statement.setString(7, input.processMethod());
          statement.setString(8, input.defaultProductionRoute());
          statement.setString(9, defaultValue(input.itemName1(), input.productName()));
          statement.setString(10, input.itemName2());
          statement.setString(11, input.defaultPackingType());
          statement.setObject(12, input.qtyPerCase());
          statement.setString(13, defaultValue(input.status(), "ACTIVE"));
          return statement;
        },
        keyHolder);
    return getProduct(keyHolder.getKey().longValue());
  }

  @GetMapping("/factories")
  List<FactoryDto> factories() {
    return jdbcTemplate.query(
        """
        select factory_id, factory_code, factory_name, factory_type, contact_name, phone, email,
               address, notification_method, fax_required, system_notification_supported,
               overseas_import_cost_required, status
        from platform_factories
        order by factory_id desc
        """,
        this::factory);
  }

  @PostMapping("/factories")
  @ResponseStatus(HttpStatus.CREATED)
  FactoryDto createFactory(@RequestBody FactoryInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_factories
                    (factory_code, factory_name, factory_type, contact_name, phone, email,
                     address, notification_method, fax_required, system_notification_supported,
                     overseas_import_cost_required, status)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.factoryCode(), "F"));
          statement.setString(2, input.factoryName());
          statement.setString(3, input.factoryType());
          statement.setString(4, input.contactName());
          statement.setString(5, input.phone());
          statement.setString(6, input.email());
          statement.setString(7, input.address());
          statement.setString(8, input.notificationMethod());
          statement.setBoolean(9, Boolean.TRUE.equals(input.faxRequired()));
          statement.setBoolean(10, !Boolean.FALSE.equals(input.systemNotificationSupported()));
          statement.setBoolean(11, Boolean.TRUE.equals(input.overseasImportCostRequired()));
          statement.setString(12, defaultValue(input.status(), "ACTIVE"));
          return statement;
        },
        keyHolder);
    return getFactory(keyHolder.getKey().longValue());
  }

  private CustomerDto getCustomer(long id) {
    return jdbcTemplate.queryForObject(
        """
        select customer_id, customer_no, customer_name, contact_name, email, phone, address,
               payment_terms, sales_owner, sales_customer_code, customer_short_name,
               delivery_destination_code, delivery_destination_short_name, payment_type,
               sales_person_code, status, remark
        from platform_customers where customer_id = ?
        """,
        this::customer,
        id);
  }

  private ProductDto getProduct(long id) {
    return jdbcTemplate.queryForObject(
        """
        select product_id, product_code, product_category, product_name, size_text, material,
               print_method, process_method, default_production_route, item_name1, item_name2,
               default_packing_type, qty_per_case, status
        from platform_products where product_id = ?
        """,
        this::product,
        id);
  }

  private FactoryDto getFactory(long id) {
    return jdbcTemplate.queryForObject(
        """
        select factory_id, factory_code, factory_name, factory_type, contact_name, phone, email,
               address, notification_method, fax_required, system_notification_supported,
               overseas_import_cost_required, status
        from platform_factories where factory_id = ?
        """,
        this::factory,
        id);
  }

  private CustomerDto customer(ResultSet rs, int rowNum) throws SQLException {
    return new CustomerDto(
        rs.getLong("customer_id"),
        rs.getString("customer_no"),
        rs.getString("customer_name"),
        rs.getString("contact_name"),
        rs.getString("email"),
        rs.getString("phone"),
        rs.getString("address"),
        rs.getString("payment_terms"),
        rs.getString("sales_owner"),
        rs.getString("sales_customer_code"),
        rs.getString("customer_short_name"),
        rs.getString("delivery_destination_code"),
        rs.getString("delivery_destination_short_name"),
        rs.getString("payment_type"),
        rs.getString("sales_person_code"),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private ProductDto product(ResultSet rs, int rowNum) throws SQLException {
    return new ProductDto(
        rs.getLong("product_id"),
        rs.getString("product_code"),
        rs.getString("product_category"),
        rs.getString("product_name"),
        rs.getString("size_text"),
        rs.getString("material"),
        rs.getString("print_method"),
        rs.getString("process_method"),
        rs.getString("default_production_route"),
        rs.getString("item_name1"),
        rs.getString("item_name2"),
        rs.getString("default_packing_type"),
        rs.getObject("qty_per_case", Integer.class),
        rs.getString("status"));
  }

  private FactoryDto factory(ResultSet rs, int rowNum) throws SQLException {
    return new FactoryDto(
        rs.getLong("factory_id"),
        rs.getString("factory_code"),
        rs.getString("factory_name"),
        rs.getString("factory_type"),
        rs.getString("contact_name"),
        rs.getString("phone"),
        rs.getString("email"),
        rs.getString("address"),
        rs.getString("notification_method"),
        rs.getBoolean("fax_required"),
        rs.getBoolean("system_notification_supported"),
        rs.getBoolean("overseas_import_cost_required"),
        rs.getString("status"));
  }

  private String defaultNo(String value, String prefix) {
    if (value != null && !value.isBlank()) {
      return value.trim();
    }
    Long next =
        jdbcTemplate.queryForObject(
            "select coalesce(max(customer_id), 0) + coalesce(max(product_id), 0) + coalesce(max(factory_id), 0) + 1 from platform_customers, platform_products, platform_factories",
            Long.class);
    return "%s%04d".formatted(prefix, next == null ? 1 : next);
  }

  private static String defaultValue(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value.trim();
  }

  record CustomerInput(
      String customerNo,
      String customerName,
      String contactName,
      String email,
      String phone,
      String address,
      String paymentTerms,
      String salesOwner,
      String salesCustomerCode,
      String customerShortName,
      String deliveryDestinationCode,
      String deliveryDestinationShortName,
      String paymentType,
      String salesPersonCode,
      String status,
      String remark) {}

  record ProductInput(
      String productCode,
      String productCategory,
      String productName,
      String sizeText,
      String material,
      String printMethod,
      String processMethod,
      String defaultProductionRoute,
      String itemName1,
      String itemName2,
      String defaultPackingType,
      Integer qtyPerCase,
      String status) {}

  record FactoryInput(
      String factoryCode,
      String factoryName,
      String factoryType,
      String contactName,
      String phone,
      String email,
      String address,
      String notificationMethod,
      Boolean faxRequired,
      Boolean systemNotificationSupported,
      Boolean overseasImportCostRequired,
      String status) {}

  record CustomerDto(
      long customerId,
      String customerNo,
      String customerName,
      String contactName,
      String email,
      String phone,
      String address,
      String paymentTerms,
      String salesOwner,
      String salesCustomerCode,
      String customerShortName,
      String deliveryDestinationCode,
      String deliveryDestinationShortName,
      String paymentType,
      String salesPersonCode,
      String status,
      String remark) {}

  record ProductDto(
      long productId,
      String productCode,
      String productCategory,
      String productName,
      String sizeText,
      String material,
      String printMethod,
      String processMethod,
      String defaultProductionRoute,
      String itemName1,
      String itemName2,
      String defaultPackingType,
      Integer qtyPerCase,
      String status) {}

  record FactoryDto(
      long factoryId,
      String factoryCode,
      String factoryName,
      String factoryType,
      String contactName,
      String phone,
      String email,
      String address,
      String notificationMethod,
      boolean faxRequired,
      boolean systemNotificationSupported,
      boolean overseasImportCostRequired,
      String status) {}
}
