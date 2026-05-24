package com.drcoffee.tcperp.platform.api;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.transaction.annotation.Transactional;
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
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/platform/v1/masters")
class PlatformMasterController {
  private final JdbcTemplate jdbcTemplate;

  PlatformMasterController(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @GetMapping("/dropdown-options")
  List<DropdownOptionDto> dropdownOptions(
      @RequestParam(name = "categoryKey", required = false) String categoryKey) {
    if (categoryKey == null || categoryKey.isBlank()) {
      return jdbcTemplate.query(
          """
          select dropdown_option_id, category_key, main_menu_label, sub_menu_label, page_label, field_label,
                 option_code, option_label, sort_order, status, remark
          from platform_dropdown_options
          order by main_menu_label, sub_menu_label, page_label, category_key, sort_order, dropdown_option_id
          """,
          this::dropdownOption);
    }
    return jdbcTemplate.query(
        """
        select dropdown_option_id, category_key, main_menu_label, sub_menu_label, page_label, field_label,
               option_code, option_label, sort_order, status, remark
        from platform_dropdown_options
        where category_key = ?
        order by sort_order, dropdown_option_id
        """,
        this::dropdownOption,
        categoryKey.trim());
  }

  @PostMapping("/dropdown-options")
  @ResponseStatus(HttpStatus.CREATED)
  DropdownOptionDto createDropdownOption(@RequestBody DropdownOptionInput input) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    int sortOrder = input.sortOrder() == null ? nextDropdownSort(input.categoryKey()) : input.sortOrder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_dropdown_options
                    (category_key, main_menu_label, sub_menu_label, page_label, field_label,
                     option_code, option_label, sort_order, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, requiredValue(input.categoryKey(), "categoryKey"));
          statement.setString(2, blankToNull(input.mainMenuLabel()));
          statement.setString(3, blankToNull(input.subMenuLabel()));
          statement.setString(4, blankToNull(input.pageLabel()));
          statement.setString(5, blankToNull(input.fieldLabel()));
          statement.setString(6, defaultDropdownCode(input.optionCode()));
          statement.setString(7, requiredValue(input.optionLabel(), "optionLabel"));
          statement.setInt(8, sortOrder);
          statement.setString(9, defaultValue(input.status(), "ACTIVE"));
          statement.setString(10, input.remark());
          return statement;
        },
        keyHolder);
    return getDropdownOption(keyHolder.getKey().longValue());
  }

  @PatchMapping("/dropdown-options/{dropdownOptionId}")
  DropdownOptionDto updateDropdownOption(
      @PathVariable("dropdownOptionId") long dropdownOptionId,
      @RequestBody DropdownOptionInput input) {
    DropdownOptionDto current = getDropdownOption(dropdownOptionId);
    String categoryKey = defaultValue(input.categoryKey(), current.categoryKey());
    String optionCode = defaultValue(input.optionCode(), current.optionCode());
    jdbcTemplate.update(
        """
        update platform_dropdown_options
        set category_key = ?, main_menu_label = ?, sub_menu_label = ?, page_label = ?, field_label = ?,
            option_code = ?, option_label = ?, sort_order = ?, status = ?, remark = ?
        where dropdown_option_id = ?
        """,
        categoryKey,
        input.mainMenuLabel() == null ? current.mainMenuLabel() : blankToNull(input.mainMenuLabel()),
        input.subMenuLabel() == null ? current.subMenuLabel() : blankToNull(input.subMenuLabel()),
        input.pageLabel() == null ? current.pageLabel() : blankToNull(input.pageLabel()),
        input.fieldLabel() == null ? current.fieldLabel() : blankToNull(input.fieldLabel()),
        optionCode,
        defaultValue(input.optionLabel(), current.optionLabel()),
        input.sortOrder() == null ? current.sortOrder() : input.sortOrder(),
        defaultValue(input.status(), current.status()),
        input.remark() == null ? current.remark() : input.remark(),
        dropdownOptionId);
    return getDropdownOption(dropdownOptionId);
  }

  @DeleteMapping("/dropdown-options/{dropdownOptionId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deleteDropdownOption(@PathVariable("dropdownOptionId") long dropdownOptionId) {
    DropdownOptionDto option = getDropdownOption(dropdownOptionId);
    if (dropdownOptionReferenced(option.categoryKey(), option.optionCode())) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "この選択肢は参照済みのため削除できません。");
    }
    jdbcTemplate.update("delete from platform_dropdown_options where dropdown_option_id = ?", dropdownOptionId);
  }

  @GetMapping("/customers")
  List<CustomerDto> customers() {
    return jdbcTemplate
        .query(
            """
            select c.customer_id, c.customer_code, c.customer_name, c.customer_short_name,
                   c.status, c.remark, b.payment_terms, b.payment_type
            from platform_customers c
            left join platform_customer_billing_settings b on b.customer_id = c.customer_id
            order by c.customer_id desc
            """,
            this::customer)
        .stream()
        .map(customer -> customer.withDefaults(defaultCustomerContact(customer.customerId()), defaultCustomerAddress(customer.customerId())))
        .toList();
  }

  @GetMapping("/customers/{customerId}")
  CustomerDto customerDetail(@PathVariable("customerId") long customerId) {
    return getCustomer(customerId);
  }

  @PostMapping("/customers")
  @ResponseStatus(HttpStatus.CREATED)
  @Transactional
  CustomerDto createCustomer(@RequestBody CustomerInput input) {
    validateCustomerCreateInput(input);
    String customerName = requiredValue(input.customerName(), "customerName");
    String customerCode = uniqueCustomerCode(defaultNo(input.customerCode(), "CUST"), null);
    String shortName = defaultValue(input.customerShortName(), customerName);
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_customers
                    (customer_code, customer_name, customer_short_name, status, remark)
                  values (?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, customerCode);
          statement.setString(2, customerName);
          statement.setString(3, shortName);
          statement.setString(4, defaultValue(input.status(), "ACTIVE"));
          statement.setString(5, blankToNull(input.remark()));
          return statement;
        },
        keyHolder);
    long customerId = keyHolder.getKey().longValue();
    upsertCustomerBilling(customerId, input.billing());
    insertInitialCustomerContacts(customerId, input.contacts());
    insertInitialCustomerAddresses(customerId, input.addresses());
    return getCustomer(customerId);
  }

  @PatchMapping("/customers/{customerId}")
  @Transactional
  CustomerDto updateCustomer(@PathVariable("customerId") long customerId, @RequestBody CustomerInput input) {
    CustomerDto current = getCustomer(customerId);
    String customerName = defaultValue(input.customerName(), current.customerName());
    String customerCode = uniqueCustomerCode(defaultValue(input.customerCode(), current.customerCode()), customerId);
    jdbcTemplate.update(
        """
        update platform_customers
        set customer_code = ?,
            customer_name = ?,
            customer_short_name = ?,
            status = ?,
            remark = ?
        where customer_id = ?
        """,
        customerCode,
        customerName,
        defaultValue(input.customerShortName(), customerName),
        defaultValue(input.status(), current.status()),
        patchValue(input.remark(), current.remark()),
        customerId);
    if (input.billing() != null) {
      upsertCustomerBilling(customerId, input.billing());
    }
    return getCustomer(customerId);
  }

  @GetMapping("/customers/{customerId}/addresses")
  List<CustomerAddressDto> customerAddresses(@PathVariable("customerId") long customerId) {
    return jdbcTemplate.query(
        """
        select customer_address_id, customer_id, address_code, address_name, recipient_department,
               recipient_name, postal_code, address, phone, is_default_delivery, status, remark
        from platform_customer_addresses
        where customer_id = ?
        order by is_default_delivery desc, customer_address_id
        """,
        this::customerAddress,
        customerId);
  }

  @PostMapping("/customers/{customerId}/addresses")
  @ResponseStatus(HttpStatus.CREATED)
  @Transactional
  CustomerAddressDto createCustomerAddress(
      @PathVariable("customerId") long customerId, @RequestBody CustomerAddressInput input) {
    getCustomer(customerId);
    boolean defaultAddress = input.isDefaultDelivery() == null
        ? customerAddresses(customerId).isEmpty()
        : input.isDefaultDelivery();
    if (defaultAddress) {
      jdbcTemplate.update(
          "update platform_customer_addresses set is_default_delivery = false where customer_id = ?",
          customerId);
    }
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_customer_addresses
                    (customer_id, address_code, address_name, recipient_department, recipient_name,
                     postal_code, address, phone, is_default_delivery, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, customerId);
          statement.setString(2, blankToNull(input.addressCode()));
          statement.setString(3, blankToNull(input.addressName()));
          statement.setString(4, blankToNull(input.recipientDepartment()));
          statement.setString(5, blankToNull(input.recipientName()));
          statement.setString(6, blankToNull(input.postalCode()));
          statement.setString(7, requiredValue(input.address(), "address"));
          statement.setString(8, blankToNull(input.phone()));
          statement.setBoolean(9, defaultAddress);
          statement.setString(10, defaultValue(input.status(), "ACTIVE"));
          statement.setString(11, blankToNull(input.remark()));
          return statement;
        },
        keyHolder);
    return getCustomerAddress(keyHolder.getKey().longValue());
  }

  @GetMapping("/customers/{customerId}/delivery-requirements")
  List<CustomerDeliveryRequirementDto> customerDeliveryRequirements(@PathVariable("customerId") long customerId) {
    return jdbcTemplate
        .query(
            """
            select customer_delivery_requirement_id, customer_id, requirement_type, title,
                   description, status, sort_order
            from customer_delivery_requirements
            where customer_id = ?
            order by sort_order, customer_delivery_requirement_id
            """,
            this::customerDeliveryRequirement,
            customerId)
        .stream()
        .map(
            requirement ->
                new CustomerDeliveryRequirementDto(
                    requirement.requirementId(),
                    requirement.customerId(),
                    requirement.requirementType(),
                    requirement.title(),
                    requirement.description(),
                    requirement.status(),
                    requirement.sortOrder(),
                    businessFiles("customer_delivery_requirement", String.valueOf(requirement.requirementId()))))
        .toList();
  }

  @PostMapping("/customers/{customerId}/delivery-requirements")
  @ResponseStatus(HttpStatus.CREATED)
  CustomerDeliveryRequirementDto createCustomerDeliveryRequirement(
      @PathVariable("customerId") long customerId, @RequestBody CustomerDeliveryRequirementInput input) {
    getCustomer(customerId);
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into customer_delivery_requirements
                    (customer_id, requirement_type, title, description, status, sort_order)
                  values (?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, customerId);
          statement.setString(2, input.requirementType());
          statement.setString(3, requiredValue(input.title(), "title"));
          statement.setString(4, input.description());
          statement.setString(5, defaultValue(input.status(), "ACTIVE"));
          statement.setInt(6, input.sortOrder() == null ? nextCustomerRequirementSort(customerId) : input.sortOrder());
          return statement;
        },
        keyHolder);
    return getCustomerDeliveryRequirement(keyHolder.getKey().longValue());
  }

  @PatchMapping("/customer-delivery-requirements/{requirementId}")
  CustomerDeliveryRequirementDto updateCustomerDeliveryRequirement(
      @PathVariable("requirementId") long requirementId, @RequestBody CustomerDeliveryRequirementInput input) {
    CustomerDeliveryRequirementDto current = getCustomerDeliveryRequirement(requirementId);
    jdbcTemplate.update(
        """
        update customer_delivery_requirements
        set requirement_type = ?, title = ?, description = ?, status = ?, sort_order = ?
        where customer_delivery_requirement_id = ?
        """,
        input.requirementType() == null ? current.requirementType() : input.requirementType(),
        defaultValue(input.title(), current.title()),
        input.description() == null ? current.description() : input.description(),
        defaultValue(input.status(), current.status()),
        input.sortOrder() == null ? current.sortOrder() : input.sortOrder(),
        requirementId);
    return getCustomerDeliveryRequirement(requirementId);
  }

  @DeleteMapping("/customer-delivery-requirements/{requirementId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deleteCustomerDeliveryRequirement(@PathVariable("requirementId") long requirementId) {
    getCustomerDeliveryRequirement(requirementId);
    jdbcTemplate.update("delete from customer_delivery_requirements where customer_delivery_requirement_id = ?", requirementId);
  }

  @GetMapping("/customer-contacts")
  List<CustomerContactDto> customerContacts() {
    return jdbcTemplate.query(
        """
        select c.contact_id, c.customer_id, p.customer_name, c.contact_name, c.department,
               c.position_name, c.email, c.phone, c.is_default_contact, c.remark, c.status
        from platform_customer_contacts c
        join platform_customers p on p.customer_id = c.customer_id
        order by c.is_default_contact desc, c.contact_id desc
        """,
        this::customerContact);
  }

  @GetMapping("/customers/{customerId}/contacts")
  List<CustomerContactDto> customerContactsByCustomer(@org.springframework.web.bind.annotation.PathVariable("customerId") long customerId) {
    return jdbcTemplate.query(
        """
        select c.contact_id, c.customer_id, p.customer_name, c.contact_name, c.department,
               c.position_name, c.email, c.phone, c.is_default_contact, c.remark, c.status
        from platform_customer_contacts c
        join platform_customers p on p.customer_id = c.customer_id
        where c.customer_id = ?
        order by c.is_default_contact desc, c.contact_id desc
        """,
        this::customerContact,
        customerId);
  }

  @PostMapping("/customer-contacts")
  @ResponseStatus(HttpStatus.CREATED)
  @Transactional
  CustomerContactDto createCustomerContact(@RequestBody CustomerContactInput input) {
    getCustomer(input.customerId());
    boolean defaultContact = input.isDefaultContact() == null
        ? customerContactsByCustomer(input.customerId()).isEmpty()
        : input.isDefaultContact();
    if (defaultContact) {
      jdbcTemplate.update(
          "update platform_customer_contacts set is_default_contact = false where customer_id = ?",
          input.customerId());
    }
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_customer_contacts
                    (customer_id, contact_name, department, position_name, email, phone, is_default_contact, remark, status)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, input.customerId());
          statement.setString(2, requiredValue(input.contactName(), "contactName"));
          statement.setString(3, blankToNull(input.department()));
          statement.setString(4, blankToNull(input.positionName()));
          statement.setString(5, blankToNull(input.email()));
          statement.setString(6, blankToNull(input.phone()));
          statement.setBoolean(7, defaultContact);
          statement.setString(8, blankToNull(input.remark()));
          statement.setString(9, defaultValue(input.status(), "ACTIVE"));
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

  @PatchMapping("/products/{productId}")
  ProductDto updateProduct(@PathVariable("productId") long productId, @RequestBody ProductInput input) {
    ProductDto current = getProduct(productId);
    String productName = defaultValue(input.productName(), current.productName());
    jdbcTemplate.update(
        """
        update platform_products
        set product_code = ?,
            product_category = ?,
            product_name = ?,
            size_text = ?,
            material = ?,
            print_method = ?,
            process_method = ?,
            default_production_route = ?,
            item_name1 = ?,
            item_name2 = ?,
            default_packing_type = ?,
            qty_per_case = ?,
            status = ?
        where product_id = ?
        """,
        defaultValue(input.productCode(), current.productCode()),
        patchValue(input.productCategory(), current.productCategory()),
        productName,
        patchValue(input.sizeText(), current.sizeText()),
        patchValue(input.material(), current.material()),
        patchValue(input.printMethod(), current.printMethod()),
        patchValue(input.processMethod(), current.processMethod()),
        patchValue(input.defaultProductionRoute(), current.defaultProductionRoute()),
        defaultValue(input.itemName1(), productName),
        patchValue(input.itemName2(), current.itemName2()),
        patchValue(input.defaultPackingType(), current.defaultPackingType()),
        input.qtyPerCase() == null ? current.qtyPerCase() : input.qtyPerCase(),
        defaultValue(input.status(), current.status()),
        productId);
    return getProduct(productId);
  }

  @DeleteMapping("/products/{productId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deleteProduct(@PathVariable("productId") long productId) {
    ProductDto product = getProduct(productId);
    if (productReferenced(product)) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "この商品は参照済みのため削除できません。");
    }
    jdbcTemplate.update("delete from platform_products where product_id = ?", productId);
  }

  @GetMapping("/spec-templates")
  List<SpecTemplateDto> specTemplates() {
    return jdbcTemplate.query(specTemplateSelect() + " order by case when t.status = 'ACTIVE' then 0 else 1 end, t.sort_order, t.spec_template_id desc", this::specTemplate);
  }

  @GetMapping("/spec-templates/match")
  SpecTemplateDto matchSpecTemplate(
      @RequestParam("customerId") long customerId,
      @RequestParam("productId") long productId) {
    List<SpecTemplateDto> templates =
        jdbcTemplate.query(
            specTemplateSelect()
                + """
                 where t.customer_id = ?
                   and t.product_id = ?
                   and t.status = 'ACTIVE'
                 order by t.sort_order, t.spec_template_id
                 limit 1
                """,
            this::specTemplate,
            customerId,
            productId);
    if (templates.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "該当する仕様テンプレートがありません。");
    }
    return templates.getFirst();
  }

  @GetMapping("/spec-templates/{specTemplateId}")
  SpecTemplateDto specTemplateDetail(@PathVariable("specTemplateId") long specTemplateId) {
    return getSpecTemplate(specTemplateId);
  }

  @PostMapping("/spec-templates")
  @ResponseStatus(HttpStatus.CREATED)
  SpecTemplateDto createSpecTemplate(@RequestBody SpecTemplateInput input) {
    if (input.customerId() == null || input.productId() == null) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "顧客と商品を選択してください。");
    }
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_spec_templates
                    (template_code, template_name, customer_id, product_id, cost_grid_template_version_id,
                     size_spec, material, print_method, packing_method, supplied_materials, manufacturing_notes,
                     final_spec_note, label_title, production_note, delivery_note, delivery_address_text,
                     delivery_note_type, custom_carton_label_required, packing_instruction, type_detail_text,
                     status, sort_order)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, requiredValue(input.templateCode(), "templateCode"));
          statement.setString(2, requiredValue(input.templateName(), "templateName"));
          statement.setLong(3, input.customerId());
          statement.setLong(4, input.productId());
          statement.setObject(5, input.costGridTemplateVersionId());
          statement.setString(6, blankToNull(input.sizeSpec()));
          statement.setString(7, blankToNull(input.material()));
          statement.setString(8, blankToNull(input.printMethod()));
          statement.setString(9, blankToNull(input.packingMethod()));
          statement.setString(10, blankToNull(input.suppliedMaterials()));
          statement.setString(11, blankToNull(input.manufacturingNotes()));
          statement.setString(12, blankToNull(input.finalSpecNote()));
          statement.setString(13, blankToNull(input.labelTitle()));
          statement.setString(14, blankToNull(input.productionNote()));
          statement.setString(15, blankToNull(input.deliveryNote()));
          statement.setString(16, blankToNull(input.deliveryAddressText()));
          statement.setString(17, blankToNull(input.deliveryNoteType()));
          statement.setBoolean(18, Boolean.TRUE.equals(input.customCartonLabelRequired()));
          statement.setString(19, blankToNull(input.packingInstruction()));
          statement.setString(20, blankToNull(input.typeDetailText()));
          statement.setString(21, defaultValue(input.status(), "ACTIVE"));
          statement.setInt(22, input.sortOrder() == null ? nextTableSort("platform_spec_templates", null, null) : input.sortOrder());
          return statement;
        },
        keyHolder);
    return getSpecTemplate(keyHolder.getKey().longValue());
  }

  @PatchMapping("/spec-templates/{specTemplateId}")
  SpecTemplateDto updateSpecTemplate(
      @PathVariable("specTemplateId") long specTemplateId,
      @RequestBody SpecTemplateInput input) {
    SpecTemplateDto current = getSpecTemplate(specTemplateId);
    jdbcTemplate.update(
        """
        update platform_spec_templates
        set template_code = ?, template_name = ?, customer_id = ?, product_id = ?,
            cost_grid_template_version_id = ?, size_spec = ?, material = ?, print_method = ?,
            packing_method = ?, supplied_materials = ?, manufacturing_notes = ?, final_spec_note = ?,
            label_title = ?, production_note = ?, delivery_note = ?, delivery_address_text = ?,
            delivery_note_type = ?, custom_carton_label_required = ?, packing_instruction = ?,
            type_detail_text = ?, status = ?, sort_order = ?
        where spec_template_id = ?
        """,
        defaultValue(input.templateCode(), current.templateCode()),
        defaultValue(input.templateName(), current.templateName()),
        input.customerId() == null ? current.customerId() : input.customerId(),
        input.productId() == null ? current.productId() : input.productId(),
        input.costGridTemplateVersionId() == null ? current.costGridTemplateVersionId() : input.costGridTemplateVersionId(),
        input.sizeSpec() == null ? current.sizeSpec() : blankToNull(input.sizeSpec()),
        input.material() == null ? current.material() : blankToNull(input.material()),
        input.printMethod() == null ? current.printMethod() : blankToNull(input.printMethod()),
        input.packingMethod() == null ? current.packingMethod() : blankToNull(input.packingMethod()),
        input.suppliedMaterials() == null ? current.suppliedMaterials() : blankToNull(input.suppliedMaterials()),
        input.manufacturingNotes() == null ? current.manufacturingNotes() : blankToNull(input.manufacturingNotes()),
        input.finalSpecNote() == null ? current.finalSpecNote() : blankToNull(input.finalSpecNote()),
        input.labelTitle() == null ? current.labelTitle() : blankToNull(input.labelTitle()),
        input.productionNote() == null ? current.productionNote() : blankToNull(input.productionNote()),
        input.deliveryNote() == null ? current.deliveryNote() : blankToNull(input.deliveryNote()),
        input.deliveryAddressText() == null ? current.deliveryAddressText() : blankToNull(input.deliveryAddressText()),
        input.deliveryNoteType() == null ? current.deliveryNoteType() : blankToNull(input.deliveryNoteType()),
        input.customCartonLabelRequired() == null ? current.customCartonLabelRequired() : input.customCartonLabelRequired(),
        input.packingInstruction() == null ? current.packingInstruction() : blankToNull(input.packingInstruction()),
        input.typeDetailText() == null ? current.typeDetailText() : blankToNull(input.typeDetailText()),
        defaultValue(input.status(), current.status()),
        input.sortOrder() == null ? current.sortOrder() : input.sortOrder(),
        specTemplateId);
    return getSpecTemplate(specTemplateId);
  }

  @DeleteMapping("/spec-templates/{specTemplateId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deleteSpecTemplate(@PathVariable("specTemplateId") long specTemplateId) {
    jdbcTemplate.update(
        "update platform_spec_templates set status = 'ARCHIVED' where spec_template_id = ?",
        specTemplateId);
  }

  @GetMapping("/label-templates")
  List<LabelTemplateDto> labelTemplates(
      @RequestParam(name = "labelPurpose", required = false) String labelPurpose) {
    String purpose = blankToNull(labelPurpose);
    if (purpose == null) {
      return jdbcTemplate.query(
          labelTemplateSelect()
              + """
               order by case when t.status = 'ACTIVE' then 0 else 1 end,
                        t.label_purpose, t.sort_order, t.label_template_id desc
              """,
          this::labelTemplate);
    }
    return jdbcTemplate.query(
        labelTemplateSelect()
            + """
             where t.label_purpose in ('COMMON', ?)
             order by case when t.status = 'ACTIVE' then 0 else 1 end,
                      case when t.label_purpose = 'COMMON' then 0 else 1 end,
                      t.sort_order, t.label_template_id desc
            """,
        this::labelTemplate,
        purpose);
  }

  @GetMapping("/label-templates/{labelTemplateId}")
  LabelTemplateDto labelTemplateDetail(@PathVariable("labelTemplateId") long labelTemplateId) {
    return getLabelTemplate(labelTemplateId);
  }

  @PostMapping("/label-templates")
  @ResponseStatus(HttpStatus.CREATED)
  @Transactional
  LabelTemplateDto createLabelTemplate(@RequestBody LabelTemplateInput input) {
    String purpose = defaultValue(input.labelPurpose(), "COMMON");
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_label_templates
                    (template_code, template_name, label_purpose, status, sort_order, remark)
                  values (?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, requiredValue(input.templateCode(), "templateCode"));
          statement.setString(2, requiredValue(input.templateName(), "templateName"));
          statement.setString(3, purpose);
          statement.setString(4, defaultValue(input.status(), "ACTIVE"));
          statement.setInt(
              5,
              input.sortOrder() == null
                  ? nextTableSort("platform_label_templates", "label_purpose", purpose)
                  : input.sortOrder());
          statement.setString(6, blankToNull(input.remark()));
          return statement;
        },
        keyHolder);
    long labelTemplateId = keyHolder.getKey().longValue();
    replaceLabelTemplateFields(labelTemplateId, input.fields());
    return getLabelTemplate(labelTemplateId);
  }

  @PatchMapping("/label-templates/{labelTemplateId}")
  @Transactional
  LabelTemplateDto updateLabelTemplate(
      @PathVariable("labelTemplateId") long labelTemplateId,
      @RequestBody LabelTemplateInput input) {
    LabelTemplateDto current = getLabelTemplate(labelTemplateId);
    jdbcTemplate.update(
        """
        update platform_label_templates
        set template_code = ?, template_name = ?, label_purpose = ?, status = ?, sort_order = ?, remark = ?
        where label_template_id = ?
        """,
        defaultValue(input.templateCode(), current.templateCode()),
        defaultValue(input.templateName(), current.templateName()),
        defaultValue(input.labelPurpose(), current.labelPurpose()),
        defaultValue(input.status(), current.status()),
        input.sortOrder() == null ? current.sortOrder() : input.sortOrder(),
        input.remark() == null ? current.remark() : blankToNull(input.remark()),
        labelTemplateId);
    if (input.fields() != null) {
      replaceLabelTemplateFields(labelTemplateId, input.fields());
    }
    return getLabelTemplate(labelTemplateId);
  }

  @DeleteMapping("/label-templates/{labelTemplateId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deleteLabelTemplate(@PathVariable("labelTemplateId") long labelTemplateId) {
    jdbcTemplate.update(
        "update platform_label_templates set status = 'ARCHIVED' where label_template_id = ?",
        labelTemplateId);
  }

  @GetMapping("/factories")
  List<FactoryDto> factories() {
    return jdbcTemplate.query(
        """
        select factory_id, factory_code, factory_name, factory_type, sort_order, contact_name, postal_code, phone, email,
               address, notification_method, fax_required, system_notification_supported,
               overseas_import_cost_required, status
        from platform_factories
        order by sort_order, factory_id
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
                    (factory_code, factory_name, factory_type, sort_order, contact_name, postal_code, phone, email,
                     address, notification_method, fax_required, system_notification_supported,
                     overseas_import_cost_required, status)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.factoryCode(), "F"));
          statement.setString(2, input.factoryName());
          statement.setString(3, input.factoryType());
          statement.setInt(4, input.sortOrder() == null ? nextTableSort("platform_factories", null, null) : input.sortOrder());
          statement.setString(5, input.contactName());
          statement.setString(6, input.postalCode());
          statement.setString(7, input.phone());
          statement.setString(8, input.email());
          statement.setString(9, input.address());
          statement.setString(10, input.notificationMethod());
          statement.setBoolean(11, Boolean.TRUE.equals(input.faxRequired()));
          statement.setBoolean(12, !Boolean.FALSE.equals(input.systemNotificationSupported()));
          statement.setBoolean(13, Boolean.TRUE.equals(input.overseasImportCostRequired()));
          statement.setString(14, defaultValue(input.status(), "ACTIVE"));
          return statement;
        },
        keyHolder);
    return getFactory(keyHolder.getKey().longValue());
  }

  @GetMapping("/parts")
  List<PartDto> parts() {
    return jdbcTemplate.query(
        """
        select part_id, part_code, part_name, parent_part_id, default_unit,
               default_order_qty_formula, default_unit_price, sort_order, status, remark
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
                    (part_code, part_name, parent_part_id, default_unit, default_order_qty_formula,
                     default_unit_price, sort_order, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.partCode(), "PART"));
          statement.setString(2, input.partName());
          statement.setObject(3, input.parentPartId());
          statement.setString(4, input.defaultUnit());
          statement.setString(5, input.defaultOrderQtyFormula());
          statement.setBigDecimal(6, input.defaultUnitPrice() == null ? null : roundYen(input.defaultUnitPrice()));
          statement.setInt(7, sortOrder);
          statement.setString(8, defaultValue(input.status(), "ACTIVE"));
          statement.setString(9, input.remark());
          return statement;
        },
        keyHolder);
    return getPart(keyHolder.getKey().longValue());
  }

  @PatchMapping("/parts/{partId}")
  PartDto updatePart(@PathVariable("partId") long partId, @RequestBody PartInput input) {
    PartDto current = getPart(partId);
    Long parentPartId = input.parentPartId();
    if (parentPartId != null && parentPartId == partId) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "親部材に自分自身は指定できません。");
    }
    jdbcTemplate.update(
        """
        update platform_parts
        set part_code = ?,
            part_name = ?,
            parent_part_id = ?,
            default_unit = ?,
            default_order_qty_formula = ?,
            default_unit_price = ?,
            sort_order = ?,
            status = ?,
            remark = ?
        where part_id = ?
        """,
        defaultValue(input.partCode(), current.partCode()),
        defaultValue(input.partName(), current.partName()),
        parentPartId,
        patchValue(input.defaultUnit(), current.defaultUnit()),
        patchValue(input.defaultOrderQtyFormula(), current.defaultOrderQtyFormula()),
        input.defaultUnitPrice() == null ? current.defaultUnitPrice() : roundYen(input.defaultUnitPrice()),
        input.sortOrder() == null ? current.sortOrder() : input.sortOrder(),
        defaultValue(input.status(), current.status()),
        patchValue(input.remark(), current.remark()),
        partId);
    return getPart(partId);
  }

  @DeleteMapping("/parts/{partId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Transactional
  void deletePart(@PathVariable("partId") long partId) {
    getPart(partId);
    if (partReferenced(partId)) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "この部材は参照済みのため削除できません。");
    }
    jdbcTemplate.update("delete from platform_part_factory_capabilities where part_id = ?", partId);
    jdbcTemplate.update("delete from platform_part_processes where part_id = ?", partId);
    jdbcTemplate.update("delete from platform_part_print_specs where part_id = ?", partId);
    jdbcTemplate.update("delete from platform_part_size_options where part_id = ?", partId);
    jdbcTemplate.update("delete from platform_part_materials where part_id = ?", partId);
    jdbcTemplate.update("delete from platform_parts where part_id = ?", partId);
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

  @PatchMapping("/materials/{materialId}")
  MaterialDto updateMaterial(@PathVariable("materialId") long materialId, @RequestBody MaterialInput input) {
    MaterialDto current = getMaterial(materialId);
    Long parentMaterialId = input.parentMaterialId();
    if (parentMaterialId != null && parentMaterialId == materialId) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "親材料に自分自身は指定できません。");
    }
    jdbcTemplate.update(
        """
        update platform_materials
        set material_code = ?,
            material_name = ?,
            material_category = ?,
            parent_material_id = ?,
            default_unit = ?,
            sort_order = ?,
            status = ?,
            remark = ?
        where material_id = ?
        """,
        defaultValue(input.materialCode(), current.materialCode()),
        defaultValue(input.materialName(), current.materialName()),
        patchValue(input.materialCategory(), current.materialCategory()),
        parentMaterialId,
        defaultValue(input.defaultUnit(), current.defaultUnit()),
        input.sortOrder() == null ? current.sortOrder() : input.sortOrder(),
        defaultValue(input.status(), current.status()),
        patchValue(input.remark(), current.remark()),
        materialId);
    return getMaterial(materialId);
  }

  @DeleteMapping("/materials/{materialId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deleteMaterial(@PathVariable("materialId") long materialId) {
    getMaterial(materialId);
    if (materialReferenced(materialId)) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "この材料は参照済みのため削除できません。");
    }
    jdbcTemplate.update("delete from platform_materials where material_id = ?", materialId);
  }

  @GetMapping("/processes")
  List<ProcessDto> processes() {
    return jdbcTemplate.query(
        """
        select process_id, process_code, process_name, process_category, default_unit, sort_order, status, remark
        from platform_processes
        order by process_category, sort_order, process_id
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
                    (process_code, process_name, process_category, default_unit, sort_order, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.processCode(), "PROC"));
          statement.setString(2, input.processName());
          statement.setString(3, input.processCategory());
          statement.setString(4, defaultValue(input.defaultUnit(), "pcs"));
          statement.setInt(5, input.sortOrder() == null ? nextTableSort("platform_processes", "process_category", input.processCategory()) : input.sortOrder());
          statement.setString(6, defaultValue(input.status(), "ACTIVE"));
          statement.setString(7, input.remark());
          return statement;
        },
        keyHolder);
    return getProcess(keyHolder.getKey().longValue());
  }

  @GetMapping("/size-options")
  List<SizeOptionDto> sizeOptions() {
    return jdbcTemplate.query(
        """
        select size_option_id, size_code, size_text, vertical_mm, horizontal_mm, height_mm, sort_order,
               status, remark
        from platform_size_options
        order by sort_order, size_option_id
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
                    (size_code, size_text, vertical_mm, horizontal_mm, height_mm, sort_order, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.sizeCode(), "SIZE"));
          statement.setString(2, input.sizeText());
          statement.setBigDecimal(3, input.verticalMm());
          statement.setBigDecimal(4, input.horizontalMm());
          statement.setBigDecimal(5, input.heightMm());
          statement.setInt(6, input.sortOrder() == null ? nextTableSort("platform_size_options", null, null) : input.sortOrder());
          statement.setString(7, defaultValue(input.status(), "ACTIVE"));
          statement.setString(8, input.remark());
          return statement;
        },
        keyHolder);
    return getSizeOption(keyHolder.getKey().longValue());
  }

  @GetMapping("/print-specs")
  List<PrintSpecDto> printSpecs() {
    return jdbcTemplate.query(
        """
        select print_spec_id, print_spec_code, print_spec_text, front_color, back_color, sort_order,
               status, remark
        from platform_print_specs
        order by sort_order, print_spec_id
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
                    (print_spec_code, print_spec_text, front_color, back_color, sort_order, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, defaultNo(input.printSpecCode(), "PRINT"));
          statement.setString(2, input.printSpecText());
          statement.setString(3, input.frontColor());
          statement.setString(4, input.backColor());
          statement.setInt(5, input.sortOrder() == null ? nextTableSort("platform_print_specs", null, null) : input.sortOrder());
          statement.setString(6, defaultValue(input.status(), "ACTIVE"));
          statement.setString(7, input.remark());
          return statement;
        },
        keyHolder);
    return getPrintSpec(keyHolder.getKey().longValue());
  }

  @GetMapping("/part-source-options")
  List<PartSourceOptionDto> partSourceOptions() {
    List<PartDto> activeParts =
        jdbcTemplate.query(
            """
            select part_id, part_code, part_name, parent_part_id, default_unit,
                   default_order_qty_formula, default_unit_price, sort_order, status, remark
            from platform_parts
            where status = 'ACTIVE'
            order by coalesce(parent_part_id, 0), sort_order, part_id
            """,
            this::part);
    return activeParts.stream().map(this::partSourceOption).toList();
  }

  @GetMapping("/parts/{partId}/materials")
  List<PartMaterialAttributeDto> partMaterials(@PathVariable("partId") long partId) {
    getPart(partId);
    return materialsForPart(partId);
  }

  @PostMapping("/parts/{partId}/materials")
  @ResponseStatus(HttpStatus.CREATED)
  PartMaterialAttributeDto createPartMaterial(
      @PathVariable("partId") long partId, @RequestBody PartMaterialAttributeInput input) {
    getPart(partId);
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_part_materials
                    (part_id, material_name, material_spec, unit, unit_price, sort_order, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, partId);
          statement.setString(2, requiredValue(input.materialName(), "materialName"));
          statement.setString(3, blankToNull(input.materialSpec()));
          statement.setString(4, blankToNull(input.unit()));
          statement.setBigDecimal(5, input.unitPrice() == null ? null : roundYen(input.unitPrice()));
          statement.setInt(6, input.sortOrder() == null ? nextPartChildSort("platform_part_materials", partId) : input.sortOrder());
          statement.setString(7, defaultValue(input.status(), "ACTIVE"));
          statement.setString(8, blankToNull(input.remark()));
          return statement;
        },
        keyHolder);
    return getPartMaterialAttribute(keyHolder.getKey().longValue());
  }

  @PatchMapping("/part-materials/{partMaterialId}")
  PartMaterialAttributeDto updatePartMaterial(
      @PathVariable("partMaterialId") long partMaterialId, @RequestBody PartMaterialAttributeInput input) {
    PartMaterialAttributeDto current = getPartMaterialAttribute(partMaterialId);
    jdbcTemplate.update(
        """
        update platform_part_materials
        set material_name = ?, material_spec = ?, unit = ?, unit_price = ?, sort_order = ?, status = ?, remark = ?
        where part_material_id = ?
        """,
        defaultValue(input.materialName(), current.materialName()),
        input.materialSpec() == null ? current.materialSpec() : blankToNull(input.materialSpec()),
        input.unit() == null ? current.unit() : blankToNull(input.unit()),
        input.unitPrice() == null ? current.unitPrice() : roundYen(input.unitPrice()),
        input.sortOrder() == null ? current.sortOrder() : input.sortOrder(),
        defaultValue(input.status(), current.status()),
        input.remark() == null ? current.remark() : blankToNull(input.remark()),
        partMaterialId);
    return getPartMaterialAttribute(partMaterialId);
  }

  @DeleteMapping("/part-materials/{partMaterialId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deletePartMaterial(@PathVariable("partMaterialId") long partMaterialId) {
    getPartMaterialAttribute(partMaterialId);
    jdbcTemplate.update("delete from platform_part_materials where part_material_id = ?", partMaterialId);
  }

  @GetMapping("/parts/{partId}/sizes")
  List<PartSizeAttributeDto> partSizes(@PathVariable("partId") long partId) {
    getPart(partId);
    return sizeOptionsForPart(partId);
  }

  @PostMapping("/parts/{partId}/sizes")
  @ResponseStatus(HttpStatus.CREATED)
  PartSizeAttributeDto createPartSize(
      @PathVariable("partId") long partId, @RequestBody PartSizeAttributeInput input) {
    getPart(partId);
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_part_size_options
                    (part_id, size_text, vertical_mm, horizontal_mm, height_mm, unit, sort_order, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, partId);
          statement.setString(2, requiredValue(input.sizeText(), "sizeText"));
          statement.setBigDecimal(3, input.verticalMm());
          statement.setBigDecimal(4, input.horizontalMm());
          statement.setBigDecimal(5, input.heightMm());
          statement.setString(6, blankToNull(input.unit()));
          statement.setInt(7, input.sortOrder() == null ? nextPartChildSort("platform_part_size_options", partId) : input.sortOrder());
          statement.setString(8, defaultValue(input.status(), "ACTIVE"));
          statement.setString(9, blankToNull(input.remark()));
          return statement;
        },
        keyHolder);
    return getPartSizeAttribute(keyHolder.getKey().longValue());
  }

  @PatchMapping("/part-sizes/{partSizeOptionId}")
  PartSizeAttributeDto updatePartSize(
      @PathVariable("partSizeOptionId") long partSizeOptionId, @RequestBody PartSizeAttributeInput input) {
    PartSizeAttributeDto current = getPartSizeAttribute(partSizeOptionId);
    jdbcTemplate.update(
        """
        update platform_part_size_options
        set size_text = ?, vertical_mm = ?, horizontal_mm = ?, height_mm = ?, unit = ?, sort_order = ?, status = ?, remark = ?
        where part_size_option_id = ?
        """,
        defaultValue(input.sizeText(), current.sizeText()),
        input.verticalMm() == null ? current.verticalMm() : input.verticalMm(),
        input.horizontalMm() == null ? current.horizontalMm() : input.horizontalMm(),
        input.heightMm() == null ? current.heightMm() : input.heightMm(),
        input.unit() == null ? current.unit() : blankToNull(input.unit()),
        input.sortOrder() == null ? current.sortOrder() : input.sortOrder(),
        defaultValue(input.status(), current.status()),
        input.remark() == null ? current.remark() : blankToNull(input.remark()),
        partSizeOptionId);
    return getPartSizeAttribute(partSizeOptionId);
  }

  @DeleteMapping("/part-sizes/{partSizeOptionId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deletePartSize(@PathVariable("partSizeOptionId") long partSizeOptionId) {
    getPartSizeAttribute(partSizeOptionId);
    jdbcTemplate.update("delete from platform_part_size_options where part_size_option_id = ?", partSizeOptionId);
  }

  @GetMapping("/parts/{partId}/prints")
  List<PartPrintAttributeDto> partPrints(@PathVariable("partId") long partId) {
    getPart(partId);
    return printSpecsForPart(partId);
  }

  @PostMapping("/parts/{partId}/prints")
  @ResponseStatus(HttpStatus.CREATED)
  PartPrintAttributeDto createPartPrint(
      @PathVariable("partId") long partId, @RequestBody PartPrintAttributeInput input) {
    getPart(partId);
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_part_print_specs
                    (part_id, print_spec_text, front_color, back_color, sort_order, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, partId);
          statement.setString(2, requiredValue(input.printSpecText(), "printSpecText"));
          statement.setString(3, blankToNull(input.frontColor()));
          statement.setString(4, blankToNull(input.backColor()));
          statement.setInt(5, input.sortOrder() == null ? nextPartChildSort("platform_part_print_specs", partId) : input.sortOrder());
          statement.setString(6, defaultValue(input.status(), "ACTIVE"));
          statement.setString(7, blankToNull(input.remark()));
          return statement;
        },
        keyHolder);
    return getPartPrintAttribute(keyHolder.getKey().longValue());
  }

  @PatchMapping("/part-prints/{partPrintSpecId}")
  PartPrintAttributeDto updatePartPrint(
      @PathVariable("partPrintSpecId") long partPrintSpecId, @RequestBody PartPrintAttributeInput input) {
    PartPrintAttributeDto current = getPartPrintAttribute(partPrintSpecId);
    jdbcTemplate.update(
        """
        update platform_part_print_specs
        set print_spec_text = ?, front_color = ?, back_color = ?, sort_order = ?, status = ?, remark = ?
        where part_print_spec_id = ?
        """,
        defaultValue(input.printSpecText(), current.printSpecText()),
        input.frontColor() == null ? current.frontColor() : blankToNull(input.frontColor()),
        input.backColor() == null ? current.backColor() : blankToNull(input.backColor()),
        input.sortOrder() == null ? current.sortOrder() : input.sortOrder(),
        defaultValue(input.status(), current.status()),
        input.remark() == null ? current.remark() : blankToNull(input.remark()),
        partPrintSpecId);
    return getPartPrintAttribute(partPrintSpecId);
  }

  @DeleteMapping("/part-prints/{partPrintSpecId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deletePartPrint(@PathVariable("partPrintSpecId") long partPrintSpecId) {
    getPartPrintAttribute(partPrintSpecId);
    jdbcTemplate.update("delete from platform_part_print_specs where part_print_spec_id = ?", partPrintSpecId);
  }

  @GetMapping("/parts/{partId}/processes")
  List<PartProcessAttributeDto> partProcesses(@PathVariable("partId") long partId) {
    getPart(partId);
    return processesForPart(partId);
  }

  @PostMapping("/parts/{partId}/processes")
  @ResponseStatus(HttpStatus.CREATED)
  PartProcessAttributeDto createPartProcess(
      @PathVariable("partId") long partId, @RequestBody PartProcessAttributeInput input) {
    getPart(partId);
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_part_processes
                    (part_id, process_name, process_category, unit, unit_price, sort_order, status, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, partId);
          statement.setString(2, requiredValue(input.processName(), "processName"));
          statement.setString(3, blankToNull(input.processCategory()));
          statement.setString(4, blankToNull(input.unit()));
          statement.setBigDecimal(5, input.unitPrice() == null ? null : roundYen(input.unitPrice()));
          statement.setInt(6, input.sortOrder() == null ? nextPartChildSort("platform_part_processes", partId) : input.sortOrder());
          statement.setString(7, defaultValue(input.status(), "ACTIVE"));
          statement.setString(8, blankToNull(input.remark()));
          return statement;
        },
        keyHolder);
    return getPartProcessAttribute(keyHolder.getKey().longValue());
  }

  @PatchMapping("/part-processes/{partProcessId}")
  PartProcessAttributeDto updatePartProcess(
      @PathVariable("partProcessId") long partProcessId, @RequestBody PartProcessAttributeInput input) {
    PartProcessAttributeDto current = getPartProcessAttribute(partProcessId);
    jdbcTemplate.update(
        """
        update platform_part_processes
        set process_name = ?, process_category = ?, unit = ?, unit_price = ?, sort_order = ?, status = ?, remark = ?
        where part_process_id = ?
        """,
        defaultValue(input.processName(), current.processName()),
        input.processCategory() == null ? current.processCategory() : blankToNull(input.processCategory()),
        input.unit() == null ? current.unit() : blankToNull(input.unit()),
        input.unitPrice() == null ? current.unitPrice() : roundYen(input.unitPrice()),
        input.sortOrder() == null ? current.sortOrder() : input.sortOrder(),
        defaultValue(input.status(), current.status()),
        input.remark() == null ? current.remark() : blankToNull(input.remark()),
        partProcessId);
    return getPartProcessAttribute(partProcessId);
  }

  @DeleteMapping("/part-processes/{partProcessId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deletePartProcess(@PathVariable("partProcessId") long partProcessId) {
    getPartProcessAttribute(partProcessId);
    jdbcTemplate.update("delete from platform_part_processes where part_process_id = ?", partProcessId);
  }

  @GetMapping("/parts/{partId}/factory-capabilities")
  List<PartFactoryCapabilityDto> partFactoryCapabilities(@PathVariable("partId") long partId) {
    getPart(partId);
    return processorOptionsForPart(partId);
  }

  @PostMapping("/parts/{partId}/factory-capabilities")
  @ResponseStatus(HttpStatus.CREATED)
  PartFactoryCapabilityDto createPartFactoryCapability(
      @PathVariable("partId") long partId, @RequestBody PartFactoryCapabilityInput input) {
    getPart(partId);
    if (input.factoryId() == null) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "工場を選択してください。");
    }
    getFactory(input.factoryId());
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into platform_part_factory_capabilities
                    (part_id, factory_id, process_name, sort_order, status, remark)
                  values (?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, partId);
          statement.setLong(2, input.factoryId());
          statement.setString(3, blankToNull(input.processName()));
          statement.setInt(4, input.sortOrder() == null ? nextPartChildSort("platform_part_factory_capabilities", partId) : input.sortOrder());
          statement.setString(5, defaultValue(input.status(), "ACTIVE"));
          statement.setString(6, blankToNull(input.remark()));
          return statement;
        },
        keyHolder);
    return getPartFactoryCapability(keyHolder.getKey().longValue());
  }

  @DeleteMapping("/part-factory-capabilities/{partFactoryCapabilityId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deletePartFactoryCapability(@PathVariable("partFactoryCapabilityId") long partFactoryCapabilityId) {
    getPartFactoryCapability(partFactoryCapabilityId);
    jdbcTemplate.update(
        "delete from platform_part_factory_capabilities where part_factory_capability_id = ?",
        partFactoryCapabilityId);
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
          statement.setBigDecimal(12, input.defaultUnitPrice() == null ? null : roundYen(input.defaultUnitPrice()));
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

  private CustomerDto getCustomer(long id) {
    CustomerDto customer =
        jdbcTemplate.queryForObject(
            """
            select c.customer_id, c.customer_code, c.customer_name, c.customer_short_name,
                   c.status, c.remark, b.payment_terms, b.payment_type
            from platform_customers c
            left join platform_customer_billing_settings b on b.customer_id = c.customer_id
            where c.customer_id = ?
            """,
            this::customer,
            id);
    return customer.withDefaults(defaultCustomerContact(id), defaultCustomerAddress(id));
  }

  private CustomerDeliveryRequirementDto getCustomerDeliveryRequirement(long id) {
    CustomerDeliveryRequirementDto requirement =
        jdbcTemplate.queryForObject(
            """
            select customer_delivery_requirement_id, customer_id, requirement_type, title,
                   description, status, sort_order
            from customer_delivery_requirements
            where customer_delivery_requirement_id = ?
            """,
            this::customerDeliveryRequirement,
            id);
    return new CustomerDeliveryRequirementDto(
        requirement.requirementId(),
        requirement.customerId(),
        requirement.requirementType(),
        requirement.title(),
        requirement.description(),
        requirement.status(),
        requirement.sortOrder(),
        businessFiles("customer_delivery_requirement", String.valueOf(requirement.requirementId())));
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

  private SpecTemplateDto getSpecTemplate(long id) {
    return jdbcTemplate.queryForObject(
        specTemplateSelect() + " where t.spec_template_id = ?",
        this::specTemplate,
        id);
  }

  private String specTemplateSelect() {
    return """
        select t.spec_template_id, t.template_code, t.template_name,
               t.customer_id, c.customer_name,
               t.product_id, p.product_code, p.product_name, p.product_category,
               t.cost_grid_template_version_id, g.template_name as cost_grid_template_name,
               t.size_spec, t.material, t.print_method, t.packing_method, t.supplied_materials,
               t.manufacturing_notes, t.final_spec_note, t.label_title, t.production_note,
               t.delivery_note, t.delivery_address_text, t.delivery_note_type,
               t.custom_carton_label_required, t.packing_instruction, t.type_detail_text,
               t.status, t.sort_order
        from platform_spec_templates t
        join platform_customers c on c.customer_id = t.customer_id
        join platform_products p on p.product_id = t.product_id
        left join quote_cost_grid_template_versions g
          on g.template_version_id = t.cost_grid_template_version_id
        """;
  }

  private LabelTemplateDto getLabelTemplate(long id) {
    return jdbcTemplate.queryForObject(
        labelTemplateSelect() + " where t.label_template_id = ?",
        this::labelTemplate,
        id);
  }

  private String labelTemplateSelect() {
    return """
        select t.label_template_id, t.template_code, t.template_name, t.label_purpose,
               t.status, t.sort_order, t.remark
        from platform_label_templates t
        """;
  }

  private CustomerAddressDto getCustomerAddress(long id) {
    return jdbcTemplate.queryForObject(
        """
        select customer_address_id, customer_id, address_code, address_name, recipient_department,
               recipient_name, postal_code, address, phone, is_default_delivery, status, remark
        from platform_customer_addresses
        where customer_address_id = ?
        """,
        this::customerAddress,
        id);
  }

  private FactoryDto getFactory(long id) {
    return jdbcTemplate.queryForObject(
        """
        select factory_id, factory_code, factory_name, factory_type, sort_order, contact_name, postal_code, phone, email,
               address, notification_method, fax_required, system_notification_supported,
               overseas_import_cost_required, status
        from platform_factories where factory_id = ?
        """,
        this::factory,
        id);
  }

  private PartMaterialAttributeDto getPartMaterialAttribute(long id) {
    return jdbcTemplate.queryForObject(
        """
        select part_material_id, part_id, material_name, material_spec, unit, unit_price,
               sort_order, status, remark
        from platform_part_materials
        where part_material_id = ?
        """,
        this::partMaterialAttribute,
        id);
  }

  private PartSizeAttributeDto getPartSizeAttribute(long id) {
    return jdbcTemplate.queryForObject(
        """
        select part_size_option_id, part_id, size_text, vertical_mm, horizontal_mm, height_mm,
               unit, sort_order, status, remark
        from platform_part_size_options
        where part_size_option_id = ?
        """,
        this::partSizeAttribute,
        id);
  }

  private PartPrintAttributeDto getPartPrintAttribute(long id) {
    return jdbcTemplate.queryForObject(
        """
        select part_print_spec_id, part_id, print_spec_text, front_color, back_color,
               sort_order, status, remark
        from platform_part_print_specs
        where part_print_spec_id = ?
        """,
        this::partPrintAttribute,
        id);
  }

  private PartProcessAttributeDto getPartProcessAttribute(long id) {
    return jdbcTemplate.queryForObject(
        """
        select part_process_id, part_id, process_name, process_category, unit, unit_price,
               sort_order, status, remark
        from platform_part_processes
        where part_process_id = ?
        """,
        this::partProcessAttribute,
        id);
  }

  private PartFactoryCapabilityDto getPartFactoryCapability(long id) {
    return jdbcTemplate.queryForObject(
        """
        select x.part_factory_capability_id, x.factory_id, f.factory_name as processor_name,
               x.process_id, coalesce(x.process_name, p.process_name) as process_name,
               x.sort_order, x.status, x.remark
        from platform_part_factory_capabilities x
        join platform_factories f on f.factory_id = x.factory_id
        left join platform_processes p on p.process_id = x.process_id
        where x.part_factory_capability_id = ?
        """,
        this::partFactoryCapability,
        id);
  }

  private PartDto getPart(long id) {
    return jdbcTemplate.queryForObject(
        """
        select part_id, part_code, part_name, parent_part_id, default_unit,
               default_order_qty_formula, default_unit_price, sort_order, status, remark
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
        select process_id, process_code, process_name, process_category, default_unit, sort_order, status, remark
        from platform_processes where process_id = ?
        """,
        this::process,
        id);
  }

  private SizeOptionDto getSizeOption(long id) {
    return jdbcTemplate.queryForObject(
        """
        select size_option_id, size_code, size_text, vertical_mm, horizontal_mm, height_mm, sort_order,
               status, remark
        from platform_size_options where size_option_id = ?
        """,
        this::sizeOption,
        id);
  }

  private PrintSpecDto getPrintSpec(long id) {
    return jdbcTemplate.queryForObject(
        """
        select print_spec_id, print_spec_code, print_spec_text, front_color, back_color, sort_order,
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

  private CustomerDto customer(ResultSet rs, int rowNum) throws SQLException {
    return new CustomerDto(
        rs.getLong("customer_id"),
        rs.getString("customer_code"),
        rs.getString("customer_name"),
        rs.getString("customer_short_name"),
        rs.getString("status"),
        rs.getString("remark"),
        new CustomerBillingSettingsDto(rs.getString("payment_terms"), rs.getString("payment_type"), "ACTIVE"),
        null,
        null);
  }

  private CustomerAddressDto customerAddress(ResultSet rs, int rowNum) throws SQLException {
    return new CustomerAddressDto(
        rs.getLong("customer_address_id"),
        rs.getLong("customer_id"),
        rs.getString("address_code"),
        rs.getString("address_name"),
        rs.getString("recipient_department"),
        rs.getString("recipient_name"),
        rs.getString("postal_code"),
        rs.getString("address"),
        rs.getString("phone"),
        rs.getBoolean("is_default_delivery"),
        rs.getString("status"),
        rs.getString("remark"),
        businessFiles("customer_address", String.valueOf(rs.getLong("customer_address_id"))));
  }

  private CustomerDeliveryRequirementDto customerDeliveryRequirement(ResultSet rs, int rowNum) throws SQLException {
    return new CustomerDeliveryRequirementDto(
        rs.getLong("customer_delivery_requirement_id"),
        rs.getLong("customer_id"),
        rs.getString("requirement_type"),
        rs.getString("title"),
        rs.getString("description"),
        rs.getString("status"),
        rs.getInt("sort_order"),
        List.of());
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

  private SpecTemplateDto specTemplate(ResultSet rs, int rowNum) throws SQLException {
    return new SpecTemplateDto(
        rs.getLong("spec_template_id"),
        rs.getString("template_code"),
        rs.getString("template_name"),
        rs.getLong("customer_id"),
        rs.getString("customer_name"),
        rs.getLong("product_id"),
        rs.getString("product_code"),
        rs.getString("product_name"),
        rs.getString("product_category"),
        rs.getObject("cost_grid_template_version_id", Long.class),
        rs.getString("cost_grid_template_name"),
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
        rs.getString("type_detail_text"),
        rs.getString("status"),
        rs.getInt("sort_order"));
  }

  private LabelTemplateDto labelTemplate(ResultSet rs, int rowNum) throws SQLException {
    long labelTemplateId = rs.getLong("label_template_id");
    return new LabelTemplateDto(
        labelTemplateId,
        rs.getString("template_code"),
        rs.getString("template_name"),
        rs.getString("label_purpose"),
        rs.getString("status"),
        rs.getInt("sort_order"),
        rs.getString("remark"),
        labelTemplateFields(labelTemplateId));
  }

  private List<LabelTemplateFieldDto> labelTemplateFields(long labelTemplateId) {
    return jdbcTemplate.query(
        """
        select label_template_field_id, label_template_id, field_key, field_label,
               default_value, sort_order, status
        from platform_label_template_fields
        where label_template_id = ?
        order by sort_order, label_template_field_id
        """,
        (rs, rowNum) ->
            new LabelTemplateFieldDto(
                rs.getLong("label_template_field_id"),
                rs.getLong("label_template_id"),
                rs.getString("field_key"),
                rs.getString("field_label"),
                rs.getString("default_value"),
                rs.getInt("sort_order"),
                rs.getString("status")),
        labelTemplateId);
  }

  private FactoryDto factory(ResultSet rs, int rowNum) throws SQLException {
    return new FactoryDto(
        rs.getLong("factory_id"),
        rs.getString("factory_code"),
        rs.getString("factory_name"),
        rs.getString("factory_type"),
        rs.getInt("sort_order"),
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
        rs.getString("default_unit"),
        rs.getString("default_order_qty_formula"),
        rs.getBigDecimal("default_unit_price"),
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
        rs.getInt("sort_order"),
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
        rs.getInt("sort_order"),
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
        rs.getInt("sort_order"),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private PartMaterialAttributeDto partMaterialAttribute(ResultSet rs, int rowNum) throws SQLException {
    return new PartMaterialAttributeDto(
        rs.getLong("part_material_id"),
        rs.getLong("part_id"),
        rs.getString("material_name"),
        rs.getString("material_spec"),
        rs.getString("unit"),
        rs.getBigDecimal("unit_price"),
        rs.getInt("sort_order"),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private PartSizeAttributeDto partSizeAttribute(ResultSet rs, int rowNum) throws SQLException {
    return new PartSizeAttributeDto(
        rs.getLong("part_size_option_id"),
        rs.getLong("part_id"),
        rs.getString("size_text"),
        rs.getBigDecimal("vertical_mm"),
        rs.getBigDecimal("horizontal_mm"),
        rs.getBigDecimal("height_mm"),
        rs.getString("unit"),
        rs.getInt("sort_order"),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private PartPrintAttributeDto partPrintAttribute(ResultSet rs, int rowNum) throws SQLException {
    return new PartPrintAttributeDto(
        rs.getLong("part_print_spec_id"),
        rs.getLong("part_id"),
        rs.getString("print_spec_text"),
        rs.getString("front_color"),
        rs.getString("back_color"),
        rs.getInt("sort_order"),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private PartProcessAttributeDto partProcessAttribute(ResultSet rs, int rowNum) throws SQLException {
    return new PartProcessAttributeDto(
        rs.getLong("part_process_id"),
        rs.getLong("part_id"),
        rs.getString("process_name"),
        rs.getString("process_category"),
        rs.getString("unit"),
        rs.getBigDecimal("unit_price"),
        rs.getInt("sort_order"),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private PartFactoryCapabilityDto partFactoryCapability(ResultSet rs, int rowNum) throws SQLException {
    return new PartFactoryCapabilityDto(
        rs.getLong("part_factory_capability_id"),
        rs.getLong("factory_id"),
        rs.getString("processor_name"),
        rs.getObject("process_id", Long.class),
        rs.getString("process_name"),
        rs.getInt("sort_order"),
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

  private CustomerContactDto getCustomerContact(long id) {
    return jdbcTemplate.queryForObject(
        """
        select c.contact_id, c.customer_id, p.customer_name, c.contact_name, c.department,
               c.position_name, c.email, c.phone, c.is_default_contact, c.remark, c.status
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
        rs.getBoolean("is_default_contact"),
        rs.getString("remark"),
        rs.getString("status"));
  }

  private List<SizeOptionDto> sizeOptionsFor(long optionId) {
    return jdbcTemplate.query(
        """
        select s.size_option_id, s.size_code, s.size_text, s.vertical_mm, s.horizontal_mm, s.height_mm, s.sort_order,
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
        select p.print_spec_id, p.print_spec_code, p.print_spec_text, p.front_color, p.back_color, p.sort_order,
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
        select p.process_id, p.process_code, p.process_name, p.process_category, p.default_unit, p.sort_order,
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
               o.default_unit as unit, 'JPY' as currency, o.default_unit_price as unit_price,
               x.is_default, x.status, x.remark
        from platform_part_material_processors x
        join platform_part_material_options o on o.option_id = x.option_id
        join platform_factories f on f.factory_id = x.processor_id
        where x.option_id = ?
        order by x.is_default desc, x.sort_order, f.factory_name
        """,
        (rs, rowNum) ->
            new PartMaterialProcessorOptionDto(
                rs.getLong("option_processor_id"),
                rs.getLong("processor_id"),
                rs.getString("processor_name"),
                rs.getString("unit"),
                rs.getString("currency"),
                rs.getBigDecimal("unit_price"),
                rs.getBoolean("is_default"),
                rs.getString("status"),
                rs.getString("remark"),
                List.of()),
        optionId);
  }

  private PartSourceOptionDto partSourceOption(PartDto part) {
    List<PartMaterialAttributeDto> materialOptions = materialsForPart(part.partId());
    List<PartSizeAttributeDto> sizeOptions = sizeOptionsForPart(part.partId());
    List<PartPrintAttributeDto> printOptions = printSpecsForPart(part.partId());
    List<PartProcessAttributeDto> processOptions = processesForPart(part.partId());
    List<PartFactoryCapabilityDto> processorOptions = processorOptionsForPart(part.partId());
    PartMaterialAttributeDto defaultMaterial = materialOptions.isEmpty() ? null : materialOptions.get(0);
    PartSizeAttributeDto defaultSize = sizeOptions.isEmpty() ? null : sizeOptions.get(0);
    PartPrintAttributeDto defaultPrint = printOptions.isEmpty() ? null : printOptions.get(0);
    PartFactoryCapabilityDto defaultProcessor = processorOptions.isEmpty() ? null : processorOptions.get(0);
    return new PartSourceOptionDto(
        part.partId(),
        part.partCode(),
        part.partName(),
        part.parentPartId(),
        defaultMaterial == null ? null : defaultMaterial.partMaterialId(),
        defaultMaterial == null ? null : defaultMaterial.materialName(),
        defaultSize == null ? null : defaultSize.partSizeOptionId(),
        defaultSize == null ? null : defaultSize.sizeText(),
        defaultPrint == null ? null : defaultPrint.partPrintSpecId(),
        defaultPrint == null ? null : defaultPrint.printSpecText(),
        defaultProcessor == null ? null : defaultProcessor.processorName(),
        part.defaultUnit(),
        part.defaultOrderQtyFormula(),
        part.defaultUnitPrice(),
        part.status(),
        part.remark(),
        materialOptions,
        sizeOptions,
        printOptions,
        processOptions,
        processorOptions);
  }

  private List<PartMaterialAttributeDto> materialsForPart(long partId) {
    return jdbcTemplate.query(
        """
        select part_material_id, part_id, material_name, material_spec, unit, unit_price,
               sort_order, status, remark
        from platform_part_materials x
        where x.part_id = ? and x.status = 'ACTIVE'
        order by x.sort_order, x.part_material_id
        """,
        this::partMaterialAttribute,
        partId);
  }

  private List<PartSizeAttributeDto> sizeOptionsForPart(long partId) {
    return jdbcTemplate.query(
        """
        select part_size_option_id, part_id, size_text, vertical_mm, horizontal_mm, height_mm,
               unit, sort_order, status, remark
        from platform_part_size_options x
        where x.part_id = ? and x.status = 'ACTIVE'
        order by x.sort_order, x.part_size_option_id
        """,
        this::partSizeAttribute,
        partId);
  }

  private List<PartPrintAttributeDto> printSpecsForPart(long partId) {
    return jdbcTemplate.query(
        """
        select part_print_spec_id, part_id, print_spec_text, front_color, back_color,
               sort_order, status, remark
        from platform_part_print_specs x
        where x.part_id = ? and x.status = 'ACTIVE'
        order by x.sort_order, x.part_print_spec_id
        """,
        this::partPrintAttribute,
        partId);
  }

  private List<PartProcessAttributeDto> processesForPart(long partId) {
    return jdbcTemplate.query(
        """
        select part_process_id, part_id, process_name, process_category, unit, unit_price,
               sort_order, status, remark
        from platform_part_processes x
        where x.part_id = ? and x.status = 'ACTIVE'
        order by x.sort_order, x.part_process_id
        """,
        this::partProcessAttribute,
        partId);
  }

  private List<PartFactoryCapabilityDto> processorOptionsForPart(long partId) {
    return jdbcTemplate.query(
        """
        select x.part_factory_capability_id, x.factory_id, f.factory_name as processor_name,
               x.process_id, coalesce(x.process_name, p.process_name) as process_name,
               x.sort_order, x.status, x.remark
        from platform_part_factory_capabilities x
        join platform_factories f on f.factory_id = x.factory_id
        left join platform_processes p on p.process_id = x.process_id
        where x.part_id = ? and x.status = 'ACTIVE' and f.status = 'ACTIVE'
        order by x.sort_order, x.part_factory_capability_id
        """,
        (rs, rowNum) ->
            new PartFactoryCapabilityDto(
                rs.getLong("part_factory_capability_id"),
                rs.getLong("factory_id"),
                rs.getString("processor_name"),
                rs.getObject("process_id", Long.class),
                rs.getString("process_name"),
                rs.getInt("sort_order"),
                rs.getString("status"),
                rs.getString("remark")),
        partId);
  }

  private void replacePartLinks(long partId, String tableName, String columnName, List<Long> ids) {
    jdbcTemplate.update("delete from " + tableName + " where part_id = ?", partId);
    if (ids == null) {
      return;
    }
    int sort = 10;
    for (Long id : ids) {
      if (id == null) {
        continue;
      }
      jdbcTemplate.update(
          "insert into " + tableName + " (part_id, " + columnName + ", sort_order, status) values (?, ?, ?, 'ACTIVE')",
          partId,
          id,
          sort);
      sort += 10;
    }
  }

  private void replaceLabelTemplateFields(long labelTemplateId, List<LabelTemplateFieldInput> fields) {
    if (fields == null || fields.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ラベルテンプレート行を1件以上設定してください。");
    }
    jdbcTemplate.update("delete from platform_label_template_fields where label_template_id = ?", labelTemplateId);
    int index = 0;
    int nextSort = 10;
    for (LabelTemplateFieldInput field : fields) {
      if (field == null) {
        continue;
      }
      int sortOrder = field.sortOrder() == null ? nextSort : field.sortOrder();
      jdbcTemplate.update(
          """
          insert into platform_label_template_fields
            (label_template_id, field_key, field_label, default_value, sort_order, status)
          values (?, ?, ?, ?, ?, ?)
          """,
          labelTemplateId,
          requiredValue(field.fieldKey(), "fieldKey"),
          requiredValue(field.fieldLabel(), "fieldLabel"),
          blankToNull(field.defaultValue()),
          sortOrder,
          defaultValue(field.status(), "ACTIVE"));
      index++;
      nextSort = Math.max(nextSort + 10, sortOrder + 10);
    }
    if (index == 0) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ラベルテンプレート行を1件以上設定してください。");
    }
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

  private DropdownOptionDto getDropdownOption(long id) {
    return jdbcTemplate.queryForObject(
        """
        select dropdown_option_id, category_key, main_menu_label, sub_menu_label, page_label, field_label,
               option_code, option_label, sort_order, status, remark
        from platform_dropdown_options
        where dropdown_option_id = ?
        """,
        this::dropdownOption,
        id);
  }

  private DropdownOptionDto dropdownOption(ResultSet rs, int rowNum) throws SQLException {
    return new DropdownOptionDto(
        rs.getLong("dropdown_option_id"),
        rs.getString("category_key"),
        rs.getString("main_menu_label"),
        rs.getString("sub_menu_label"),
        rs.getString("page_label"),
        rs.getString("field_label"),
        rs.getString("option_code"),
        rs.getString("option_label"),
        rs.getInt("sort_order"),
        rs.getString("status"),
        rs.getString("remark"));
  }

  private boolean dropdownOptionReferenced(String categoryKey, String optionCode) {
    return switch (categoryKey) {
      case "common.status" -> true;
      case "factory.type" -> countReferences("platform_factories", "factory_type", optionCode) > 0;
      case "notification.method" -> countReferences("platform_factories", "notification_method", optionCode) > 0;
      case "production.route" -> countReferences("platform_products", "default_production_route", optionCode) > 0;
      case "quote.feedback_decision" -> countReferences("quote_customer_feedback", "decision", optionCode) > 0;
      case "sales.group" -> countReferences("platform_users", "sales_group", optionCode) > 0;
      case "template.sheet_role" -> countReferences("quote_cost_grid_template_sheets", "sheet_role", optionCode) > 0;
      case "template.value_type" -> countReferences("quote_cost_grid_template_columns", "value_type", optionCode) > 0
          || countReferences("quote_cost_grid_template_cells", "value_type", optionCode) > 0
          || countReferences("quote_cost_grid_template_output_mappings", "value_type", optionCode) > 0;
      case "template.visibility" -> countReferences("quote_cost_grid_template_versions", "visibility", optionCode) > 0;
      case "template.column_source" -> countReferences("quote_cost_grid_template_columns", "source_type", optionCode) > 0;
      default -> false;
    };
  }

  private long countReferences(String tableName, String columnName, String value) {
    Long count =
        jdbcTemplate.queryForObject(
            "select count(*) from " + tableName + " where " + columnName + " = ?",
            Long.class,
            value);
    return count == null ? 0 : count;
  }

  private long countReferences(String tableName, String columnName, long value) {
    Long count =
        jdbcTemplate.queryForObject(
            "select count(*) from " + tableName + " where " + columnName + " = ?",
            Long.class,
            value);
    return count == null ? 0 : count;
  }

  private long count(String sql, Object... args) {
    Long count = jdbcTemplate.queryForObject(sql, Long.class, args);
    return count == null ? 0 : count;
  }

  private int nextDropdownSort(String categoryKey) {
    Integer next =
        jdbcTemplate.queryForObject(
            "select coalesce(max(sort_order), 0) + 10 from platform_dropdown_options where category_key = ?",
            Integer.class,
            categoryKey);
    return next == null ? 10 : next;
  }

  private int nextTableSort(String tableName, String groupColumn, String groupValue) {
    Integer next =
        groupColumn == null
            ? jdbcTemplate.queryForObject(
                "select coalesce(max(sort_order), 0) + 10 from " + tableName,
                Integer.class)
            : jdbcTemplate.queryForObject(
                "select coalesce(max(sort_order), 0) + 10 from " + tableName + " where " + groupColumn + " = ?",
                Integer.class,
                groupValue);
    return next == null ? 10 : next;
  }

  private int nextPartChildSort(String tableName, long partId) {
    Integer next =
        jdbcTemplate.queryForObject(
            "select coalesce(max(sort_order), 0) + 10 from " + tableName + " where part_id = ?",
            Integer.class,
            partId);
    return next == null ? 10 : next;
  }

  private PartMaterialIds partMaterialIds(Long optionId) {
    if (optionId == null) {
      return null;
    }
    return jdbcTemplate.queryForObject(
        """
        select part_id, material_id
        from platform_part_material_options
        where option_id = ?
        """,
        (rs, rowNum) -> new PartMaterialIds(rs.getLong("part_id"), rs.getLong("material_id")),
        optionId);
  }

  private static BigDecimal roundYen(BigDecimal value) {
    return (value == null ? BigDecimal.ZERO : value).setScale(0, java.math.RoundingMode.HALF_UP);
  }

  private static String requiredValue(String value, String fieldName) {
    if (value == null || value.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, fieldName + "を入力してください。");
    }
    return value.trim();
  }

  private String defaultDropdownCode(String value) {
    return defaultNo(value, "OPT");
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

  private int nextCustomerRequirementSort(long customerId) {
    Integer next =
        jdbcTemplate.queryForObject(
            "select coalesce(max(sort_order), 0) + 10 from customer_delivery_requirements where customer_id = ?",
            Integer.class,
            customerId);
    return next == null ? 10 : next;
  }

  private void validateCustomerCreateInput(CustomerInput input) {
    requiredValue(input.customerName(), "customerName");
    if (input.contacts() == null || input.contacts().isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "顧客担当を入力してください。");
    }
    if (input.addresses() == null || input.addresses().isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "納品先住所を入力してください。");
    }
  }

  private String uniqueCustomerCode(String customerCode, Long currentCustomerId) {
    String code = requiredValue(customerCode, "customerCode");
    Integer count =
        currentCustomerId == null
            ? jdbcTemplate.queryForObject(
                "select count(*) from platform_customers where customer_code = ?",
                Integer.class,
                code)
            : jdbcTemplate.queryForObject(
                "select count(*) from platform_customers where customer_code = ? and customer_id <> ?",
                Integer.class,
                code,
                currentCustomerId);
    if (count != null && count > 0) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "顧客コードは既に登録されています。");
    }
    return code;
  }

  private void upsertCustomerBilling(long customerId, CustomerBillingSettingsInput input) {
    String paymentTerms = input == null ? null : blankToNull(input.paymentTerms());
    String paymentType = input == null ? null : defaultValue(input.paymentType(), "掛け");
    jdbcTemplate.update(
        """
        insert into platform_customer_billing_settings
          (customer_id, payment_terms, payment_type, status)
        values (?, ?, ?, 'ACTIVE')
        on duplicate key update
          payment_terms = values(payment_terms),
          payment_type = values(payment_type),
          status = 'ACTIVE',
          updated_at = current_timestamp
        """,
        customerId,
        paymentTerms,
        paymentType);
  }

  private void insertInitialCustomerContacts(long customerId, List<CustomerContactInput> contacts) {
    for (int i = 0; i < contacts.size(); i++) {
      CustomerContactInput contact = contacts.get(i);
      CustomerContactInput normalized =
          new CustomerContactInput(
              customerId,
              contact.contactName(),
              contact.department(),
              contact.positionName(),
              contact.email(),
              contact.phone(),
              i == 0 || Boolean.TRUE.equals(contact.isDefaultContact()),
              contact.remark(),
              contact.status());
      createCustomerContact(normalized);
    }
  }

  private void insertInitialCustomerAddresses(long customerId, List<CustomerAddressInput> addresses) {
    for (int i = 0; i < addresses.size(); i++) {
      CustomerAddressInput address = addresses.get(i);
      CustomerAddressInput normalized =
          new CustomerAddressInput(
              address.addressCode(),
              address.addressName(),
              address.recipientDepartment(),
              address.recipientName(),
              address.postalCode(),
              address.address(),
              address.phone(),
              i == 0 || Boolean.TRUE.equals(address.isDefaultDelivery()),
              address.status(),
              address.remark());
      createCustomerAddress(customerId, normalized);
    }
  }

  private CustomerContactDto defaultCustomerContact(long customerId) {
    List<CustomerContactDto> contacts =
        jdbcTemplate.query(
            """
            select c.contact_id, c.customer_id, p.customer_name, c.contact_name, c.department,
                   c.position_name, c.email, c.phone, c.is_default_contact, c.remark, c.status
            from platform_customer_contacts c
            join platform_customers p on p.customer_id = c.customer_id
            where c.customer_id = ? and c.status = 'ACTIVE'
            order by c.is_default_contact desc, c.contact_id
            limit 1
            """,
            this::customerContact,
            customerId);
    return contacts.isEmpty() ? null : contacts.get(0);
  }

  private CustomerAddressDto defaultCustomerAddress(long customerId) {
    List<CustomerAddressDto> addresses =
        jdbcTemplate.query(
            """
            select customer_address_id, customer_id, address_code, address_name, recipient_department,
                   recipient_name, postal_code, address, phone, is_default_delivery, status, remark
            from platform_customer_addresses
            where customer_id = ? and status = 'ACTIVE'
            order by is_default_delivery desc, customer_address_id
            limit 1
            """,
            this::customerAddress,
            customerId);
    return addresses.isEmpty() ? null : addresses.get(0);
  }

  private boolean productReferenced(ProductDto product) {
    List<String> names =
        java.util.stream.Stream.of(product.productCode(), product.productName(), product.itemName1(), product.itemName2())
            .filter(value -> value != null && !value.isBlank())
            .distinct()
            .toList();
    if (names.isEmpty()) {
      return false;
    }
    String placeholders = String.join(",", java.util.Collections.nCopies(names.size(), "?"));
    Object[] args = names.toArray();
    return count("select count(*) from core_cases where product_name in (" + placeholders + ")", args) > 0
        || count("select count(*) from quote_instructions where product_name in (" + placeholders + ")", args) > 0
        || count("select count(*) from production_proof_requests where product_name in (" + placeholders + ")", args) > 0;
  }

  private boolean partReferenced(long partId) {
    return countReferences("platform_parts", "parent_part_id", partId) > 0
        || countReferences("quote_cost_sheet_rows", "part_id", partId) > 0
        || countReferences("quote_cost_grid_workbook_cells", "part_id", partId) > 0;
  }

  private boolean materialReferenced(long materialId) {
    return countReferences("platform_materials", "parent_material_id", materialId) > 0
        || countReferences("platform_part_materials", "material_id", materialId) > 0
        || countReferences("quote_cost_sheet_rows", "material_id", materialId) > 0
        || countReferences("quote_cost_grid_workbook_cells", "material_id", materialId) > 0;
  }

  private static String defaultValue(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value.trim();
  }

  private static String blankToNull(String value) {
    return value == null || value.isBlank() ? null : value.trim();
  }

  private static String patchValue(String value, String currentValue) {
    return value == null ? currentValue : blankToNull(value);
  }

  record CustomerInput(
      String customerCode,
      String customerName,
      String customerShortName,
      String status,
      String remark,
      CustomerBillingSettingsInput billing,
      List<CustomerContactInput> contacts,
      List<CustomerAddressInput> addresses) {}

  record CustomerBillingSettingsInput(String paymentTerms, String paymentType) {}

  record CustomerAddressInput(
      String addressCode,
      String addressName,
      String recipientDepartment,
      String recipientName,
      String postalCode,
      String address,
      String phone,
      Boolean isDefaultDelivery,
      String status,
      String remark) {}

  record DropdownOptionInput(
      String categoryKey,
      String mainMenuLabel,
      String subMenuLabel,
      String pageLabel,
      String fieldLabel,
      String optionCode,
      String optionLabel,
      Integer sortOrder,
      String status,
      String remark) {}

  record CustomerContactInput(
      long customerId,
      String contactName,
      String department,
      String positionName,
      String email,
      String phone,
      Boolean isDefaultContact,
      String remark,
      String status) {}

  record CustomerDeliveryRequirementInput(
      String requirementType,
      String title,
      String description,
      String status,
      Integer sortOrder) {}

  record ProductTypeInput(String productTypeName, String status) {}

  record PartInput(
      String partCode,
      String partName,
      Long parentPartId,
      String defaultUnit,
      String defaultOrderQtyFormula,
      BigDecimal defaultUnitPrice,
      Integer sortOrder,
      String status,
      String remark) {}

  record PartConfigurationInput(
      List<Long> materialIds,
      List<Long> sizeOptionIds,
      List<Long> printSpecIds,
      List<Long> processIds,
      List<PartFactoryCapabilityInput> factoryCapabilities) {}

  record PartFactoryCapabilityInput(
      Long factoryId,
      Long processId,
      String processName,
      Integer sortOrder,
      String status,
      String remark) {}

  record PartMaterialAttributeInput(
      String materialName,
      String materialSpec,
      String unit,
      BigDecimal unitPrice,
      Integer sortOrder,
      String status,
      String remark) {}

  record PartSizeAttributeInput(
      String sizeText,
      BigDecimal verticalMm,
      BigDecimal horizontalMm,
      BigDecimal heightMm,
      String unit,
      Integer sortOrder,
      String status,
      String remark) {}

  record PartPrintAttributeInput(
      String printSpecText,
      String frontColor,
      String backColor,
      Integer sortOrder,
      String status,
      String remark) {}

  record PartProcessAttributeInput(
      String processName,
      String processCategory,
      String unit,
      BigDecimal unitPrice,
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
      Integer sortOrder,
      String status,
      String remark) {}

  record SizeOptionInput(
      String sizeCode,
      String sizeText,
      BigDecimal verticalMm,
      BigDecimal horizontalMm,
      BigDecimal heightMm,
      Integer sortOrder,
      String status,
      String remark) {}

  record PrintSpecInput(
      String printSpecCode,
      String printSpecText,
      String frontColor,
      String backColor,
      Integer sortOrder,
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

  record SpecTemplateInput(
      String templateCode,
      String templateName,
      Long customerId,
      Long productId,
      Long costGridTemplateVersionId,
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
      Boolean customCartonLabelRequired,
      String packingInstruction,
      String typeDetailText,
      String status,
      Integer sortOrder) {}

  record LabelTemplateInput(
      String templateCode,
      String templateName,
      String labelPurpose,
      String status,
      Integer sortOrder,
      String remark,
      List<LabelTemplateFieldInput> fields) {}

  record LabelTemplateFieldInput(
      String fieldKey,
      String fieldLabel,
      String defaultValue,
      Integer sortOrder,
      String status) {}

  record FactoryInput(
      String factoryCode,
      String factoryName,
      String factoryType,
      Integer sortOrder,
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
      String customerCode,
      String customerName,
      String customerShortName,
      String status,
      String remark,
      CustomerBillingSettingsDto billing,
      CustomerContactDto defaultContact,
      CustomerAddressDto defaultAddress) {
    CustomerDto withDefaults(CustomerContactDto contact, CustomerAddressDto address) {
      return new CustomerDto(
          customerId,
          customerCode,
          customerName,
          customerShortName,
          status,
          remark,
          billing,
          contact,
          address);
    }
  }

  record CustomerBillingSettingsDto(String paymentTerms, String paymentType, String status) {}

  record CustomerDeliveryRequirementDto(
      long requirementId,
      long customerId,
      String requirementType,
      String title,
      String description,
      String status,
      int sortOrder,
      List<BusinessFileDto> materials) {}

  record CustomerAddressDto(
      long addressId,
      long customerId,
      String addressCode,
      String addressName,
      String recipientDepartment,
      String recipientName,
      String postalCode,
      String address,
      String phone,
      boolean isDefaultDelivery,
      String status,
      String remark,
      List<BusinessFileDto> files) {}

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

  record SpecTemplateDto(
      long specTemplateId,
      String templateCode,
      String templateName,
      long customerId,
      String customerName,
      long productId,
      String productCode,
      String productName,
      String productCategory,
      Long costGridTemplateVersionId,
      String costGridTemplateName,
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
      String typeDetailText,
      String status,
      int sortOrder) {}

  record LabelTemplateDto(
      long labelTemplateId,
      String templateCode,
      String templateName,
      String labelPurpose,
      String status,
      int sortOrder,
      String remark,
      List<LabelTemplateFieldDto> fields) {}

  record LabelTemplateFieldDto(
      long labelTemplateFieldId,
      long labelTemplateId,
      String fieldKey,
      String fieldLabel,
      String defaultValue,
      int sortOrder,
      String status) {}

  record DropdownOptionDto(
      long dropdownOptionId,
      String categoryKey,
      String mainMenuLabel,
      String subMenuLabel,
      String pageLabel,
      String fieldLabel,
      String optionCode,
      String optionLabel,
      int sortOrder,
      String status,
      String remark) {}

  record FactoryDto(
      long factoryId,
      String factoryCode,
      String factoryName,
      String factoryType,
      int sortOrder,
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
      String defaultUnit,
      String defaultOrderQtyFormula,
      BigDecimal defaultUnitPrice,
      int sortOrder,
      String status,
      String remark) {}

  record PartSourceOptionDto(
      long partId,
      String partCode,
      String partName,
      Long parentPartId,
      Long defaultMaterialId,
      String defaultMaterialName,
      Long defaultSizeOptionId,
      String defaultSizeText,
      Long defaultPrintSpecId,
      String defaultPrintSpecText,
      String defaultProcessorName,
      String defaultUnit,
      String defaultOrderQtyFormula,
      BigDecimal defaultUnitPrice,
      String status,
      String remark,
      List<PartMaterialAttributeDto> materialOptions,
      List<PartSizeAttributeDto> sizeOptions,
      List<PartPrintAttributeDto> printOptions,
      List<PartProcessAttributeDto> processOptions,
      List<PartFactoryCapabilityDto> processorOptions) {}

  record PartFactoryCapabilityDto(
      long partFactoryCapabilityId,
      long processorId,
      String processorName,
      Long processId,
      String processName,
      int sortOrder,
      String status,
      String remark) {}

  record PartMaterialAttributeDto(
      long partMaterialId,
      long partId,
      String materialName,
      String materialSpec,
      String unit,
      BigDecimal unitPrice,
      int sortOrder,
      String status,
      String remark) {}

  record PartSizeAttributeDto(
      long partSizeOptionId,
      long partId,
      String sizeText,
      BigDecimal verticalMm,
      BigDecimal horizontalMm,
      BigDecimal heightMm,
      String unit,
      int sortOrder,
      String status,
      String remark) {}

  record PartPrintAttributeDto(
      long partPrintSpecId,
      long partId,
      String printSpecText,
      String frontColor,
      String backColor,
      int sortOrder,
      String status,
      String remark) {}

  record PartProcessAttributeDto(
      long partProcessId,
      long partId,
      String processName,
      String processCategory,
      String unit,
      BigDecimal unitPrice,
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
      int sortOrder,
      String status,
      String remark) {}

  record SizeOptionDto(
      long sizeOptionId,
      String sizeCode,
      String sizeText,
      BigDecimal verticalMm,
      BigDecimal horizontalMm,
      BigDecimal heightMm,
      int sortOrder,
      String status,
      String remark) {}

  record PrintSpecDto(
      long printSpecId,
      String printSpecCode,
      String printSpecText,
      String frontColor,
      String backColor,
      int sortOrder,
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
      String unit,
      String currency,
      BigDecimal unitPrice,
      boolean isDefault,
      String status,
      String remark,
      List<PartMaterialPriceOptionDto> priceOptions) {}

  record PartMaterialPriceOptionDto(
      Long sizeOptionId,
      String sizeText,
      Long printSpecId,
      String printSpecText,
      Long processId,
      String processName,
      String unit,
      String currency,
      BigDecimal unitPrice) {}

  record CustomerContactDto(
      long contactId,
      long customerId,
      String customerName,
      String contactName,
      String department,
      String positionName,
      String email,
      String phone,
      boolean isDefaultContact,
      String remark,
      String status) {}

  record ProductTypeDto(long productTypeId, String productTypeName, String status) {}

  record PartMaterialIds(long partId, long materialId) {}
}
