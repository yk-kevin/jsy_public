package com.drcoffee.tcperp.production.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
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
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/production/v1/production-delivery-packages")
class ProductionDeliveryPackageController {
  private static final Set<String> OVERSEAS_DESTINATIONS = Set.of("IN_HOUSE_FACTORY", "SALES_OFFICE");
  private static final Set<String> OUTSOURCED_DESTINATIONS =
      Set.of("IN_HOUSE_FACTORY", "SALES_OFFICE", "FINAL_CUSTOMER");
  private static final Set<String> IN_HOUSE_DESTINATIONS = Set.of("SALES_OFFICE");

  private final JdbcTemplate jdbcTemplate;

  ProductionDeliveryPackageController(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @GetMapping("/by-case/{caseId}")
  ProductionDeliveryPackageDto byCase(@PathVariable("caseId") long caseId) {
    long packageId = currentPackageId(caseId);
    return aggregate(packageId);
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
        set production_note = ?, delivery_note = ?, delivery_address_text = ?,
            release_type = ?, contact_filled_date = ?, manufacturing_owner = ?,
            color_print_instruction = ?, contact_remark = ?, bundle_count = ?,
            carton_inner_count = ?, delivery_note_type = ?, custom_carton_label_required = ?,
            packing_instruction = ?, type_detail_text = ?
        where production_delivery_package_id = ?
        """,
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
                (package_id, address_type, recipient_company, recipient_department, recipient_name,
                 postal_code, address, phone, delivery_start_date, delivery_end_date,
                 delivery_quantity, desired_delivery_date, remark)
              values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              """,
              packageId,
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
              set address_type = ?, recipient_company = ?, recipient_department = ?, recipient_name = ?,
                  postal_code = ?, address = ?, phone = ?, delivery_start_date = ?,
                  delivery_end_date = ?, delivery_quantity = ?, desired_delivery_date = ?, remark = ?
              where production_delivery_address_id = ? and package_id = ?
              """,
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
              throw business(HttpStatus.BAD_REQUEST, "OVER_QUANTITY_REASON_REQUIRED", "Over quantity reason is required");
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
        if (item.sourceSuppliedMaterialId() == null) {
          continue;
        }
        jdbcTemplate.update(
            """
            insert into production_package_supplied_materials
              (package_id, source_supplied_material_id, formal_required_quantity, remark)
            values (?, ?, ?, ?)
            on duplicate key update
              formal_required_quantity = values(formal_required_quantity),
              remark = values(remark)
            """,
            packageId,
            item.sourceSuppliedMaterialId(),
            item.formalRequiredQuantity(),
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
    return new ProductionDeliveryPackageDto(
        identity.packageId(),
        identity.caseId(),
        identity.caseNo(),
        identity.customerOrderNo(),
        identity.customerName(),
        identity.productName(),
        identity.caseStatus(),
        identity.sourceProofRequestId(),
        identity.packageStatus(),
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
        specification(packageId),
        skuItems(packageId),
        route(packageId),
        addresses(packageId),
        deliveryPlans(packageId),
        deliveryOverviewKeys(packageId),
        deliveryDetails(packageId),
        customerRequirements(packageId),
        suppliedMaterials(packageId, identity.sourceProofRequestId()),
        inspectionPlan(packageId),
        deliveryDocumentConfirmations(packageId));
  }

  private void initializePackageChildren(PackageIdentity identity) {
    jdbcTemplate.update(
        """
        insert into production_product_specifications
          (package_id, source_proof_request_id, product_type, pattern_count)
        select ?, ?, c.product_category, c.style_count
        from core_cases c
        where c.case_id = ?
          and not exists (select 1 from production_product_specifications where package_id = ?)
        """,
        identity.packageId(),
        identity.sourceProofRequestId(),
        identity.caseId(),
        identity.packageId());
    jdbcTemplate.update(
        """
        insert into production_routes (package_id)
        select ?
        where not exists (select 1 from production_routes where package_id = ?)
        """,
        identity.packageId(),
        identity.packageId());
    initializeSkuItems(identity.packageId(), identity.sourceProofRequestId());
    syncSkuItemsFromProof(identity.packageId(), identity.sourceProofRequestId());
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
                   contact.department as contact_department,
                   contact.contact_name,
                   addr.postal_code,
                   addr.address,
                   contact.phone,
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
          (package_id, address_type, recipient_company, recipient_department, recipient_name,
           postal_code, address, phone, delivery_start_date, delivery_end_date,
           desired_delivery_date, remark)
        values (?, 'MASS_PRODUCTION', ?, ?, ?, ?, ?, ?, current_date, current_date,
                current_date, '客户 Master 自动带入')
        """,
        identity.packageId(),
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

  private Map<Long, ProofSampleCandidate> finalProofSampleRepresentatives(long sourceProofRequestId) {
    List<ProofSampleCandidate> candidates =
        jdbcTemplate.query(
            """
            select i.sample_item_id, i.sort_order, i.item_name, i.customer_file_id,
                   r.proof_request_id, r.round_no, f.feedback_item_id, f.decision
            from production_proof_sample_items i
            join production_proof_requests r on r.proof_request_id = i.proof_request_id
            left join production_proof_sample_feedback_items f on f.sample_item_id = i.sample_item_id
            where i.case_id = (
              select source.case_id
              from production_proof_requests source
              where source.proof_request_id = ?
            )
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
                  rs.getObject("customer_file_id", Long.class),
                  rs.getObject("feedback_item_id", Long.class),
                  rs.getString("decision"));
            },
            sourceProofRequestId);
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
        defaultString(itemName, "样式"),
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

  static final class ProductionSuppliedMaterialAggregate {
    private long sourceSuppliedMaterialId;
    private long proofRequestId;
    private long caseId;
    private final String materialName;
    private int consumedQuantity;
    private String plannedFromDate;
    private String plannedToDate;
    private final Set<Long> proofRequestIds = new LinkedHashSet<>();
    private final Set<String> detailTexts = new LinkedHashSet<>();
    private boolean checked;
    private int sortOrder;
    private String updatedAt;
    private Integer formalRequiredQuantity;
    private String remark;

    ProductionSuppliedMaterialAggregate(ProofSuppliedMaterialSource row) {
      this.sourceSuppliedMaterialId = row.sourceSuppliedMaterialId();
      this.proofRequestId = row.proofRequestId();
      this.caseId = row.caseId();
      this.materialName = defaultString(row.materialName(), "未命名支給資材");
      this.sortOrder = row.sortOrder();
    }

    void add(ProofSuppliedMaterialSource row) {
      if (row.sourceSuppliedMaterialId() < sourceSuppliedMaterialId) {
        sourceSuppliedMaterialId = row.sourceSuppliedMaterialId();
      }
      proofRequestId = row.proofRequestId();
      proofRequestIds.add(row.proofRequestId());
      consumedQuantity += safe(row.quantity());
      if (row.plannedFromDate() != null && (plannedFromDate == null || row.plannedFromDate().compareTo(plannedFromDate) < 0)) {
        plannedFromDate = row.plannedFromDate();
      }
      if (row.plannedToDate() != null && (plannedToDate == null || row.plannedToDate().compareTo(plannedToDate) > 0)) {
        plannedToDate = row.plannedToDate();
      }
      if (hasText(row.detailText())) {
        detailTexts.add(row.detailText());
      }
      checked = checked || row.checked();
      sortOrder = Math.min(sortOrder, row.sortOrder());
      if (row.updatedAt() != null && (updatedAt == null || row.updatedAt().compareTo(updatedAt) > 0)) {
        updatedAt = row.updatedAt();
      }
      if (formalRequiredQuantity == null && row.formalRequiredQuantity() != null) {
        formalRequiredQuantity = row.formalRequiredQuantity();
      }
      if (!hasText(remark) && hasText(row.remark())) {
        remark = row.remark();
      }
    }

    ProductionSuppliedMaterialDto toDto() {
      return new ProductionSuppliedMaterialDto(
          sourceSuppliedMaterialId,
          proofRequestId,
          caseId,
          materialName,
          proofRequestIds.size(),
          consumedQuantity,
          plannedFromDate,
          plannedToDate,
          String.join(" / ", detailTexts),
          checked,
          sortOrder,
          updatedAt,
          formalRequiredQuantity,
          consumedQuantity + safe(formalRequiredQuantity),
          remark);
    }
  }

  private void saveSkuItem(long packageId, SkuItemInput item, CurrentUser user) {
    boolean addedAfterProof = Boolean.TRUE.equals(item.isAddedAfterProof()) || item.sourceSampleItemId() == null;
    if (addedAfterProof) {
      requireRole(user, "ADMIN", "SALES_MANAGER");
      if (!hasText(item.addedReason())) {
        throw business(HttpStatus.BAD_REQUEST, "ADDED_SKU_REASON_REQUIRED", "Added SKU reason is required");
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
            "Manufacturing total override reason is required");
      }
      manufacturingTotal = item.manufacturingTotalQuantity();
    }
    if (item.skuItemId() == null) {
      jdbcTemplate.update(
          """
          insert into production_sku_items
            (package_id, source_sample_item_id, sort_order, sku_code, jan_code, character_name,
             pattern_name, product_name, mass_production_quantity, sample_tcp_quantity,
             sample_movic_quantity, sample_licensor_quantity, extra_quantity,
             manufacturing_total_quantity, manufacturing_total_override_reason,
             carton_packing_quantity, carton_label_name, is_added_after_proof, added_reason,
             excluded_from_production, excluded_reason, remark)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          """,
          packageId,
          item.sourceSampleItemId(),
          item.sortOrder() == null ? 0 : item.sortOrder(),
          item.skuCode(),
          item.janCode(),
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
          set sort_order = ?, sku_code = ?, jan_code = ?, character_name = ?, pattern_name = ?,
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
    return keyHolder.getKey().longValue();
  }

  private ProductSpecificationDto specification(long packageId) {
    return jdbcTemplate.queryForObject(
        """
        select production_product_specification_id, package_id, source_quote_version_id, source_proof_request_id,
               product_type, pattern_count, size_spec, material, print_method, packing_method,
               supplied_materials, manufacturing_notes, final_spec_note
        from production_product_specifications
        where package_id = ?
        """,
        this::specification,
        packageId);
  }

  private List<SkuItemDto> skuItems(long packageId) {
    return jdbcTemplate.query(
        """
        select s.production_sku_item_id, s.package_id, s.source_sample_item_id, s.source_feedback_item_id,
               s.source_design_file_id, s.sort_order, s.sku_code, s.jan_code, s.character_name, s.pattern_name,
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
        select production_delivery_address_id, package_id, address_type, recipient_company,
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

  private List<ProductionSuppliedMaterialDto> suppliedMaterials(long packageId, Long sourceProofRequestId) {
    if (sourceProofRequestId == null) {
      return List.of();
    }
    List<ProofSuppliedMaterialSource> rows = jdbcTemplate.query(
        """
        select m.supplied_material_id, m.proof_request_id, m.case_id, m.material_name,
               m.quantity, m.planned_from_date, m.planned_to_date, m.detail_text,
               m.checked_flag, m.sort_order, m.updated_at,
               p.formal_required_quantity, p.remark
        from production_proof_supplied_materials m
        left join production_package_supplied_materials p
          on p.package_id = ? and p.source_supplied_material_id = m.supplied_material_id
        where m.case_id = (
          select r.case_id
          from production_proof_requests r
          where r.proof_request_id = ?
        )
        order by m.material_name, m.detail_text, m.sort_order, m.supplied_material_id
        """,
        (rs, rowNum) ->
            new ProofSuppliedMaterialSource(
              rs.getLong("supplied_material_id"),
              rs.getLong("proof_request_id"),
              rs.getLong("case_id"),
              rs.getString("material_name"),
              rs.getObject("quantity", Integer.class),
              rs.getDate("planned_from_date") == null ? null : rs.getDate("planned_from_date").toLocalDate().toString(),
              rs.getDate("planned_to_date") == null ? null : rs.getDate("planned_to_date").toLocalDate().toString(),
              rs.getString("detail_text"),
              rs.getBoolean("checked_flag"),
              rs.getInt("sort_order"),
              rs.getTimestamp("updated_at") == null ? null : rs.getTimestamp("updated_at").toLocalDateTime().toString(),
              rs.getObject("formal_required_quantity", Integer.class),
              rs.getString("remark")),
        packageId,
        sourceProofRequestId);
    Map<String, ProductionSuppliedMaterialAggregate> grouped = new LinkedHashMap<>();
    for (ProofSuppliedMaterialSource row : rows) {
      String materialName = defaultString(row.materialName(), "未命名支給資材");
      String detailText = defaultString(row.detailText(), "");
      String key = materialName.trim() + "\n" + detailText.trim();
      grouped.computeIfAbsent(key, ignored -> new ProductionSuppliedMaterialAggregate(row)).add(row);
    }
    return grouped.values().stream().map(ProductionSuppliedMaterialAggregate::toDto).toList();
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

  private PackageIdentity packageIdentity(long packageId) {
    return jdbcTemplate.queryForObject(
        """
        select p.production_delivery_package_id, p.case_id, c.case_no,
               (select o.order_no
                from delivery_customer_orders o
                where o.case_id = p.case_id
                order by o.customer_order_id desc
                limit 1) as customer_order_no,
               c.customer_name, c.product_name, c.status as case_status, p.source_proof_request_id,
               p.package_status, p.production_note, p.delivery_note, p.delivery_address_text,
               p.release_type, p.contact_filled_date, p.manufacturing_owner,
               p.color_print_instruction, p.contact_remark, p.bundle_count,
               p.carton_inner_count, p.delivery_note_type, p.custom_carton_label_required,
               p.packing_instruction, p.type_detail_text
        from production_delivery_packages p
        join core_cases c on c.case_id = p.case_id
        where p.production_delivery_package_id = ?
        """,
        (rs, rowNum) ->
            new PackageIdentity(
                rs.getLong("production_delivery_package_id"),
                rs.getLong("case_id"),
                rs.getString("case_no"),
                rs.getString("customer_order_no"),
                rs.getString("customer_name"),
                rs.getString("product_name"),
                rs.getString("case_status"),
                rs.getObject("source_proof_request_id", Long.class),
                rs.getString("package_status"),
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
      throw business(HttpStatus.NOT_FOUND, "PRODUCTION_PACKAGE_NOT_FOUND", "Production delivery package not found");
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
          default -> throw business(HttpStatus.BAD_REQUEST, "INVALID_PRODUCTION_ROUTE", "Invalid production route");
        };
    if (!allowed) {
      throw business(HttpStatus.BAD_REQUEST, "INVALID_SHIPMENT_DESTINATION", "Invalid shipment destination");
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
    return new ProductSpecificationDto(
        rs.getLong("production_product_specification_id"),
        rs.getLong("package_id"),
        rs.getObject("source_quote_version_id", Long.class),
        rs.getObject("source_proof_request_id", Long.class),
        rs.getString("product_type"),
        rs.getObject("pattern_count", Integer.class),
        rs.getString("size_spec"),
        rs.getString("material"),
        rs.getString("print_method"),
        rs.getString("packing_method"),
        rs.getString("supplied_materials"),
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
        rs.getString("remark"));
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

  private static String defaultString(String value, String fallback) {
    return hasText(value) ? value : fallback;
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
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Forbidden");
  }

  record PackageIdentity(
      long packageId,
      long caseId,
      String caseNo,
      String customerOrderNo,
      String customerName,
      String productName,
      String caseStatus,
      Long sourceProofRequestId,
      String packageStatus,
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
      Long customerFileId,
      Long feedbackItemId,
      String decision) {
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
      String customerName,
      String productName,
      String caseStatus,
      Long sourceProofRequestId,
      String packageStatus,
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
      List<DeliveryDocumentConfirmationDto> deliveryDocumentConfirmations) {}

  record ProductSpecificationDto(
      long specificationId,
      long packageId,
      Long sourceQuoteVersionId,
      Long sourceProofRequestId,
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
      String remark) {}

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
      long sourceSuppliedMaterialId,
      long proofRequestId,
      long caseId,
      String materialName,
      int proofRoundCount,
      Integer consumedQuantity,
      String plannedFromDate,
      String plannedToDate,
      String detailText,
      boolean checked,
      int sortOrder,
      String updatedAt,
      Integer formalRequiredQuantity,
      int totalQuantity,
      String remark) {}

  record ProofSuppliedMaterialSource(
      long sourceSuppliedMaterialId,
      long proofRequestId,
      long caseId,
      String materialName,
      Integer quantity,
      String plannedFromDate,
      String plannedToDate,
      String detailText,
      boolean checked,
      int sortOrder,
      String updatedAt,
      Integer formalRequiredQuantity,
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

  record DeliveryAddressesInput(List<DeliveryAddressInput> addresses) {}

  record DeliveryAddressInput(
      Long addressId,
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

  record SuppliedMaterialInput(Long sourceSuppliedMaterialId, Integer formalRequiredQuantity, String remark) {}

  record InspectionPlanInput(
      Boolean inspectionRequired,
      String inspectionType,
      String inspectionSite,
      String plannedInspectionDate,
      String inspectionNote) {}

}
