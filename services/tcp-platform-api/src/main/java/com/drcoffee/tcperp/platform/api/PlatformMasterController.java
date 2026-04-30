package com.drcoffee.tcperp.platform.api;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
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
        select customer_id, customer_no, customer_name, contact_name, contact_department,
               postal_code, email, phone, address, payment_terms, sales_owner,
               sales_customer_code, customer_short_name,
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
                    (customer_no, customer_name, contact_name, contact_department, postal_code, email, phone, address,
                     payment_terms, sales_owner, sales_customer_code, customer_short_name,
                     delivery_destination_code, delivery_destination_short_name, payment_type,
                     sales_person_code, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.customerNo(), "C"));
          statement.setString(2, input.customerName());
          statement.setString(3, input.contactName());
          statement.setString(4, input.contactDepartment());
          statement.setString(5, input.postalCode());
          statement.setString(6, input.email());
          statement.setString(7, input.phone());
          statement.setString(8, input.address());
          statement.setString(9, input.paymentTerms());
          statement.setString(10, input.salesOwner());
          statement.setString(11, input.salesCustomerCode());
          statement.setString(12, input.customerShortName());
          statement.setString(13, input.deliveryDestinationCode());
          statement.setString(14, input.deliveryDestinationShortName());
          statement.setString(15, defaultValue(input.paymentType(), "掛け"));
          statement.setString(16, input.salesPersonCode());
          statement.setString(17, defaultValue(input.status(), "ACTIVE"));
          statement.setString(18, input.remark());
          return statement;
        },
        keyHolder);
    return getCustomer(keyHolder.getKey().longValue());
  }

  @GetMapping("/customer-contacts")
  List<CustomerContactDto> customerContacts() {
    return jdbcTemplate.query(
        """
        select c.contact_id, c.customer_id, p.customer_name, c.contact_name, c.department,
               c.position_name, c.email, c.phone, c.remark, c.status
        from platform_customer_contacts c
        join platform_customers p on p.customer_id = c.customer_id
        order by c.contact_id desc
        """,
        this::customerContact);
  }

  @GetMapping("/customers/{customerId}/contacts")
  List<CustomerContactDto> customerContactsByCustomer(@org.springframework.web.bind.annotation.PathVariable("customerId") long customerId) {
    return jdbcTemplate.query(
        """
        select c.contact_id, c.customer_id, p.customer_name, c.contact_name, c.department,
               c.position_name, c.email, c.phone, c.remark, c.status
        from platform_customer_contacts c
        join platform_customers p on p.customer_id = c.customer_id
        where c.customer_id = ?
        order by c.contact_id desc
        """,
        this::customerContact,
        customerId);
  }

  @PostMapping("/customer-contacts")
  @ResponseStatus(HttpStatus.CREATED)
  CustomerContactDto createCustomerContact(@RequestBody CustomerContactInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_customer_contacts
                    (customer_id, contact_name, department, position_name, email, phone, remark, status)
                  values (?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, input.customerId());
          statement.setString(2, input.contactName());
          statement.setString(3, input.department());
          statement.setString(4, input.positionName());
          statement.setString(5, input.email());
          statement.setString(6, input.phone());
          statement.setString(7, input.remark());
          statement.setString(8, defaultValue(input.status(), "ACTIVE"));
          return statement;
        },
        keyHolder);
    return getCustomerContact(keyHolder.getKey().longValue());
  }

  @GetMapping("/product-types")
  List<ProductTypeDto> productTypes() {
    return jdbcTemplate.query(
        """
        select product_type_id, product_type_name, status
        from platform_product_types
        order by product_type_id desc
        """,
        (rs, rowNum) -> new ProductTypeDto(
            rs.getLong("product_type_id"),
            rs.getString("product_type_name"),
            rs.getString("status")));
  }

  @PostMapping("/product-types")
  @ResponseStatus(HttpStatus.CREATED)
  ProductTypeDto createProductType(@RequestBody ProductTypeInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_product_types (product_type_name, status)
                  values (?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, input.productTypeName());
          statement.setString(2, defaultValue(input.status(), "ACTIVE"));
          return statement;
        },
        keyHolder);
    long id = keyHolder.getKey().longValue();
    return jdbcTemplate.queryForObject(
        "select product_type_id, product_type_name, status from platform_product_types where product_type_id = ?",
        (rs, rowNum) -> new ProductTypeDto(rs.getLong("product_type_id"), rs.getString("product_type_name"), rs.getString("status")),
        id);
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
        select factory_id, factory_code, factory_name, factory_type, contact_name, postal_code, phone, email,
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
                    (factory_code, factory_name, factory_type, contact_name, postal_code, phone, email,
                     address, notification_method, fax_required, system_notification_supported,
                     overseas_import_cost_required, status)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.factoryCode(), "F"));
          statement.setString(2, input.factoryName());
          statement.setString(3, input.factoryType());
          statement.setString(4, input.contactName());
          statement.setString(5, input.postalCode());
          statement.setString(6, input.phone());
          statement.setString(7, input.email());
          statement.setString(8, input.address());
          statement.setString(9, input.notificationMethod());
          statement.setBoolean(10, Boolean.TRUE.equals(input.faxRequired()));
          statement.setBoolean(11, !Boolean.FALSE.equals(input.systemNotificationSupported()));
          statement.setBoolean(12, Boolean.TRUE.equals(input.overseasImportCostRequired()));
          statement.setString(13, defaultValue(input.status(), "ACTIVE"));
          return statement;
        },
        keyHolder);
    return getFactory(keyHolder.getKey().longValue());
  }

  @GetMapping("/parts")
  List<PartDto> parts() {
    return jdbcTemplate.query(
        """
        select part_id, part_code, part_name, parent_part_id, sort_order, status, remark
        from platform_parts
        order by coalesce(parent_part_id, 0), sort_order, part_id
        """,
        this::part);
  }

  @PostMapping("/parts")
  @ResponseStatus(HttpStatus.CREATED)
  PartDto createPart(@RequestBody PartInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    int sortOrder = input.sortOrder() == null ? nextPartSort(input.parentPartId()) : input.sortOrder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_parts
                    (part_code, part_name, parent_part_id, sort_order, status, remark)
                  values (?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.partCode(), "PART"));
          statement.setString(2, input.partName());
          statement.setObject(3, input.parentPartId());
          statement.setInt(4, sortOrder);
          statement.setString(5, defaultValue(input.status(), "ACTIVE"));
          statement.setString(6, input.remark());
          return statement;
        },
        keyHolder);
    return getPart(keyHolder.getKey().longValue());
  }

  @GetMapping("/materials")
  List<MaterialDto> materials() {
    return jdbcTemplate.query(
        """
        select material_id, material_code, material_name, material_category, parent_material_id,
               default_unit, sort_order, status, remark
        from platform_materials
        order by coalesce(parent_material_id, 0), sort_order, material_id
        """,
        this::material);
  }

  @PostMapping("/materials")
  @ResponseStatus(HttpStatus.CREATED)
  MaterialDto createMaterial(@RequestBody MaterialInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    int sortOrder = input.sortOrder() == null ? nextMaterialSort(input.parentMaterialId()) : input.sortOrder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_materials
                    (material_code, material_name, material_category, parent_material_id,
                     default_unit, sort_order, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.materialCode(), "MAT"));
          statement.setString(2, input.materialName());
          statement.setString(3, input.materialCategory());
          statement.setObject(4, input.parentMaterialId());
          statement.setString(5, defaultValue(input.defaultUnit(), "pcs"));
          statement.setInt(6, sortOrder);
          statement.setString(7, defaultValue(input.status(), "ACTIVE"));
          statement.setString(8, input.remark());
          return statement;
        },
        keyHolder);
    return getMaterial(keyHolder.getKey().longValue());
  }

  @GetMapping("/processes")
  List<ProcessDto> processes() {
    return jdbcTemplate.query(
        """
        select process_id, process_code, process_name, process_category, default_unit, status, remark
        from platform_processes
        order by process_category, process_id
        """,
        this::process);
  }

  @PostMapping("/processes")
  @ResponseStatus(HttpStatus.CREATED)
  ProcessDto createProcess(@RequestBody ProcessInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_processes
                    (process_code, process_name, process_category, default_unit, status, remark)
                  values (?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.processCode(), "PROC"));
          statement.setString(2, input.processName());
          statement.setString(3, input.processCategory());
          statement.setString(4, defaultValue(input.defaultUnit(), "pcs"));
          statement.setString(5, defaultValue(input.status(), "ACTIVE"));
          statement.setString(6, input.remark());
          return statement;
        },
        keyHolder);
    return getProcess(keyHolder.getKey().longValue());
  }

  @GetMapping("/size-options")
  List<SizeOptionDto> sizeOptions() {
    return jdbcTemplate.query(
        """
        select size_option_id, size_code, size_text, vertical_mm, horizontal_mm, height_mm,
               status, remark
        from platform_size_options
        order by status, size_text, size_option_id
        """,
        this::sizeOption);
  }

  @PostMapping("/size-options")
  @ResponseStatus(HttpStatus.CREATED)
  SizeOptionDto createSizeOption(@RequestBody SizeOptionInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_size_options
                    (size_code, size_text, vertical_mm, horizontal_mm, height_mm, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.sizeCode(), "SIZE"));
          statement.setString(2, input.sizeText());
          statement.setBigDecimal(3, input.verticalMm());
          statement.setBigDecimal(4, input.horizontalMm());
          statement.setBigDecimal(5, input.heightMm());
          statement.setString(6, defaultValue(input.status(), "ACTIVE"));
          statement.setString(7, input.remark());
          return statement;
        },
        keyHolder);
    return getSizeOption(keyHolder.getKey().longValue());
  }

  @GetMapping("/print-specs")
  List<PrintSpecDto> printSpecs() {
    return jdbcTemplate.query(
        """
        select print_spec_id, print_spec_code, print_spec_text, front_color, back_color,
               status, remark
        from platform_print_specs
        order by status, print_spec_text, print_spec_id
        """,
        this::printSpec);
  }

  @PostMapping("/print-specs")
  @ResponseStatus(HttpStatus.CREATED)
  PrintSpecDto createPrintSpec(@RequestBody PrintSpecInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_print_specs
                    (print_spec_code, print_spec_text, front_color, back_color, status, remark)
                  values (?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.printSpecCode(), "PRINT"));
          statement.setString(2, input.printSpecText());
          statement.setString(3, input.frontColor());
          statement.setString(4, input.backColor());
          statement.setString(5, defaultValue(input.status(), "ACTIVE"));
          statement.setString(6, input.remark());
          return statement;
        },
        keyHolder);
    return getPrintSpec(keyHolder.getKey().longValue());
  }

  @GetMapping("/part-material-options")
  List<PartMaterialOptionDto> partMaterialOptions() {
    return jdbcTemplate.query(
        """
        select o.option_id, o.option_code, o.part_id, p.part_name,
               o.material_id, m.material_name, m.material_category,
               o.default_size_option_id, ds.size_text as default_size_text,
               o.default_print_spec_id, dps.print_spec_text as default_print_spec_text,
               o.default_processor_name, o.default_unit,
               o.requires_size, o.requires_print, o.requires_process,
               o.default_order_qty_formula, o.default_unit_price, o.status, o.remark
        from platform_part_material_options o
        join platform_parts p on p.part_id = o.part_id
        join platform_materials m on m.material_id = o.material_id
        left join platform_size_options ds on ds.size_option_id = o.default_size_option_id
        left join platform_print_specs dps on dps.print_spec_id = o.default_print_spec_id
        order by p.sort_order, p.part_id, m.sort_order, m.material_id
        """,
        this::partMaterialOption);
  }

  @PostMapping("/part-material-options")
  @ResponseStatus(HttpStatus.CREATED)
  PartMaterialOptionDto createPartMaterialOption(@RequestBody PartMaterialOptionInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_part_material_options
                    (option_code, part_id, material_id, default_size_option_id, default_print_spec_id,
                     default_processor_name, default_unit, requires_size, requires_print, requires_process,
                     default_order_qty_formula, default_unit_price, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.optionCode(), "PMO"));
          statement.setLong(2, input.partId());
          statement.setLong(3, input.materialId());
          statement.setObject(4, input.defaultSizeOptionId());
          statement.setObject(5, input.defaultPrintSpecId());
          statement.setString(6, input.defaultProcessorName());
          statement.setString(7, input.defaultUnit());
          statement.setBoolean(8, !Boolean.FALSE.equals(input.requiresSize()));
          statement.setBoolean(9, Boolean.TRUE.equals(input.requiresPrint()));
          statement.setBoolean(10, Boolean.TRUE.equals(input.requiresProcess()));
          statement.setString(11, input.defaultOrderQtyFormula());
          statement.setBigDecimal(12, input.defaultUnitPrice());
          statement.setString(13, defaultValue(input.status(), "ACTIVE"));
          statement.setString(14, input.remark());
          return statement;
        },
        keyHolder);
    long optionId = keyHolder.getKey().longValue();
    insertOptionLinks(
        optionId,
        input.sizeOptionIds(),
        input.defaultSizeOptionId(),
        "platform_part_material_size_options",
        "size_option_id");
    insertOptionLinks(
        optionId,
        input.printSpecIds(),
        input.defaultPrintSpecId(),
        "platform_part_material_print_options",
        "print_spec_id");
    insertOptionLinks(
        optionId,
        input.processIds(),
        null,
        "platform_part_material_process_options",
        "process_id");
    insertOptionLinks(
        optionId,
        input.processorIds(),
        null,
        "platform_part_material_processors",
        "processor_id");
    return getPartMaterialOption(optionId);
  }

  @GetMapping("/supplier-prices")
  List<SupplierPriceDto> supplierPrices() {
    return jdbcTemplate.query(
        """
        select p.supplier_price_id, p.supplier_id, f.factory_name as supplier_name,
               p.part_material_option_id, o.option_code,
               p.part_id, part.part_name, p.material_id, m.material_name,
               p.size_option_id, size.size_text, p.print_spec_id, print.print_spec_text,
               p.process_id, proc.process_name, p.unit, p.currency, p.unit_price,
               p.valid_from, p.valid_to, p.status, p.remark
        from platform_supplier_prices p
        join platform_factories f on f.factory_id = p.supplier_id
        left join platform_part_material_options o on o.option_id = p.part_material_option_id
        left join platform_parts part on part.part_id = p.part_id
        left join platform_materials m on m.material_id = p.material_id
        left join platform_size_options size on size.size_option_id = p.size_option_id
        left join platform_print_specs print on print.print_spec_id = p.print_spec_id
        left join platform_processes proc on proc.process_id = p.process_id
        order by p.supplier_price_id desc
        """,
        this::supplierPrice);
  }

  @PostMapping("/supplier-prices")
  @ResponseStatus(HttpStatus.CREATED)
  SupplierPriceDto createSupplierPrice(@RequestBody SupplierPriceInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_supplier_prices
                    (supplier_id, part_material_option_id, part_id, material_id, size_option_id, print_spec_id, process_id, unit, currency, unit_price,
                     valid_from, valid_to, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, input.supplierId());
          statement.setObject(2, input.partMaterialOptionId());
          statement.setObject(3, input.partId());
          statement.setObject(4, input.materialId());
          statement.setObject(5, input.sizeOptionId());
          statement.setObject(6, input.printSpecId());
          statement.setObject(7, input.processId());
          statement.setString(8, defaultValue(input.unit(), "pcs"));
          statement.setString(9, defaultValue(input.currency(), "JPY"));
          statement.setBigDecimal(10, input.unitPrice() == null ? BigDecimal.ZERO : input.unitPrice());
          statement.setDate(11, input.validFrom() == null ? null : Date.valueOf(input.validFrom()));
          statement.setDate(12, input.validTo() == null ? null : Date.valueOf(input.validTo()));
          statement.setString(13, defaultValue(input.status(), "ACTIVE"));
          statement.setString(14, input.remark());
          return statement;
        },
        keyHolder);
    return getSupplierPrice(keyHolder.getKey().longValue());
  }

  private CustomerDto getCustomer(long id) {
    return jdbcTemplate.queryForObject(
        """
        select customer_id, customer_no, customer_name, contact_name, contact_department,
               postal_code, email, phone, address, payment_terms, sales_owner, sales_customer_code, customer_short_name,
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
        select factory_id, factory_code, factory_name, factory_type, contact_name, postal_code, phone, email,
               address, notification_method, fax_required, system_notification_supported,
               overseas_import_cost_required, status
        from platform_factories where factory_id = ?
        """,
        this::factory,
        id);
  }

  private PartDto getPart(long id) {
    return jdbcTemplate.queryForObject(
        """
        select part_id, part_code, part_name, parent_part_id, sort_order, status, remark
        from platform_parts where part_id = ?
        """,
        this::part,
        id);
  }

  private MaterialDto getMaterial(long id) {
    return jdbcTemplate.queryForObject(
        """
        select material_id, material_code, material_name, material_category, parent_material_id,
               default_unit, sort_order, status, remark
        from platform_materials where material_id = ?
        """,
        this::material,
        id);
  }

  private ProcessDto getProcess(long id) {
    return jdbcTemplate.queryForObject(
        """
        select process_id, process_code, process_name, process_category, default_unit, status, remark
        from platform_processes where process_id = ?
        """,
        this::process,
        id);
  }

  private SizeOptionDto getSizeOption(long id) {
    return jdbcTemplate.queryForObject(
        """
        select size_option_id, size_code, size_text, vertical_mm, horizontal_mm, height_mm,
               status, remark
        from platform_size_options where size_option_id = ?
        """,
        this::sizeOption,
        id);
  }

  private PrintSpecDto getPrintSpec(long id) {
    return jdbcTemplate.queryForObject(
        """
        select print_spec_id, print_spec_code, print_spec_text, front_color, back_color,
               status, remark
        from platform_print_specs where print_spec_id = ?
        """,
        this::printSpec,
        id);
  }

  private PartMaterialOptionDto getPartMaterialOption(long id) {
    return jdbcTemplate.queryForObject(
        """
        select o.option_id, o.option_code, o.part_id, p.part_name,
               o.material_id, m.material_name, m.material_category,
               o.default_size_option_id, ds.size_text as default_size_text,
               o.default_print_spec_id, dps.print_spec_text as default_print_spec_text,
               o.default_processor_name, o.default_unit,
               o.requires_size, o.requires_print, o.requires_process,
               o.default_order_qty_formula, o.default_unit_price, o.status, o.remark
        from platform_part_material_options o
        join platform_parts p on p.part_id = o.part_id
        join platform_materials m on m.material_id = o.material_id
        left join platform_size_options ds on ds.size_option_id = o.default_size_option_id
        left join platform_print_specs dps on dps.print_spec_id = o.default_print_spec_id
        where o.option_id = ?
        """,
        this::partMaterialOption,
        id);
  }

  private SupplierPriceDto getSupplierPrice(long id) {
    return jdbcTemplate.queryForObject(
        """
        select p.supplier_price_id, p.supplier_id, f.factory_name as supplier_name,
               p.part_material_option_id, o.option_code,
               p.part_id, part.part_name, p.material_id, m.material_name,
               p.size_option_id, size.size_text, p.print_spec_id, print.print_spec_text,
               p.process_id, proc.process_name, p.unit, p.currency, p.unit_price,
               p.valid_from, p.valid_to, p.status, p.remark
        from platform_supplier_prices p
        join platform_factories f on f.factory_id = p.supplier_id
        left join platform_part_material_options o on o.option_id = p.part_material_option_id
        left join platform_parts part on part.part_id = p.part_id
        left join platform_materials m on m.material_id = p.material_id
        left join platform_size_options size on size.size_option_id = p.size_option_id
        left join platform_print_specs print on print.print_spec_id = p.print_spec_id
        left join platform_processes proc on proc.process_id = p.process_id
        where p.supplier_price_id = ?
        """,
        this::supplierPrice,
        id);
  }

  private CustomerDto customer(ResultSet rs, int rowNum) throws SQLException {
    return new CustomerDto(
        rs.getLong("customer_id"),
        rs.getString("customer_no"),
        rs.getString("customer_name"),
        rs.getString("contact_name"),
        rs.getString("contact_department"),
        rs.getString("postal_code"),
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
        rs.getString("postal_code"),
        rs.getString("phone"),
        rs.getString("email"),
        rs.getString("address"),
        rs.getString("notification_method"),
        rs.getBoolean("fax_required"),
        rs.getBoolean("system_notification_supported"),
        rs.getBoolean("overseas_import_cost_required"),
        rs.getString("status"));
  }

  private PartDto part(ResultSet rs, int rowNum) throws SQLException {
    return new PartDto(
        rs.getLong("part_id"),
        rs.getString("part_code"),
        rs.getString("part_name"),
        rs.getObject("parent_part_id", Long.class),
        rs.getInt("sort_order"),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private MaterialDto material(ResultSet rs, int rowNum) throws SQLException {
    return new MaterialDto(
        rs.getLong("material_id"),
        rs.getString("material_code"),
        rs.getString("material_name"),
        rs.getString("material_category"),
        rs.getObject("parent_material_id", Long.class),
        rs.getString("default_unit"),
        rs.getInt("sort_order"),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private ProcessDto process(ResultSet rs, int rowNum) throws SQLException {
    return new ProcessDto(
        rs.getLong("process_id"),
        rs.getString("process_code"),
        rs.getString("process_name"),
        rs.getString("process_category"),
        rs.getString("default_unit"),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private SizeOptionDto sizeOption(ResultSet rs, int rowNum) throws SQLException {
    return new SizeOptionDto(
        rs.getLong("size_option_id"),
        rs.getString("size_code"),
        rs.getString("size_text"),
        rs.getBigDecimal("vertical_mm"),
        rs.getBigDecimal("horizontal_mm"),
        rs.getBigDecimal("height_mm"),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private PrintSpecDto printSpec(ResultSet rs, int rowNum) throws SQLException {
    return new PrintSpecDto(
        rs.getLong("print_spec_id"),
        rs.getString("print_spec_code"),
        rs.getString("print_spec_text"),
        rs.getString("front_color"),
        rs.getString("back_color"),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private PartMaterialOptionDto partMaterialOption(ResultSet rs, int rowNum) throws SQLException {
    long optionId = rs.getLong("option_id");
    return new PartMaterialOptionDto(
        optionId,
        rs.getString("option_code"),
        rs.getLong("part_id"),
        rs.getString("part_name"),
        rs.getLong("material_id"),
        rs.getString("material_name"),
        rs.getString("material_category"),
        rs.getObject("default_size_option_id", Long.class),
        rs.getString("default_size_text"),
        rs.getObject("default_print_spec_id", Long.class),
        rs.getString("default_print_spec_text"),
        rs.getString("default_processor_name"),
        rs.getString("default_unit"),
        rs.getBoolean("requires_size"),
        rs.getBoolean("requires_print"),
        rs.getBoolean("requires_process"),
        rs.getString("default_order_qty_formula"),
        rs.getBigDecimal("default_unit_price"),
        rs.getString("status"),
        rs.getString("remark"),
        sizeOptionsFor(optionId),
        printSpecsFor(optionId),
        processesForOption(optionId),
        processorsForOption(optionId));
  }

  private SupplierPriceDto supplierPrice(ResultSet rs, int rowNum) throws SQLException {
    Date validFrom = rs.getDate("valid_from");
    Date validTo = rs.getDate("valid_to");
    return new SupplierPriceDto(
        rs.getLong("supplier_price_id"),
        rs.getLong("supplier_id"),
        rs.getString("supplier_name"),
        rs.getObject("part_material_option_id", Long.class),
        rs.getString("option_code"),
        rs.getObject("part_id", Long.class),
        rs.getString("part_name"),
        rs.getObject("material_id", Long.class),
        rs.getString("material_name"),
        rs.getObject("size_option_id", Long.class),
        rs.getString("size_text"),
        rs.getObject("print_spec_id", Long.class),
        rs.getString("print_spec_text"),
        rs.getObject("process_id", Long.class),
        rs.getString("process_name"),
        rs.getString("unit"),
        rs.getString("currency"),
        rs.getBigDecimal("unit_price"),
        validFrom == null ? null : validFrom.toLocalDate(),
        validTo == null ? null : validTo.toLocalDate(),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private CustomerContactDto getCustomerContact(long id) {
    return jdbcTemplate.queryForObject(
        """
        select c.contact_id, c.customer_id, p.customer_name, c.contact_name, c.department,
               c.position_name, c.email, c.phone, c.remark, c.status
        from platform_customer_contacts c
        join platform_customers p on p.customer_id = c.customer_id
        where c.contact_id = ?
        """,
        this::customerContact,
        id);
  }

  private CustomerContactDto customerContact(ResultSet rs, int rowNum) throws SQLException {
    return new CustomerContactDto(
        rs.getLong("contact_id"),
        rs.getLong("customer_id"),
        rs.getString("customer_name"),
        rs.getString("contact_name"),
        rs.getString("department"),
        rs.getString("position_name"),
        rs.getString("email"),
        rs.getString("phone"),
        rs.getString("remark"),
        rs.getString("status"));
  }

  private List<SizeOptionDto> sizeOptionsFor(long optionId) {
    return jdbcTemplate.query(
        """
        select s.size_option_id, s.size_code, s.size_text, s.vertical_mm, s.horizontal_mm, s.height_mm,
               s.status, s.remark
        from platform_part_material_size_options x
        join platform_size_options s on s.size_option_id = x.size_option_id
        where x.option_id = ?
        order by x.is_default desc, x.sort_order, s.size_text
        """,
        this::sizeOption,
        optionId);
  }

  private List<PrintSpecDto> printSpecsFor(long optionId) {
    return jdbcTemplate.query(
        """
        select p.print_spec_id, p.print_spec_code, p.print_spec_text, p.front_color, p.back_color,
               p.status, p.remark
        from platform_part_material_print_options x
        join platform_print_specs p on p.print_spec_id = x.print_spec_id
        where x.option_id = ?
        order by x.is_default desc, x.sort_order, p.print_spec_text
        """,
        this::printSpec,
        optionId);
  }

  private List<ProcessDto> processesForOption(long optionId) {
    return jdbcTemplate.query(
        """
        select p.process_id, p.process_code, p.process_name, p.process_category, p.default_unit,
               p.status, p.remark
        from platform_part_material_process_options x
        join platform_processes p on p.process_id = x.process_id
        where x.option_id = ?
        order by x.is_default desc, x.sort_order, p.process_name
        """,
        this::process,
        optionId);
  }

  private List<PartMaterialProcessorOptionDto> processorsForOption(long optionId) {
    return jdbcTemplate.query(
        """
        select x.option_processor_id, x.processor_id, f.factory_name as processor_name,
               p.supplier_price_id, p.unit, p.currency, p.unit_price,
               x.is_default, x.status, x.remark
        from platform_part_material_processors x
        join platform_factories f on f.factory_id = x.processor_id
        left join platform_supplier_prices p
          on p.part_material_option_id = x.option_id
         and p.supplier_id = x.processor_id
         and p.status = 'ACTIVE'
         and (p.valid_from is null or p.valid_from <= CURRENT_DATE)
         and (p.valid_to is null or p.valid_to >= CURRENT_DATE)
         and p.supplier_price_id = (
           select p2.supplier_price_id
           from platform_supplier_prices p2
           where p2.part_material_option_id = x.option_id
             and p2.supplier_id = x.processor_id
             and p2.status = 'ACTIVE'
             and (p2.valid_from is null or p2.valid_from <= CURRENT_DATE)
             and (p2.valid_to is null or p2.valid_to >= CURRENT_DATE)
           order by p2.valid_from desc, p2.supplier_price_id desc
           limit 1
         )
        where x.option_id = ?
        order by x.is_default desc, x.sort_order, f.factory_name
        """,
        (rs, rowNum) ->
            new PartMaterialProcessorOptionDto(
                rs.getLong("option_processor_id"),
                rs.getLong("processor_id"),
                rs.getString("processor_name"),
                rs.getObject("supplier_price_id", Long.class),
                rs.getString("unit"),
                rs.getString("currency"),
                rs.getBigDecimal("unit_price"),
                rs.getBoolean("is_default"),
                rs.getString("status"),
                rs.getString("remark"),
                priceOptionsForProcessor(optionId, rs.getLong("processor_id"))),
        optionId);
  }

  private List<PartMaterialPriceOptionDto> priceOptionsForProcessor(long optionId, long processorId) {
    return jdbcTemplate.query(
        """
        select p.supplier_price_id, p.size_option_id, size.size_text, p.print_spec_id, print.print_spec_text,
               p.process_id, proc.process_name, p.unit, p.currency, p.unit_price, p.valid_from, p.valid_to
        from platform_supplier_prices p
        left join platform_size_options size on size.size_option_id = p.size_option_id
        left join platform_print_specs print on print.print_spec_id = p.print_spec_id
        left join platform_processes proc on proc.process_id = p.process_id
        where p.part_material_option_id = ?
          and p.supplier_id = ?
          and p.status = 'ACTIVE'
          and (p.valid_from is null or p.valid_from <= CURRENT_DATE)
          and (p.valid_to is null or p.valid_to >= CURRENT_DATE)
        order by p.size_option_id is null, size.size_text, p.print_spec_id is null, print.print_spec_text,
                 p.process_id is null, proc.process_name, p.valid_from desc, p.supplier_price_id desc
        """,
        (rs, rowNum) -> {
          Date validFrom = rs.getDate("valid_from");
          Date validTo = rs.getDate("valid_to");
          return new PartMaterialPriceOptionDto(
              rs.getLong("supplier_price_id"),
              rs.getObject("size_option_id", Long.class),
              rs.getString("size_text"),
              rs.getObject("print_spec_id", Long.class),
              rs.getString("print_spec_text"),
              rs.getObject("process_id", Long.class),
              rs.getString("process_name"),
              rs.getString("unit"),
              rs.getString("currency"),
              rs.getBigDecimal("unit_price"),
              validFrom == null ? null : validFrom.toLocalDate(),
              validTo == null ? null : validTo.toLocalDate());
        },
        optionId,
        processorId);
  }

  private void insertOptionLinks(
      long optionId, List<Long> ids, Long defaultId, String tableName, String columnName) {
    if ((ids == null || ids.isEmpty()) && defaultId == null) {
      return;
    }
    if (ids != null) {
      int sort = 10;
      for (Long id : ids) {
        insertOptionLink(optionId, id, defaultId != null && defaultId.equals(id), sort, tableName, columnName);
        sort += 10;
      }
    }
    if (defaultId != null && (ids == null || !ids.contains(defaultId))) {
      insertOptionLink(optionId, defaultId, true, 0, tableName, columnName);
    }
  }

  private void insertOptionLink(
      long optionId, Long id, boolean isDefault, int sortOrder, String tableName, String columnName) {
    if (id == null) {
      return;
    }
    jdbcTemplate.update(
        "insert into "
            + tableName
            + " (option_id, "
            + columnName
            + ", is_default, sort_order) values (?, ?, ?, ?)",
        optionId,
        id,
        isDefault,
        sortOrder);
  }

  private String defaultNo(String value, String prefix) {
    if (value != null && !value.isBlank()) {
      return value.trim();
    }
    if ("PART".equals(prefix)) {
      return "%s%04d".formatted(prefix, nextId("platform_parts", "part_id"));
    }
    if ("MAT".equals(prefix)) {
      return "%s%04d".formatted(prefix, nextId("platform_materials", "material_id"));
    }
    if ("PROC".equals(prefix)) {
      return "%s%04d".formatted(prefix, nextId("platform_processes", "process_id"));
    }
    if ("SIZE".equals(prefix)) {
      return "%s%04d".formatted(prefix, nextId("platform_size_options", "size_option_id"));
    }
    if ("PRINT".equals(prefix)) {
      return "%s%04d".formatted(prefix, nextId("platform_print_specs", "print_spec_id"));
    }
    if ("PMO".equals(prefix)) {
      return "%s%04d".formatted(prefix, nextId("platform_part_material_options", "option_id"));
    }
    Long next =
        jdbcTemplate.queryForObject(
            "select coalesce(max(customer_id), 0) + coalesce(max(product_id), 0) + coalesce(max(factory_id), 0) + 1 from platform_customers, platform_products, platform_factories",
            Long.class);
    return "%s%04d".formatted(prefix, next == null ? 1 : next);
  }

  private long nextId(String tableName, String idColumn) {
    Long next =
        jdbcTemplate.queryForObject(
            "select coalesce(max(" + idColumn + "), 0) + 1 from " + tableName, Long.class);
    return next == null ? 1 : next;
  }

  private int nextPartSort(Long parentPartId) {
    Integer next =
        parentPartId == null
            ? jdbcTemplate.queryForObject(
                "select coalesce(max(sort_order), 0) + 10 from platform_parts where parent_part_id is null",
                Integer.class)
            : jdbcTemplate.queryForObject(
                "select coalesce(max(sort_order), 0) + 10 from platform_parts where parent_part_id = ?",
                Integer.class,
                parentPartId);
    return next == null ? 10 : next;
  }

  private int nextMaterialSort(Long parentMaterialId) {
    Integer next =
        parentMaterialId == null
            ? jdbcTemplate.queryForObject(
                "select coalesce(max(sort_order), 0) + 10 from platform_materials where parent_material_id is null",
                Integer.class)
            : jdbcTemplate.queryForObject(
                "select coalesce(max(sort_order), 0) + 10 from platform_materials where parent_material_id = ?",
                Integer.class,
                parentMaterialId);
    return next == null ? 10 : next;
  }

  private static String defaultValue(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value.trim();
  }

  record CustomerInput(
      String customerNo,
      String customerName,
      String contactName,
      String contactDepartment,
      String postalCode,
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

  record CustomerContactInput(
      long customerId,
      String contactName,
      String department,
      String positionName,
      String email,
      String phone,
      String remark,
      String status) {}

  record ProductTypeInput(String productTypeName, String status) {}

  record PartInput(
      String partCode,
      String partName,
      Long parentPartId,
      Integer sortOrder,
      String status,
      String remark) {}

  record MaterialInput(
      String materialCode,
      String materialName,
      String materialCategory,
      Long parentMaterialId,
      String defaultUnit,
      Integer sortOrder,
      String status,
      String remark) {}

  record ProcessInput(
      String processCode,
      String processName,
      String processCategory,
      String defaultUnit,
      String status,
      String remark) {}

  record SizeOptionInput(
      String sizeCode,
      String sizeText,
      BigDecimal verticalMm,
      BigDecimal horizontalMm,
      BigDecimal heightMm,
      String status,
      String remark) {}

  record PrintSpecInput(
      String printSpecCode,
      String printSpecText,
      String frontColor,
      String backColor,
      String status,
      String remark) {}

  record PartMaterialOptionInput(
      String optionCode,
      long partId,
      long materialId,
      Long defaultSizeOptionId,
      Long defaultPrintSpecId,
      String defaultProcessorName,
      String defaultUnit,
      Boolean requiresSize,
      Boolean requiresPrint,
      Boolean requiresProcess,
      String defaultOrderQtyFormula,
      BigDecimal defaultUnitPrice,
      String status,
      String remark,
      List<Long> sizeOptionIds,
      List<Long> printSpecIds,
      List<Long> processIds,
      List<Long> processorIds) {}

  record SupplierPriceInput(
      long supplierId,
      Long partMaterialOptionId,
      Long partId,
      Long materialId,
      Long sizeOptionId,
      Long printSpecId,
      Long processId,
      String unit,
      String currency,
      BigDecimal unitPrice,
      LocalDate validFrom,
      LocalDate validTo,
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
      String postalCode,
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
      String contactDepartment,
      String postalCode,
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
      String postalCode,
      String phone,
      String email,
      String address,
      String notificationMethod,
      boolean faxRequired,
      boolean systemNotificationSupported,
      boolean overseasImportCostRequired,
      String status) {}

  record PartDto(
      long partId,
      String partCode,
      String partName,
      Long parentPartId,
      int sortOrder,
      String status,
      String remark) {}

  record MaterialDto(
      long materialId,
      String materialCode,
      String materialName,
      String materialCategory,
      Long parentMaterialId,
      String defaultUnit,
      int sortOrder,
      String status,
      String remark) {}

  record ProcessDto(
      long processId,
      String processCode,
      String processName,
      String processCategory,
      String defaultUnit,
      String status,
      String remark) {}

  record SizeOptionDto(
      long sizeOptionId,
      String sizeCode,
      String sizeText,
      BigDecimal verticalMm,
      BigDecimal horizontalMm,
      BigDecimal heightMm,
      String status,
      String remark) {}

  record PrintSpecDto(
      long printSpecId,
      String printSpecCode,
      String printSpecText,
      String frontColor,
      String backColor,
      String status,
      String remark) {}

  record PartMaterialOptionDto(
      long optionId,
      String optionCode,
      long partId,
      String partName,
      long materialId,
      String materialName,
      String materialCategory,
      Long defaultSizeOptionId,
      String defaultSizeText,
      Long defaultPrintSpecId,
      String defaultPrintSpecText,
      String defaultProcessorName,
      String defaultUnit,
      boolean requiresSize,
      boolean requiresPrint,
      boolean requiresProcess,
      String defaultOrderQtyFormula,
      BigDecimal defaultUnitPrice,
      String status,
      String remark,
      List<SizeOptionDto> sizeOptions,
      List<PrintSpecDto> printOptions,
      List<ProcessDto> processOptions,
      List<PartMaterialProcessorOptionDto> processorOptions) {}

  record PartMaterialProcessorOptionDto(
      long optionProcessorId,
      long processorId,
      String processorName,
      Long supplierPriceId,
      String unit,
      String currency,
      BigDecimal unitPrice,
      boolean isDefault,
      String status,
      String remark,
      List<PartMaterialPriceOptionDto> priceOptions) {}

  record PartMaterialPriceOptionDto(
      long supplierPriceId,
      Long sizeOptionId,
      String sizeText,
      Long printSpecId,
      String printSpecText,
      Long processId,
      String processName,
      String unit,
      String currency,
      BigDecimal unitPrice,
      LocalDate validFrom,
      LocalDate validTo) {}

  record SupplierPriceDto(
      long supplierPriceId,
      long supplierId,
      String supplierName,
      Long partMaterialOptionId,
      String optionCode,
      Long partId,
      String partName,
      Long materialId,
      String materialName,
      Long sizeOptionId,
      String sizeText,
      Long printSpecId,
      String printSpecText,
      Long processId,
      String processName,
      String unit,
      String currency,
      BigDecimal unitPrice,
      LocalDate validFrom,
      LocalDate validTo,
      String status,
      String remark) {}

  record CustomerContactDto(
      long contactId,
      long customerId,
      String customerName,
      String contactName,
      String department,
      String positionName,
      String email,
      String phone,
      String remark,
      String status) {}

  record ProductTypeDto(long productTypeId, String productTypeName, String status) {}
}
