package com.drcoffee.tcperp.production;

import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.common.security.JwtService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(
    properties = {
      "spring.datasource.url=jdbc:h2:mem:production;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
      "spring.datasource.username=sa",
      "spring.datasource.password=",
      "spring.flyway.enabled=false"
    })
class TcpProductionApiApplicationTests {
  private static final AtomicLong IDS = new AtomicLong(990000);
  @Autowired MockMvc mockMvc;
  @Autowired JwtService jwtService;
  @Autowired JdbcTemplate jdbcTemplate;
  private final ObjectMapper objectMapper = new ObjectMapper();

  @BeforeEach
  void cleanProofRuleTestData() {
	    createTestSchema();
	    jdbcTemplate.update("delete from platform_notifications");
	    jdbcTemplate.update("delete from platform_factories where factory_id >= 990000");
	    jdbcTemplate.update("delete from platform_factories where factory_id = 101");
	    jdbcTemplate.update(
	        """
	        insert into platform_factories
	          (factory_id, factory_code, factory_name, factory_type, status)
	        values (101, 'SELF-101', '東京第一工場', '自社工場', 'ACTIVE')
	        """);
	    jdbcTemplate.update("delete from platform_customers where customer_id >= 990000");
	    jdbcTemplate.update("delete from business_files where case_id >= 990000");
	    jdbcTemplate.update(
	        """
	        delete from production_plate_release_print_items
	        where package_id in (
	          select production_delivery_package_id
	          from production_delivery_packages
	          where case_id >= 990000
	        )
	        """);
	    jdbcTemplate.update(
	        """
	        delete from production_package_quote_supplied_materials
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_package_supplied_materials
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_delivery_document_confirmations
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_delivery_documents
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_customer_delivery_requirements
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_delivery_detail_items
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_delivery_overview_keys
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_delivery_plan_items
        where delivery_plan_id in (
          select production_delivery_plan_id
          from production_delivery_plans
          where package_id in (
            select production_delivery_package_id
            from production_delivery_packages
            where case_id >= 990000
          )
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_delivery_plans
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_delivery_addresses
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_sku_items
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_inspection_plans
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_routes
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from production_product_specifications
        where package_id in (
          select production_delivery_package_id
          from production_delivery_packages
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update("delete from production_delivery_packages where case_id >= 990000");
    jdbcTemplate.update("delete from delivery_customer_orders where case_id >= 990000");
    jdbcTemplate.update("delete from quote_final_estimates where case_id >= 990000");
    jdbcTemplate.update("delete from production_proof_sample_feedback_items where case_id >= 990000");
    jdbcTemplate.update("delete from production_proof_sample_item_colors where case_id >= 990000");
    jdbcTemplate.update("delete from production_proof_sample_stock_movements where case_id >= 990000");
    jdbcTemplate.update("delete from production_proof_supplied_materials where case_id >= 990000");
    jdbcTemplate.update("delete from production_proof_sample_shipments where case_id >= 990000");
    jdbcTemplate.update("delete from production_proof_sample_items where case_id >= 990000");
    jdbcTemplate.update("delete from production_proof_handoffs where case_id >= 990000");
    jdbcTemplate.update("delete from production_proof_requests where case_id >= 990000");
    jdbcTemplate.update("delete from production_artwork_data where case_id >= 990000");
    jdbcTemplate.update(
        """
        delete from quote_cost_grid_workbook_cells
        where workbook_sheet_id in (
          select s.workbook_sheet_id
          from quote_cost_grid_workbook_sheets s
          join quote_cost_grid_workbooks w on w.grid_workbook_id = s.grid_workbook_id
          where w.case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from quote_cost_grid_workbook_columns
        where workbook_sheet_id in (
          select s.workbook_sheet_id
          from quote_cost_grid_workbook_sheets s
          join quote_cost_grid_workbooks w on w.grid_workbook_id = s.grid_workbook_id
          where w.case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from quote_cost_grid_workbook_rows
        where workbook_sheet_id in (
          select s.workbook_sheet_id
          from quote_cost_grid_workbook_sheets s
          join quote_cost_grid_workbooks w on w.grid_workbook_id = s.grid_workbook_id
          where w.case_id >= 990000
        )
        """);
    jdbcTemplate.update(
        """
        delete from quote_cost_grid_workbook_sheets
        where grid_workbook_id in (
          select grid_workbook_id
          from quote_cost_grid_workbooks
          where case_id >= 990000
        )
        """);
    jdbcTemplate.update("delete from quote_cost_grid_workbooks where case_id >= 990000");
    jdbcTemplate.update("delete from quote_versions where case_id >= 990000");
    jdbcTemplate.update("delete from core_cases where case_id >= 990000");
    seedPlatformUsers();
    seedProofRequestTemplates();
  }

  private void createTestSchema() {
    jdbcTemplate.execute(
        """
        create table if not exists core_cases (
          case_id bigint primary key,
          case_no varchar(64),
          customer_id bigint,
          customer_name varchar(200),
          customer_contact_id bigint,
          sales_user_id bigint,
          case_type varchar(40) default 'NEW',
          source_case_id bigint,
          reprint_root_case_id bigint,
          reprint_no int,
          status varchar(80),
          quote_status varchar(80),
          quote_round_no int,
          product_id bigint,
          spec_template_id bigint,
          product_name varchar(200),
          product_category varchar(120),
          expected_quantity int,
          actual_quantity int,
          expected_quantity_candidates varchar(200),
          style_count int,
          expected_delivery_date date,
          expected_delivery_start_date date,
          expected_delivery_end_date date,
          sales_group varchar(120),
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists platform_spec_templates (
          spec_template_id bigint primary key,
          template_code varchar(80),
          template_name varchar(200),
          customer_id bigint,
          product_id bigint,
          cost_grid_template_version_id bigint,
          size_spec varchar(500),
          material varchar(500),
          print_method varchar(500),
          packing_method varchar(500),
          supplied_materials varchar(1000),
          manufacturing_notes varchar(1000),
          final_spec_note varchar(1000),
          label_title varchar(300),
          production_note varchar(1000),
          delivery_note varchar(1000),
          delivery_address_text varchar(2000),
          delivery_note_type varchar(40),
          custom_carton_label_required boolean default false,
          packing_instruction varchar(2000),
          type_detail_text varchar(4000),
          status varchar(40),
          sort_order int default 0
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists platform_users (
          user_id bigint primary key,
          login_id varchar(120),
          display_name varchar(120),
          role_code varchar(80),
          status varchar(40)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists platform_customers (
          customer_id bigint primary key,
          customer_no varchar(64),
          customer_name varchar(200),
          contact_name varchar(120),
          contact_department varchar(120),
          postal_code varchar(20),
          email varchar(200),
          phone varchar(80),
          address varchar(1000),
          payment_terms varchar(200),
          sales_owner varchar(120),
          sales_customer_code varchar(64),
          customer_short_name varchar(120),
          delivery_destination_code varchar(64),
          delivery_destination_short_name varchar(120),
          payment_type varchar(40),
          sales_person_code varchar(64),
          status varchar(80),
          remark varchar(1000)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists platform_factories (
          factory_id bigint primary key,
          factory_code varchar(64),
          factory_name varchar(200),
          factory_type varchar(80),
          sort_order int,
          contact_name varchar(120),
          postal_code varchar(40),
          phone varchar(80),
          email varchar(200),
          address varchar(1000),
          notification_method varchar(80),
          fax_required boolean,
          system_notification_supported boolean,
          overseas_import_cost_required boolean,
          status varchar(80)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists core_case_status_history (
          history_id bigint auto_increment primary key,
          case_id bigint,
          actor_user_id bigint,
          from_status varchar(80),
          to_status varchar(80),
          reason varchar(500),
          related_document_type varchar(80),
          related_document_id varchar(80),
          remark varchar(500),
          operated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists quote_instructions (
          quote_instruction_id bigint auto_increment primary key,
          case_id bigint,
          requested_by bigint,
          product_name varchar(200),
          expected_quantity int,
          remark varchar(1000),
          created_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_status_history (
          id bigint auto_increment primary key,
          case_id bigint,
          production_instruction_id bigint,
          from_status varchar(80),
          to_status varchar(80),
          action varchar(120),
          operator bigint,
          operated_at timestamp default current_timestamp,
          remark varchar(1000)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists core_business_activities (
          activity_id bigint auto_increment primary key,
          case_id bigint,
          actor_name varchar(120),
          action_text varchar(500),
          activity_type varchar(80),
          color varchar(40),
          created_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists platform_customer_addresses (
          customer_address_id bigint auto_increment primary key,
          customer_id bigint,
          address_name varchar(200),
          recipient_department varchar(200),
          recipient_name varchar(200),
          postal_code varchar(20),
          address varchar(1000),
          phone varchar(80),
          is_default_delivery boolean default false,
          status varchar(80)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists platform_customer_contacts (
          contact_id bigint auto_increment primary key,
          customer_id bigint,
          department varchar(120),
          contact_name varchar(120),
          phone varchar(80),
          is_default_contact boolean default false,
          status varchar(80)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists quote_versions (
          quote_version_id bigint auto_increment primary key,
          case_id bigint not null,
          version_no varchar(40),
          status varchar(80),
          changed_by varchar(120),
          change_summary varchar(500),
          created_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists quote_cost_grid_workbooks (
          grid_workbook_id bigint auto_increment primary key,
          case_id bigint not null,
          quote_version_id bigint not null,
          template_version_id bigint not null,
          status varchar(40),
          readonly_flag boolean default false,
          created_by bigint,
          updated_by bigint,
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists quote_cost_grid_workbook_sheets (
          workbook_sheet_id bigint auto_increment primary key,
          grid_workbook_id bigint not null,
          sheet_name varchar(120),
          sheet_role varchar(80),
          sort_order int default 0
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists quote_cost_grid_workbook_columns (
          workbook_column_id bigint auto_increment primary key,
          workbook_sheet_id bigint not null,
          column_key varchar(80),
          column_ref varchar(16),
          label varchar(200),
          value_type varchar(40),
          source_type varchar(80),
          source_field varchar(120),
          editable boolean default true,
          sensitive_flag boolean default true,
          sort_order int default 0
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists quote_cost_grid_workbook_rows (
          workbook_row_id bigint auto_increment primary key,
          workbook_sheet_id bigint not null,
          row_key varchar(80),
          row_no int,
          label varchar(200),
          sort_order int default 0
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists quote_cost_grid_workbook_cells (
          workbook_cell_id bigint auto_increment primary key,
          workbook_sheet_id bigint not null,
          row_key varchar(80),
          column_key varchar(80),
          cell_ref varchar(16),
          cell_role varchar(40),
          value_type varchar(40),
          raw_value varchar(500),
          formula_text varchar(1000),
          calculated_value varchar(500),
          error_message varchar(1000),
          editable boolean default true,
          sensitive_flag boolean default true,
          overridden boolean default false,
          sort_order int default 0
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_artwork_data (
          artwork_data_id bigint auto_increment primary key,
          case_id bigint,
          product_name varchar(200),
          design_count int,
          expected_quantity int,
          artwork_data_url varchar(1000),
          proof_color_notes varchar(1000),
          proof_quantity_notes varchar(1000),
          delivery_schedule_notes varchar(1000),
          customer_comment varchar(1000),
          registered_by bigint,
          registered_at timestamp default current_timestamp,
          created_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists quote_final_estimates (
          final_estimate_id bigint auto_increment primary key,
          case_id bigint,
          final_quantity int,
          unit_price decimal(18, 4),
          subtotal_amount decimal(18, 2)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists delivery_customer_orders (
          customer_order_id bigint auto_increment primary key,
          case_id bigint not null,
          final_estimate_id bigint,
          order_no varchar(120),
          received_status varchar(80) not null,
          received_date date,
          received_by bigint,
          customer_contact_name varchar(120),
          amount_checked boolean default false,
          quantity_checked boolean default false,
          file_id bigint,
          remark varchar(1000),
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_requests (
          proof_request_id bigint auto_increment primary key,
          case_id bigint,
          artwork_data_id bigint,
          management_no varchar(120),
          request_date date,
          requested_by bigint,
          assignee_user_id bigint,
          assignee_name varchar(120),
          product_name varchar(200),
          part_sizes_text varchar(1000),
          design_count int,
          planned_delivery_date date,
          planned_quantity varchar(200),
          direct_ship_flag boolean default false,
          pattern_output_flag boolean default false,
          machine_mode varchar(300),
          color_setting_notes varchar(1000),
          proof_arrival_desired_at varchar(200),
          required_quantity varchar(300),
          accessories_notes varchar(1000),
          proof_spec_notes varchar(1000),
          shipping_address_notes varchar(1000),
          remark varchar(1000),
          status varchar(80),
          round_no int default 1,
          previous_proof_id bigint,
          parent_proof_no varchar(120),
          reproof_reason_types varchar(500),
          reproof_comment varchar(1000),
          created_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_handoffs (
          proof_handoff_id bigint auto_increment primary key,
          proof_request_id bigint,
          case_id bigint,
          prepress_status varchar(80),
          factory_share_status varchar(80),
          shared_at timestamp,
          shared_by bigint,
          assignee_name varchar(120),
          sample_factory_type varchar(80),
          sample_factory_id bigint,
          production_factory_type varchar(80),
          production_factory_id bigint,
          factories_same_flag boolean default true,
          factory_selection_note varchar(1000),
          prepress_material_checked_flag boolean default false,
          prepress_material_checked_at timestamp,
          prepress_material_checked_by bigint,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_handoff_files (
          proof_handoff_file_id bigint auto_increment primary key,
          proof_handoff_id bigint,
          file_role varchar(120),
          file_name varchar(300),
          owner_name varchar(120),
          status varchar(80)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_receivings (
          proof_receiving_id bigint auto_increment primary key,
          proof_request_id bigint,
          case_id bigint,
          received_date date,
          receiver_name varchar(120),
          received_quantity int,
          appearance_result varchar(120),
          tracking_no varchar(160),
          delivery_company varchar(160),
          shipped_date date,
          arrived_date date,
          status varchar(80),
          remark varchar(1000),
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_sorting_destinations (
          sorting_id bigint auto_increment primary key,
          proof_receiving_id bigint,
          destination_name varchar(200),
          quantity int,
          delivery_method varchar(120),
          status varchar(80)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_sample_feedback (
          sample_feedback_id bigint auto_increment primary key,
          proof_receiving_id bigint,
          proof_request_id bigint,
          case_id bigint,
          decision varchar(80),
          reasons varchar(500),
          comment varchar(1000),
          registered_by bigint,
          registered_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists business_files (
          id bigint auto_increment primary key,
          biz_type varchar(80),
          biz_id varchar(120),
          case_id bigint,
          file_type varchar(120),
          file_name varchar(300),
          file_url varchar(1000),
          file_size bigint,
          mime_type varchar(120),
          storage_provider varchar(80),
          storage_key varchar(500),
          uploaded_by bigint,
          remark varchar(1000),
          uploaded_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_request_templates (
          template_id bigint auto_increment primary key,
          template_name varchar(160),
          owner_user_id bigint,
          visibility varchar(40),
          status varchar(40),
          product_category varchar(120),
          default_for_category boolean default false,
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_request_template_fields (
          field_id bigint auto_increment primary key,
          template_id bigint,
          field_key varchar(120),
          field_label varchar(160),
          value_type varchar(40),
          dropdown_category_key varchar(120),
          required_flag boolean default false,
          default_value varchar(1000),
          placeholder_text varchar(300),
          sort_order int,
          unique(template_id, field_key)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_request_values (
          value_id bigint auto_increment primary key,
          proof_request_id bigint,
          template_id bigint,
          field_key varchar(120),
          field_label varchar(200),
          value_type varchar(60),
          dropdown_category_key varchar(120),
          value_text varchar(2000),
          file_id bigint,
          sort_order int,
          updated_by bigint
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_request_form_revisions (
          revision_id bigint auto_increment primary key,
          proof_request_id bigint,
          template_id bigint,
          before_fields_json clob,
          after_fields_json clob,
          edited_by bigint,
          editor_name varchar(120),
          editor_role varchar(80),
          edited_at timestamp default current_timestamp,
          remark varchar(1000)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_sample_items (
          sample_item_id bigint auto_increment primary key,
          proof_request_id bigint,
          case_id bigint,
          source_sample_item_id bigint,
          item_name varchar(200),
          customer_requirement varchar(1000),
          customer_file_id bigint,
          planned_quantity int,
          status varchar(80),
          sort_order int
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_sample_item_colors (
          color_candidate_id bigint auto_increment primary key,
          sample_item_id bigint,
          proof_request_id bigint,
          case_id bigint,
          color_name varchar(200),
          planned_quantity int,
          final_selected boolean default false,
          sort_order int
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_sample_shipments (
          shipment_id bigint auto_increment primary key,
          proof_request_id bigint,
          sample_item_id bigint,
          color_candidate_id bigint,
          color_name varchar(160),
          case_id bigint,
          destination_type varchar(40),
          recipient_name varchar(200),
          quantity int,
          shipped_date date,
          tracking_no varchar(160),
          delivery_company varchar(160),
          remark varchar(1000),
          created_by bigint,
          created_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists platform_notifications (
          notification_id bigint auto_increment primary key,
          recipient_user_id bigint,
          recipient_role_code varchar(80),
          title varchar(200),
          body varchar(1000),
          business_object_type varchar(80),
          business_object_id varchar(120),
          jump_path varchar(500),
          read_at timestamp,
          created_by bigint,
          created_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_sample_stock_movements (
          movement_id bigint auto_increment primary key,
          proof_request_id bigint,
          sample_item_id bigint,
          case_id bigint,
          source_shipment_id bigint,
          movement_type varchar(60),
          destination_name varchar(200),
          quantity int,
          moved_date date,
          operator_name varchar(160),
          remark varchar(1000),
          created_by bigint,
          created_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_sample_feedback_items (
          feedback_item_id bigint auto_increment primary key,
          proof_request_id bigint,
          sample_item_id bigint,
          case_id bigint,
          decision varchar(40),
          reason varchar(2000),
          comment varchar(2000),
          registered_by bigint,
          registered_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_supplied_materials (
          supplied_material_id bigint auto_increment primary key,
          proof_request_id bigint,
          case_id bigint,
          material_name varchar(200),
          order_target varchar(200),
          quantity int,
          planned_from_date date,
          planned_to_date date,
          detail_text varchar(1000),
          checked_flag boolean default false,
          sort_order int,
          created_by bigint,
          updated_by bigint,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_assets (
          proof_asset_id bigint auto_increment primary key,
          case_id bigint,
          proof_request_id bigint,
          version_no int,
          proof_pdf_url varchar(1000),
          proof_data_url varchar(1000),
          remark varchar(1000),
          status varchar(80),
          confirmation_token varchar(128),
          uploaded_by bigint,
          uploaded_at timestamp default current_timestamp,
          created_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_proof_confirmations (
          confirmation_token varchar(128) primary key,
          proof_asset_id bigint,
          proof_request_id bigint,
          case_id bigint,
          decision varchar(80),
          comment varchar(1000),
          responded_at timestamp,
          created_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_delivery_packages (
          production_delivery_package_id bigint auto_increment primary key,
          case_id bigint not null,
          source_proof_request_id bigint,
          spec_template_id bigint,
	          package_status varchar(80) not null default 'DRAFT',
	          label_title varchar(300),
	          production_note varchar(1000),
          delivery_note varchar(1000),
          delivery_address_text varchar(2000),
          release_type varchar(40) default 'NEW',
          contact_filled_date date,
          manufacturing_owner varchar(200),
          color_print_instruction varchar(4000),
          contact_remark varchar(4000),
          bundle_count int,
          carton_inner_count int,
          delivery_note_type varchar(40) default 'TEMPORARY',
          custom_carton_label_required boolean default false,
          packing_instruction varchar(2000),
          type_detail_text varchar(4000),
          active_marker varchar(20) not null default 'CURRENT',
          created_by bigint,
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_delivery_addresses (
          production_delivery_address_id bigint auto_increment primary key,
          package_id bigint not null,
          customer_address_id bigint,
          address_type varchar(80),
          recipient_company varchar(200),
          recipient_department varchar(200),
          recipient_name varchar(200),
          postal_code varchar(40),
          address varchar(1000),
          phone varchar(80),
          delivery_start_date date,
          delivery_end_date date,
          delivery_quantity int,
          source_stock_movement_id bigint,
          desired_delivery_date date,
          remark varchar(1000),
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_delivery_document_confirmations (
          delivery_document_confirmation_id bigint auto_increment primary key,
          package_id bigint not null,
          document_key varchar(240) not null,
          document_kind varchar(40) not null,
          delivery_address_id bigint,
          document_title varchar(200),
          delivery_date date,
          confirmed_at timestamp not null default current_timestamp,
          confirmed_by bigint,
          status varchar(40) not null default 'CONFIRMED',
          created_at timestamp not null default current_timestamp,
	          updated_at timestamp not null default current_timestamp,
	          unique(package_id, document_key)
	        )
	        """);
	    jdbcTemplate.execute(
	        """
	        create table if not exists production_plate_release_print_items (
	          production_plate_release_print_item_id bigint auto_increment primary key,
	          package_id bigint not null,
	          item_type varchar(80) not null,
	          item_name varchar(200) not null,
	          customer_confirmation_status varchar(80) not null default '未確認',
	          order_method varchar(80),
	          order_status varchar(80) not null default '未発注',
	          ordered_date date,
	          remark varchar(1000),
	          sort_order int not null default 0,
	          created_at timestamp not null default current_timestamp,
	          updated_at timestamp not null default current_timestamp,
	          unique(package_id, item_type, item_name)
	        )
	        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_delivery_plans (
          production_delivery_plan_id bigint auto_increment primary key,
          package_id bigint not null,
          delivery_type varchar(80),
          delivery_address_id bigint,
          desired_delivery_date date,
          planned_ship_date date,
          planned_arrival_date date,
          inspection_override_enabled boolean default false,
          inspection_type varchar(120),
          inspection_site varchar(200),
          status varchar(80),
          remark varchar(1000),
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_delivery_plan_items (
          production_delivery_plan_item_id bigint auto_increment primary key,
          delivery_plan_id bigint not null,
          sku_item_id bigint not null,
          quantity int,
          carton_count int,
          carton_no_from int,
          carton_no_to int,
          label_required boolean default true,
          over_quantity_confirmed boolean default false,
          over_quantity_reason varchar(1000),
          remark varchar(1000),
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_delivery_overview_keys (
          delivery_overview_key_id bigint auto_increment primary key,
          package_id bigint not null,
          key_label varchar(120),
          key_value varchar(500),
          sort_order int default 0,
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_delivery_detail_items (
          delivery_detail_item_id bigint auto_increment primary key,
          package_id bigint not null,
          goods_type varchar(120),
          self_department varchar(200),
          destination_address varchar(1000),
          quantity int,
          purpose varchar(500),
          remark varchar(1000),
          sort_order int default 0,
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_customer_delivery_requirements (
          customer_delivery_requirement_id bigint auto_increment primary key,
          package_id bigint not null,
          requirement_type varchar(120),
          title varchar(200),
          description varchar(2000),
          sort_order int default 0,
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_package_supplied_materials (
          production_package_supplied_material_id bigint auto_increment primary key,
          package_id bigint not null,
          source_supplied_material_id bigint not null,
          formal_required_quantity int,
          remark varchar(1000),
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp,
          unique(package_id, source_supplied_material_id)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_package_quote_supplied_materials (
          production_package_quote_supplied_material_id bigint auto_increment primary key,
          package_id bigint not null,
          source_grid_workbook_id bigint not null,
          source_grid_sheet_name varchar(120) not null,
          source_row_key varchar(80) not null,
          remark varchar(1000),
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp,
          unique(package_id, source_grid_workbook_id, source_grid_sheet_name, source_row_key)
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_delivery_documents (
          production_delivery_document_id bigint auto_increment primary key,
          package_id bigint not null,
          document_type varchar(80),
          delivery_plan_id bigint,
          file_id bigint,
          generated_at timestamp,
          generated_by bigint,
          version_no int default 1,
          status varchar(80),
          created_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_product_specifications (
          production_product_specification_id bigint auto_increment primary key,
          package_id bigint not null,
          source_quote_version_id bigint,
          source_proof_request_id bigint,
          spec_template_id bigint,
          product_type varchar(120),
          pattern_count int,
          size_spec varchar(500),
          material varchar(500),
          print_method varchar(500),
          packing_method varchar(500),
          supplied_materials varchar(1000),
          manufacturing_notes varchar(1000),
          final_spec_note varchar(1000),
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_sku_items (
          production_sku_item_id bigint auto_increment primary key,
          package_id bigint not null,
          source_sample_item_id bigint,
          source_feedback_item_id bigint,
          source_design_file_id bigint,
	          sort_order int not null default 0,
	          sku_code varchar(120),
	          jan_code varchar(120),
	          price_label_code varchar(120),
	          character_name varchar(200),
          pattern_name varchar(200),
          product_name varchar(200),
          mass_production_quantity int,
          sample_tcp_quantity int,
          sample_movic_quantity int,
          sample_licensor_quantity int,
          extra_quantity int,
          proof_sample_attempt_count int,
          manufacturing_total_quantity int,
          manufacturing_total_override_reason varchar(1000),
          carton_packing_quantity int,
          carton_label_name varchar(200),
          is_added_after_proof boolean not null default false,
          added_reason varchar(1000),
          excluded_from_production boolean not null default false,
          excluded_reason varchar(1000),
          remark varchar(1000),
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_routes (
          production_route_id bigint auto_increment primary key,
          package_id bigint not null,
          production_route_type varchar(80),
          factory_id bigint,
          factory_name varchar(200),
          production_responsibility_type varchar(80),
          shipment_destination_type varchar(80),
          quotation_required boolean not null default false,
          invoice_required boolean not null default false,
          import_export_fee_required boolean not null default false,
          material_supply_required boolean not null default false,
          assembly_required boolean not null default false,
          production_note varchar(1000),
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
    jdbcTemplate.execute(
        """
        create table if not exists production_inspection_plans (
          production_inspection_plan_id bigint auto_increment primary key,
          package_id bigint not null,
          inspection_required boolean not null default false,
          inspection_type varchar(120),
          inspection_site varchar(200),
          planned_inspection_date date,
          inspection_note varchar(1000),
          created_at timestamp default current_timestamp,
          updated_at timestamp default current_timestamp
        )
        """);
  }

  private void seedPlatformUsers() {
    jdbcTemplate.update("delete from platform_users where user_id in (1, 2, 3, 4)");
    jdbcTemplate.update(
        """
        insert into platform_users (user_id, login_id, display_name, role_code, status)
        values
          (1, 'test-admin', 'Test Admin', 'ADMIN', 'ACTIVE'),
          (2, 'test-sales', 'Test Sales', 'SALES', 'ACTIVE'),
          (3, 'test-manager', 'Test Manager', 'SALES_MANAGER', 'ACTIVE'),
          (4, 'test-prepress', 'Test Prepress', 'PREPRESS', 'ACTIVE')
        """);
  }

  private void seedProofRequestTemplates() {
    jdbcTemplate.update("delete from production_proof_request_values");
    jdbcTemplate.update("delete from production_proof_request_template_fields");
    jdbcTemplate.update("delete from production_proof_request_templates");
    jdbcTemplate.update(
        """
        insert into production_proof_request_templates
          (template_id, template_name, owner_user_id, visibility, status, product_category, default_for_category)
        values
          (1, 'アクリル 校正依頼書（印西作業分）', null, 'PUBLIC', 'ACTIVE', 'アクリル', true),
          (2, 'バッジ 校正依頼書', null, 'PUBLIC', 'ACTIVE', 'バッジ', true),
          (3, '汎用 校正依頼書', null, 'PUBLIC', 'ACTIVE', null, false)
        """);
    insertTemplateField(1, "customerArtworkReceivedAt", "入稿メール受領日", "date", true, 10);
    insertTemplateField(1, "customerArtworkSourceUrl", "顧客原稿リンク", "input", true, 20);
    insertTemplateField(1, "customerArtworkFileList", "受領ファイル一覧", "textarea", true, 30);
    insertTemplateField(1, "plannedDeliveryDate", "予定納期", "date", false, 40);
    insertTemplateField(1, "acrylicPlateType", "アクリル板種類", "input", false, 100);
    insertTemplateField(2, "customerArtworkReceivedAt", "入稿メール受領日", "date", true, 10);
    insertTemplateField(2, "customerArtworkSourceUrl", "顧客原稿リンク", "input", true, 20);
    insertTemplateField(2, "customerArtworkFileList", "受領ファイル一覧", "textarea", true, 30);
    insertTemplateField(2, "badgeSpec", "バッジ仕様", "textarea", false, 100);
    insertTemplateField(3, "customerArtworkReceivedAt", "入稿メール受領日", "date", true, 10);
    insertTemplateField(3, "customerArtworkSourceUrl", "顧客原稿リンク", "input", true, 20);
    insertTemplateField(3, "customerArtworkFileList", "受領ファイル一覧", "textarea", true, 30);
    insertTemplateField(3, "productProofSpec", "商品別校正仕様", "textarea", false, 100);
  }

  private void insertTemplateField(
      long templateId, String fieldKey, String fieldLabel, String valueType, boolean required, int sortOrder) {
    jdbcTemplate.update(
        """
        insert into production_proof_request_template_fields
          (template_id, field_key, field_label, value_type, required_flag, sort_order)
        values (?, ?, ?, ?, ?, ?)
        """,
        templateId,
        fieldKey,
        fieldLabel,
        valueType,
        required,
        sortOrder);
  }

  @Test
  void healthAndOpenApiAreAvailable() throws Exception {
    mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
    mockMvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
    mockMvc.perform(get("/api/production/v1/info")).andExpect(status().isOk());
  }

  @Test
  void createsCompleteReprintCaseFromEligibleProductionCase() throws Exception {
    ProofSeed seed = seedProof("COMPLETED");
    long sourcePackageId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        update core_cases
        set quote_status = 'FINAL_QUOTE_IN_PROGRESS', quote_round_no = 2,
            expected_quantity = 1200, actual_quantity = 1188,
            expected_quantity_candidates = '1000,1200', style_count = 1
        where case_id = ?
        """,
        seed.caseId());
    jdbcTemplate.update(
        """
        insert into production_delivery_packages
          (production_delivery_package_id, case_id, source_proof_request_id, package_status,
           production_note, delivery_note, delivery_address_text, release_type, manufacturing_owner)
        values (?, ?, ?, 'PRODUCTION_COMPLETED', '前回生産メモ', '前回納品メモ', '前回納品先', 'NEW', '前回工場')
        """,
        sourcePackageId,
        seed.caseId(),
        seed.proofId());
    jdbcTemplate.update(
        """
        insert into production_product_specifications
          (package_id, source_proof_request_id, product_type, pattern_count, size_spec, material, print_method)
        values (?, ?, 'アクリル', 1, 'A4', 'PET', '4C')
        """,
        sourcePackageId,
        seed.proofId());
    jdbcTemplate.update(
        """
        insert into production_routes
          (package_id, production_route_type, factory_name, shipment_destination_type, material_supply_required)
        values (?, 'IN_HOUSE_FACTORY', '前回工場', 'SALES_OFFICE', true)
        """,
        sourcePackageId);
    long skuItemId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_sku_items
          (production_sku_item_id, package_id, sort_order, sku_code, pattern_name, product_name,
           mass_production_quantity, manufacturing_total_quantity, carton_label_name)
        values (?, ?, 10, 'SKU-R', '柄A', '再版商品', 1200, 1220, '柄Aラベル')
        """,
        skuItemId,
        sourcePackageId);
    long addressId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_delivery_addresses
          (production_delivery_address_id, package_id, address_type, recipient_company, delivery_quantity)
        values (?, ?, 'MASS_PRODUCTION', '前回納品先', 1200)
        """,
        addressId,
        sourcePackageId);
    long planId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_delivery_plans
          (production_delivery_plan_id, package_id, delivery_type, delivery_address_id, status)
        values (?, ?, 'MASS_PRODUCTION', ?, 'PLANNED')
        """,
        planId,
        sourcePackageId,
        addressId);
    jdbcTemplate.update(
        """
        insert into production_delivery_plan_items
          (delivery_plan_id, sku_item_id, quantity, label_required)
        values (?, ?, 1200, true)
        """,
        planId,
        skuItemId);
    jdbcTemplate.update(
        """
        insert into production_delivery_overview_keys (package_id, key_label, key_value, sort_order)
        values (?, '納品基準', '前回同様', 10)
        """,
        sourcePackageId);
    jdbcTemplate.update(
        """
        insert into production_customer_delivery_requirements
          (package_id, requirement_type, title, description, sort_order)
        values (?, 'LABEL', 'ラベル基準', '前回基準', 10)
        """,
        sourcePackageId);
    jdbcTemplate.update(
        """
        insert into production_inspection_plans (package_id, inspection_required, inspection_type)
        values (?, true, 'AQL')
        """,
        sourcePackageId);
    jdbcTemplate.update(
        """
        insert into production_delivery_document_confirmations
          (package_id, document_key, document_kind, delivery_address_id, document_title, status)
        values (?, 'mass-1', 'mass', ?, '仮納品書', 'CONFIRMED')
        """,
        sourcePackageId,
        addressId);
    jdbcTemplate.update(
        """
        insert into delivery_customer_orders (case_id, order_no, received_status)
        values (?, 'PO-SOURCE', '受領済')
        """,
        seed.caseId());

    var first =
        mockMvc
            .perform(
                post("/api/production/v1/production-delivery-packages/reprints/from-case/{caseId}", seed.caseId())
                    .header("Authorization", bearerToken())
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "salesUserId": 2
                        }
                        """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.caseNo", is("QF-TEST-" + seed.caseId() + "-R1")))
            .andExpect(jsonPath("$.caseType", is("REPRINT")))
            .andExpect(jsonPath("$.salesUserId", is(2)))
            .andExpect(jsonPath("$.salesUserName", is("Test Sales")))
            .andExpect(jsonPath("$.sourceCaseId", is((int) seed.caseId())))
            .andExpect(jsonPath("$.sourceCaseNo", is("QF-TEST-" + seed.caseId())))
            .andExpect(jsonPath("$.reprintNo", is(1)))
            .andExpect(jsonPath("$.status", is("WAITING_PLATE_RELEASE")))
            .andReturn();
    JsonNode firstBody = objectMapper.readTree(first.getResponse().getContentAsString());
    long firstCaseId = firstBody.get("caseId").asLong();
    long firstPackageId = firstBody.get("packageId").asLong();
    mockMvc
        .perform(
            post("/api/production/v1/production-delivery-packages/reprints/from-case/{caseId}", seed.caseId())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "salesUserId": 2
                    }
                    """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.caseNo", is("QF-TEST-" + seed.caseId() + "-R2")))
        .andExpect(jsonPath("$.reprintNo", is(2)));

    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select release_type from production_delivery_packages where production_delivery_package_id = ?",
                String.class,
                firstPackageId))
        .isEqualTo("REPRINT");
    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select sales_user_id from core_cases where case_id = ?", Long.class, firstCaseId))
        .isEqualTo(2L);
    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select count(*) from production_sku_items where package_id = ?", Long.class, firstPackageId))
        .isEqualTo(1L);
    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select count(*) from production_delivery_plan_items i join production_delivery_plans p on p.production_delivery_plan_id = i.delivery_plan_id where p.package_id = ?",
                Long.class,
                firstPackageId))
        .isEqualTo(1L);
    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select status from production_delivery_document_confirmations where package_id = ?",
                String.class,
                firstPackageId))
        .isEqualTo("PENDING");
    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select count(*) from delivery_customer_orders where case_id = ?", Long.class, firstCaseId))
        .isEqualTo(0L);
    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select count(*) from core_case_status_history where case_id = ? and to_status = 'WAITING_PLATE_RELEASE'",
                Long.class,
                firstCaseId))
        .isEqualTo(1L);
    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select actor_user_id from core_case_status_history where case_id = ?",
                Long.class,
                firstCaseId))
        .isEqualTo(1L);
  }

  @Test
  void rejectsReprintCreationFromNonEligibleCaseStatus() throws Exception {
    ProofSeed seed = seedProof("WAITING_ESTIMATE");
    mockMvc
        .perform(
            post("/api/production/v1/production-delivery-packages/reprints/from-case/{caseId}", seed.caseId())
                .header("Authorization", bearerToken()))
        .andExpect(status().isBadRequest());
  }

  @Test
  void createsReprintWithAllSkusResetToZero() throws Exception {
    ReprintSourcePackageSeed source = seedReprintSourcePackage();
    var response =
        mockMvc
            .perform(
                post("/api/production/v1/production-delivery-packages/reprints/from-case/{caseId}", source.caseId())
                    .header("Authorization", bearerToken())
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "salesUserId": 3
                        }
                        """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.salesUserId", is(3)))
            .andReturn();
    JsonNode body = objectMapper.readTree(response.getResponse().getContentAsString());
    long packageId = body.get("packageId").asLong();

    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select count(*) from production_sku_items where package_id = ?",
                Long.class,
                packageId))
        .isEqualTo(2L);
    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select count(*) from production_sku_items where package_id = ? and excluded_from_production = false and coalesce(mass_production_quantity, -1) = 0 and coalesce(manufacturing_total_quantity, -1) = 0",
                Long.class,
                packageId))
        .isEqualTo(2L);
    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select count(*) from production_delivery_plan_items i join production_delivery_plans p on p.production_delivery_plan_id = i.delivery_plan_id where p.package_id = ?",
                Long.class,
                packageId))
        .isEqualTo(2L);
    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select count(*) from production_delivery_plan_items i join production_delivery_plans p on p.production_delivery_plan_id = i.delivery_plan_id where p.package_id = ? and coalesce(i.quantity, -1) = 0",
                Long.class,
                packageId))
        .isEqualTo(2L);

    mockMvc
        .perform(
            get("/api/production/v1/production-delivery-packages/{packageId}/outputs", packageId)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.items.length()", is(2)))
        .andExpect(jsonPath("$.items[0].patternName", is("柄A")));
  }

  @Test
  void rejectsNonSalesUserAsReprintSalesOwner() throws Exception {
    ReprintSourcePackageSeed source = seedReprintSourcePackage();
    mockMvc
        .perform(
            post("/api/production/v1/production-delivery-packages/reprints/from-case/{caseId}", source.caseId())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "salesUserId": 4
                    }
                    """))
        .andExpect(status().isBadRequest());
  }

  @Test
  void createsArtworkProofRequestAssetAndCustomerConfirmation() throws Exception {
    var artwork =
        mockMvc
            .perform(
                post("/api/production/v1/artwork-data")
                    .header("Authorization", bearerToken())
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseId": 1001,
                          "productName": "Acrylic stand",
                          "designCount": 18,
                          "expectedQuantity": 12690,
                          "artworkDataUrl": "smb://tcp/artwork/MV260146",
                          "proofColorNotes": "MIMAKI JAPAN CMY+25",
                          "customerComment": "校正色と数量メモ"
                        }
                        """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.artworkDataUrl", is("smb://tcp/artwork/MV260146")))
            .andReturn();

    long artworkId =
        objectMapper.readTree(artwork.getResponse().getContentAsString()).get("artworkDataId").asLong();

    var proofRequest =
        mockMvc
            .perform(
                post("/api/production/v1/proof-requests")
                    .header("Authorization", bearerToken())
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseId": 1001,
                          "artworkDataId": %d,
                          "managementNo": "MV260146",
                          "requestDate": "2026-03-02",
                          "assigneeName": "長谷川",
                          "productName": "Acrylic stand",
                          "partSizesText": "パーツ① 90mm x 200mm",
                          "designCount": 18,
                          "plannedDeliveryDate": "2026-03-04",
                          "plannedQuantity": "12,690pcs程度",
                          "machineMode": "MIMAKIカラー/JAPANカラー",
                          "requiredQuantity": "18種×2パターン×各5部",
                          "proofSpecNotes": "白版逃げ 0.1mm / プライマー有り"
                        }
                        """
                            .formatted(artworkId)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.managementNo", is("MV260146")))
            .andReturn();

    long proofRequestId =
        objectMapper
            .readTree(proofRequest.getResponse().getContentAsString())
            .get("proofRequestId")
            .asLong();

    var proofAsset =
        mockMvc
            .perform(
                post("/api/production/v1/proof-assets")
                    .header("Authorization", bearerToken())
                    .contentType("application/json")
                    .content(
                        """
                        {
                          "caseId": 1001,
                          "proofRequestId": %d,
                          "versionNo": 1,
                          "proofPdfUrl": "smb://tcp/proof/MV260146/v1.pdf",
                          "proofDataUrl": "smb://tcp/proof/MV260146/data"
                        }
                        """
                            .formatted(proofRequestId)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.confirmationToken", not(nullValue())))
            .andReturn();

    JsonNode assetBody = objectMapper.readTree(proofAsset.getResponse().getContentAsString());
    long proofAssetId = assetBody.get("proofAssetId").asLong();
    String token = assetBody.get("confirmationToken").asText();

    mockMvc
        .perform(
            get("/api/production/v1/cases/{caseId}/artwork-data", 1001)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].artworkDataId", is((int) artworkId)));

    mockMvc
        .perform(
            get("/api/production/v1/cases/{caseId}/proof-requests", 1001)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].proofRequestId", is((int) proofRequestId)));

    mockMvc
        .perform(
            get("/api/production/v1/cases/{caseId}/proof-assets", 1001)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].proofAssetId", is((int) proofAssetId)));

    mockMvc
        .perform(
            get("/api/production/v1/proof-confirmations/{token}", token)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.decision", is("PENDING")))
        .andExpect(jsonPath("$.productName", is("Acrylic stand")));

    mockMvc
        .perform(
            post("/api/production/v1/proof-confirmations/{token}/responses", token)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "decision": "APPROVED",
                      "comment": "校了"
                    }
                    """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.decision", is("APPROVED")))
        .andExpect(jsonPath("$.comment", is("校了")));
  }

  @Test
  void rejectsInvalidQuantitiesForSampleStockAndShipments() throws Exception {
    ProofSeed receivingSeed = seedProof("PROOF_SAMPLE_RECEIVING");

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/sample-stock-movements", receivingSeed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "sampleItemId": %d,
                      "movementType": "SALES_EFFECTIVE_RECEIVE",
                      "destinationName": "営業",
                      "quantity": 0
                    }
                    """
                        .formatted(receivingSeed.sampleItemId())))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code", is("INVALID_QUANTITY")));

    ProofSeed factorySeed = seedProof("PROOF_SAMPLE_IN_PROGRESS");
    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/sample-shipments", factorySeed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "sampleItemId": %d,
                      "colorCandidateId": %d,
                      "destinationType": "SALES",
                      "recipientName": "営業",
                      "quantity": 0
                    }
                    """
                        .formatted(factorySeed.sampleItemId(), factorySeed.colorCandidateId())))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code", is("INVALID_QUANTITY")));
  }

  @Test
  void createsSampleShipmentBatchByPatternAndColorCandidate() throws Exception {
    ProofSeed seed = seedProof("PROOF_SAMPLE_IN_PROGRESS");
    insertColorCandidate(seed.sampleItemId(), seed.proofId(), seed.caseId(), "赤", 6, false);
    long redColorCandidateId = colorCandidateIdByName(seed.sampleItemId(), "赤");

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/sample-shipments/batch", seed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "destinationType": "SALES",
                      "recipientName": "営業",
                      "items": [
                        { "sampleItemId": %d, "colorCandidateId": %d, "quantity": 5 },
                        { "sampleItemId": %d, "colorCandidateId": %d, "quantity": 6 }
                      ]
                    }
                    """
                        .formatted(seed.sampleItemId(), seed.colorCandidateId(), seed.sampleItemId(), redColorCandidateId)))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.sampleShipments[*].colorName", hasItems("標準色", "赤")))
        .andExpect(jsonPath("$.sampleShipments[*].quantity", hasItems(5, 6)));
  }

  @Test
  void capsEffectiveReceiveByFactorySalesShipmentAndRejectsOverDistribution() throws Exception {
    ProofSeed seed = seedProof("PROOF_SAMPLE_RECEIVING");
    insertShipment(seed, "SALES", 1);
    insertShipment(seed, "CUSTOMER", 99);

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/sample-stock-movements", seed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "sampleItemId": %d,
                      "movementType": "SALES_EFFECTIVE_RECEIVE",
                      "destinationName": "営業",
                      "quantity": 5
                    }
                    """
                        .formatted(seed.sampleItemId())))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code", is("SALES_EFFECTIVE_SAMPLE_EXCEEDS_FACTORY_SHIPMENT")));

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/sample-stock-movements", seed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "sampleItemId": %d,
                      "movementType": "SALES_EFFECTIVE_RECEIVE",
                      "destinationName": "営業",
                      "quantity": 1
                    }
                    """
                        .formatted(seed.sampleItemId())))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.sampleStockMovements[0].movementType", is("SALES_EFFECTIVE_RECEIVE")));

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/sample-stock-movements", seed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "sampleItemId": %d,
                      "movementType": "CUSTOMER_SEND",
                      "destinationName": "Customer",
                      "quantity": 6
                    }
                    """
                        .formatted(seed.sampleItemId())))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code", is("SAMPLE_STOCK_NOT_ENOUGH")));
  }

  @Test
  void allowsManualEffectiveReceiveWhenFactoryShipmentWasNotRegistered() throws Exception {
    ProofSeed seed = seedProof("PROOF_SAMPLE_RECEIVING");

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/sample-stock-movements", seed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "sampleItemId": %d,
                      "movementType": "SALES_EFFECTIVE_RECEIVE",
                      "destinationName": "営業",
                      "quantity": 5
                    }
                    """
                        .formatted(seed.sampleItemId())))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.sampleStockMovements[0].quantity", is(5)));
  }

  @Test
  void rejectsHistoryRoundWrites() throws Exception {
    ProofSeed firstRound = seedProof("PROOF_SAMPLE_RECEIVING");
    insertProofRound(firstRound.caseId(), firstRound.artworkDataId(), "PROOF_REQUEST_CREATED", 2, firstRound.proofId(), firstRound.proofNo());

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/sample-stock-movements", firstRound.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "sampleItemId": %d,
                      "movementType": "SALES_EFFECTIVE_RECEIVE",
                      "destinationName": "営業",
                      "quantity": 1
                    }
                    """
                        .formatted(firstRound.sampleItemId())))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code", is("PROOF_ROUND_READONLY")));
  }

  @Test
  void rejectsRemakeFeedbackWithoutReason() throws Exception {
    ProofSeed seed = seedProof("PROOF_SAMPLE_RECEIVING");

    mockMvc
        .perform(
            put("/api/production/v1/proofs/{proofNo}/sample-feedback", seed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "items": [
                        { "sampleItemId": %d, "decision": "NG" }
                      ]
                    }
                    """
                        .formatted(seed.sampleItemId())))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code", is("PROOF_PATTERN_REASON_REQUIRED")));
  }

  @Test
  void completesFactorySampleWorkWithoutShipmentGate() throws Exception {
    ProofSeed seed = seedProof("PROOF_SAMPLE_IN_PROGRESS");

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/factory-complete", seed.proofNo())
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.main.status", is("PROOF_SAMPLE_RECEIVING")));

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/sample-shipments", seed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "sampleItemId": %d,
                      "colorCandidateId": %d,
                      "destinationType": "SALES",
                      "recipientName": "営業",
                      "quantity": 1
                    }
                    """
                        .formatted(seed.sampleItemId(), seed.colorCandidateId())))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code", is("INVALID_PROOF_STATUS")));
  }

  @Test
  void completesFactoryWhenOnlyNoSamplePatternsExist() throws Exception {
    ProofSeed seed = seedProof("PROOF_SAMPLE_IN_PROGRESS");
    jdbcTemplate.update(
        "update production_proof_sample_items set status = 'SAMPLE_NOT_REQUIRED' where sample_item_id = ?",
        seed.sampleItemId());

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/factory-complete", seed.proofNo())
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.main.status", is("PROOF_SAMPLE_RECEIVING")));
  }

  @Test
  void proofDetailInitializesMissingFirstRoundSampleItemsFromCaseStyleCount() throws Exception {
    long caseId = IDS.incrementAndGet();
    long artworkId = IDS.incrementAndGet();
    long proofId = IDS.incrementAndGet();
    String proofNo = "PR-EMPTY-" + proofId;
    jdbcTemplate.update(
        """
        insert into core_cases
          (case_id, case_no, customer_name, status, product_name, product_category, style_count)
        values (?, ?, 'Test Customer', 'PROOF_REQUEST_CREATED', 'Test Product', 'アクリル', 3)
        """,
        caseId,
        "QF-EMPTY-" + caseId);
    jdbcTemplate.update(
        """
        insert into production_artwork_data
          (artwork_data_id, case_id, product_name, design_count, artwork_data_url)
        values (?, ?, 'Test Product', 3, 'smb://test/artwork')
        """,
        artworkId,
        caseId);
    jdbcTemplate.update(
        """
        insert into production_proof_requests
          (proof_request_id, case_id, artwork_data_id, management_no, product_name, design_count, status, round_no)
        values (?, ?, ?, ?, 'Test Product', 3, 'PROOF_REQUEST_CREATED', 1)
        """,
        proofId,
        caseId,
        artworkId,
        proofNo);
    jdbcTemplate.update(
        """
        insert into production_proof_handoffs
          (proof_request_id, case_id, prepress_status, factory_share_status)
        values (?, ?, '未依頼', '未共有')
        """,
        proofId,
        caseId);

    mockMvc
        .perform(get("/api/production/v1/proofs/{proofNo}", proofNo).header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.sampleItems.length()", is(3)))
        .andExpect(jsonPath("$.sampleItems[0].itemName", is("柄1")))
        .andExpect(jsonPath("$.sampleItems[1].itemName", is("柄2")))
        .andExpect(jsonPath("$.sampleItems[2].itemName", is("柄3")));
  }

  @Test
  void rejectsReproofWithoutRemakeItemsAndDuplicateReproof() throws Exception {
    ProofSeed noRemake = seedProof("REPROOF_REQUIRED");

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/reproof", noRemake.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content("{\"reasonTypes\":[\"色\"]}"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code", is("NO_REPROOF_PATTERN_ITEMS")));

    ProofSeed duplicate = seedProof("REPROOF_REQUIRED");
    insertFeedback(duplicate, "NG", "色");
    insertProofRound(duplicate.caseId(), duplicate.artworkDataId(), "PROOF_REQUEST_CREATED", 2, duplicate.proofId(), duplicate.proofNo());

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/reproof", duplicate.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content("{\"reasonTypes\":[\"色\"]}"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code", is("REPROOF_ALREADY_EXISTS")));
  }

  @Test
  void createsReproofWithEditableNgSampleItemsOnly() throws Exception {
    ProofSeed seed = seedProof("REPROOF_REQUIRED");
    long okSampleItemId = insertSampleItem(seed.proofId(), seed.caseId(), "OK柄");
    insertFeedback(seed, "NG", "色");
    insertFeedback(new ProofSeed(seed.caseId(), seed.artworkDataId(), seed.proofId(), seed.proofNo(), okSampleItemId, firstColorCandidateId(okSampleItemId)), "OK", null);
    insertSuppliedMaterial(seed);

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/reproof", seed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content("{\"reasonTypes\":[\"色\"],\"copyFiles\":true}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.proof.sampleItems.length()", is(1)))
        .andExpect(jsonPath("$.proof.sampleItems[0].itemName", is("柄A")))
        .andExpect(jsonPath("$.proof.sampleItems[0].sourceSampleItemId", is((int) seed.sampleItemId())))
        .andExpect(jsonPath("$.proof.sampleItems[0].customerRequirement", is("色")))
        .andExpect(jsonPath("$.proof.sampleItems[0].status", is("PLANNED")))
        .andExpect(jsonPath("$.proof.handoff.factoryShareStatus", is("未共有")))
        .andExpect(jsonPath("$.proof.handoff.sampleFactoryType", is("自社工場")))
        .andExpect(jsonPath("$.proof.handoff.sampleFactoryId", is(101)))
        .andExpect(jsonPath("$.proof.handoff.productionFactoryType", is("外包工場")))
        .andExpect(jsonPath("$.proof.handoff.productionFactoryId", is(202)))
        .andExpect(jsonPath("$.proof.handoff.factoriesSame", is(false)))
        .andExpect(jsonPath("$.proof.handoff.factorySelectionNote", is("初回と同じ工場選択を再校正へ引き継ぐ")))
        .andExpect(jsonPath("$.proof.suppliedMaterials.length()", is(1)))
        .andExpect(jsonPath("$.proof.suppliedMaterials[0].materialName", is("支給アクリル板")))
        .andExpect(jsonPath("$.proof.suppliedMaterials[0].quantity", is(12)))
        .andExpect(jsonPath("$.proof.suppliedMaterials[0].plannedFromDate", is("2026-05-10")))
        .andExpect(jsonPath("$.proof.suppliedMaterials[0].plannedToDate", is("2026-05-18")))
        .andExpect(jsonPath("$.proof.suppliedMaterials[0].detailText", is("初回工場登録の支給資材")))
        .andExpect(jsonPath("$.proof.suppliedMaterials[0].checked", is(true)));
  }

  @Test
  void reproofRoundCanSendCopiedNgPatternToPrepress() throws Exception {
    ProofSeed seed = seedProof("REPROOF_REQUIRED");
    insertFeedback(seed, "NG", "青味が強い");

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/reproof", seed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content("{\"reasonTypes\":[\"青味が強い\"],\"copyFiles\":true}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.proof.sampleItems[0].status", is("PLANNED")))
        .andExpect(jsonPath("$.proof.sampleItems[0].customerRequirement", is("青味が強い")));

    Long reproofId =
        jdbcTemplate.queryForObject(
            "select proof_request_id from production_proof_requests where previous_proof_id = ?",
            Long.class,
            seed.proofId());

    mockMvc
        .perform(
            post("/api/production/v1/proof-handoffs/{proofRequestId}/send-prepress", reproofId)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.main.status", is("PLATEMAKING_IN_PROGRESS")));
  }

  @Test
  void savesEditableReproofPatternAsCurrentRoundItem() throws Exception {
    ProofSeed seed = seedProof("REPROOF_REQUIRED");
    insertFeedback(seed, "NG", "青味が強い");

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/reproof", seed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content("{\"reasonTypes\":[\"青味が強い\"],\"copyFiles\":true}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.proof.sampleItems[0].status", is("PLANNED")));

    String reproofNo =
        jdbcTemplate.queryForObject(
            "select management_no from production_proof_requests where previous_proof_id = ?",
            String.class,
            seed.proofId());
    Long reproofSampleItemId =
        jdbcTemplate.queryForObject(
            """
            select sample_item_id
            from production_proof_sample_items
            where proof_request_id = (
              select proof_request_id from production_proof_requests where management_no = ?
            )
              and source_sample_item_id = ?
            """,
            Long.class,
            reproofNo,
            seed.sampleItemId());

    mockMvc
        .perform(
            put("/api/production/v1/proofs/{proofNo}/sample-items", reproofNo)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "items": [
                        {
                          "sampleItemId": %d,
                          "itemName": "柄A 修正版",
                          "customerRequirement": "青味を調整し、A柄/B柄の差分を確認",
                          "plannedQuantity": 2,
                          "status": "PLANNED",
                          "sortOrder": 20
                        }
                      ]
                    }
                    """
                        .formatted(reproofSampleItemId)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.sampleItems.length()", is(1)))
        .andExpect(jsonPath("$.sampleItems[0].sourceSampleItemId", is((int) seed.sampleItemId())))
        .andExpect(jsonPath("$.sampleItems[0].status", is("PLANNED")))
        .andExpect(jsonPath("$.sampleItems[0].itemName", is("柄A 修正版")))
        .andExpect(jsonPath("$.sampleItems[0].customerRequirement", is("青味を調整し、A柄/B柄の差分を確認")));
  }

  @Test
  void proofRequestFormSelectsCategoryTemplateAndRejectsOtherCategoryTemplate() throws Exception {
    ProofSeed seed = seedProof("PROOF_REQUEST_CREATED");

    mockMvc
        .perform(
            get("/api/production/v1/proofs/{proofNo}/request-form", seed.proofNo())
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.templateName", is("アクリル 校正依頼書（印西作業分）")))
        .andExpect(jsonPath("$.productCategory", is("アクリル")))
        .andExpect(jsonPath("$.defaultForCategory", is(true)));

    mockMvc
        .perform(
            put("/api/production/v1/proofs/{proofNo}/request-form", seed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "templateId": 2,
                      "fields": []
                    }
                    """))
        .andExpect(status().isBadRequest());
  }

  @Test
  void sendPrepressRequiresOfficialArtworkMailAndLinkFields() throws Exception {
    ProofSeed seed = seedProof("PROOF_REQUEST_CREATED");
    jdbcTemplate.update("delete from production_proof_request_values where proof_request_id = ?", seed.proofId());

    mockMvc
        .perform(
            post("/api/production/v1/proof-handoffs/{proofRequestId}/send-prepress", seed.proofId())
                .header("Authorization", bearerToken()))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code", is("PROOF_REQUEST_ARTWORK_REQUIRED")))
        .andExpect(jsonPath("$.message", containsString("入稿メール受領日")))
        .andExpect(jsonPath("$.message", containsString("顧客原稿リンク")))
        .andExpect(jsonPath("$.message", containsString("受領ファイル一覧")));
  }

  @Test
  void shareFactoryRequiresPrepressMaterialConfirmation() throws Exception {
    ProofSeed seed = seedProof("PLATEMAKING_IN_PROGRESS");

    mockMvc
        .perform(
            post("/api/production/v1/proof-handoffs/{proofRequestId}/share-factory", seed.proofId())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content("{\"sampleFactoryId\":101,\"factoriesSame\":true}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code", is("PREPRESS_MATERIAL_CHECK_REQUIRED")));

    mockMvc
        .perform(
            post("/api/production/v1/proof-handoffs/{proofRequestId}/confirm-materials", seed.proofId())
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.handoff.prepressMaterialChecked", is(true)))
        .andExpect(jsonPath("$.handoff.prepressMaterialCheckedAt", not(nullValue())))
        .andExpect(jsonPath("$.handoff.prepressMaterialCheckedByName", is("Test Admin")));

    mockMvc
        .perform(
            post("/api/production/v1/proof-handoffs/{proofRequestId}/share-factory", seed.proofId())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content("{\"sampleFactoryId\":101,\"factoriesSame\":true}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.main.status", is("PROOF_SAMPLE_IN_PROGRESS")))
        .andExpect(jsonPath("$.handoff.factoryShareStatus", is("工場共有済み")));
  }

  @Test
  void reproofCopiedPatternsAcceptCurrentRoundFeedbackAndStockMovement() throws Exception {
    ProofSeed seed = seedProof("REPROOF_REQUIRED");
    insertFeedback(seed, "NG", "色味を再確認");

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/reproof", seed.proofNo())
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content("{\"reasonTypes\":[\"色味を再確認\"],\"copyFiles\":true}"))
        .andExpect(status().isCreated());

    Long reproofId =
        jdbcTemplate.queryForObject(
            "select proof_request_id from production_proof_requests where previous_proof_id = ?",
            Long.class,
            seed.proofId());
    String reproofNo =
        jdbcTemplate.queryForObject(
            "select management_no from production_proof_requests where proof_request_id = ?",
            String.class,
            reproofId);
    Long reproofSampleItemId =
        jdbcTemplate.queryForObject(
            "select sample_item_id from production_proof_sample_items where proof_request_id = ? and status = 'PLANNED'",
            Long.class,
            reproofId);
    jdbcTemplate.update("update production_proof_requests set status = 'PROOF_SAMPLE_RECEIVING' where proof_request_id = ?", reproofId);

    mockMvc
        .perform(
            post("/api/production/v1/proofs/{proofNo}/sample-stock-movements", reproofNo)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "sampleItemId": %d,
                      "movementType": "SALES_EFFECTIVE_RECEIVE",
                      "destinationName": "営業",
                      "quantity": 1
                    }
                    """
                        .formatted(reproofSampleItemId)))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.sampleStockMovements.length()", is(1)))
        .andExpect(jsonPath("$.sampleStockMovements[0].sampleItemId", is((int) reproofSampleItemId.longValue())));

    mockMvc
        .perform(
            put("/api/production/v1/proofs/{proofNo}/sample-feedback", reproofNo)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "items": [
                        { "sampleItemId": %d, "decision": "OK" }
                      ]
                    }
                    """
                        .formatted(reproofSampleItemId)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.sampleItems[0].feedback.decision", is("OK")));
  }

  @Test
	  void productionContactReadsAndSavesQuoteSuppliedMaterialsOnly() throws Exception {
    ProofSeed seed = seedProof("WAITING_PRODUCTION_ORDER");
    insertFeedback(seed, "OK", null);
    jdbcTemplate.update(
        "update production_proof_sample_items set customer_file_id = ? where sample_item_id = ?",
        12345L,
        seed.sampleItemId());
    jdbcTemplate.update(
        """
        insert into production_proof_sample_stock_movements
          (proof_request_id, sample_item_id, case_id, movement_type, destination_name, quantity)
        values
          (?, ?, ?, 'INTERNAL_DISTRIBUTION', 'SALES', 2),
          (?, ?, ?, 'INTERNAL_DISTRIBUTION', 'ARCHIVE', 3),
          (?, ?, ?, 'CUSTOMER_SEND', 'Customer', 15)
        """,
        seed.proofId(),
        seed.sampleItemId(),
        seed.caseId(),
        seed.proofId(),
        seed.sampleItemId(),
        seed.caseId(),
        seed.proofId(),
        seed.sampleItemId(),
        seed.caseId());
    insertSuppliedMaterial(seed.proofId(), seed.caseId(), 12, "A-共通詳細");
    insertSuppliedMaterial(seed.proofId(), seed.caseId(), 3, "B-別詳細");
    long secondProofId =
        insertProofRound(seed.caseId(), seed.artworkDataId(), "PROOF_APPROVED", 2, seed.proofId(), seed.proofNo());
    insertSuppliedMaterial(
        secondProofId,
        seed.caseId(),
        7,
        "A-共通詳細");
    insertSuppliedMaterial(
        secondProofId,
        seed.caseId(),
        4,
        "B-別詳細");
    QuoteGridSource quoteSource = insertQuoteSuppliedMaterialSource(seed.caseId());
    long customerId = IDS.incrementAndGet();
    long factoryId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into platform_customers
          (customer_id, customer_no, customer_name, contact_name, contact_department,
           postal_code, phone, address, delivery_destination_short_name, status)
        values (?, ?, 'Test Customer', '山田 太郎', '物流部',
                '101-0001', '03-0000-0000', '東京都千代田区1-1-1',
                'Test Customer 納品先', 'ACTIVE')
        """,
        customerId,
        "C-TEST-" + customerId);
    jdbcTemplate.update(
        """
        insert into platform_customer_addresses
          (customer_id, address_name, recipient_department, recipient_name, postal_code, address, phone, is_default_delivery, status)
        values (?, 'Test Customer 納品先', '物流部', '山田 太郎', '101-0001', '東京都千代田区1-1-1', '03-0000-0000', true, 'ACTIVE')
        """,
        customerId);
    jdbcTemplate.update(
        """
        insert into platform_customer_contacts
          (customer_id, department, contact_name, phone, is_default_contact, status)
        values (?, '物流部', '山田 太郎', '03-0000-0000', true, 'ACTIVE')
        """,
        customerId);
    jdbcTemplate.update("update core_cases set customer_id = ? where case_id = ?", customerId, seed.caseId());
    jdbcTemplate.update(
        """
        insert into platform_factories
          (factory_id, factory_code, factory_name, factory_type, status)
        values (?, ?, '量産工場', 'OUTSOURCED_FACTORY', 'ACTIVE')
        """,
        factoryId,
        "F-TEST-" + factoryId);
    jdbcTemplate.update(
        """
        update production_proof_handoffs
        set production_factory_id = ?
        where proof_request_id = ?
        """,
        factoryId,
        seed.proofId());
    long packageId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_delivery_packages
          (production_delivery_package_id, case_id, source_proof_request_id, package_status)
        values (?, ?, ?, 'WAITING_PRODUCTION_ORDER')
        """,
        packageId,
        seed.caseId(),
        seed.proofId());

    mockMvc
        .perform(
            get("/api/production/v1/production-delivery-packages/by-case/{caseId}", seed.caseId())
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.contactFilledDate", is(LocalDate.now().toString())))
        .andExpect(jsonPath("$.manufacturingOwner", is("量産工場")))
        .andExpect(jsonPath("$.route.factoryId", is((int) factoryId)))
        .andExpect(jsonPath("$.route.factoryName", is("量産工場")))
        .andExpect(jsonPath("$.addresses.length()", is(4)))
        .andExpect(jsonPath("$.addresses[0].recipientCompany", is("Test Customer 納品先")))
        .andExpect(jsonPath("$.addresses[0].recipientDepartment", is("物流部")))
        .andExpect(jsonPath("$.addresses[0].recipientName", is("山田 太郎")))
        .andExpect(jsonPath("$.addresses[0].postalCode", is("101-0001")))
        .andExpect(jsonPath("$.addresses[0].address", is("東京都千代田区1-1-1")))
        .andExpect(jsonPath("$.addresses[0].phone", is("03-0000-0000")))
        .andExpect(jsonPath("$.addresses[0].deliveryStartDate", is(LocalDate.now().toString())))
        .andExpect(jsonPath("$.addresses[0].deliveryEndDate", is(LocalDate.now().toString())))
        .andExpect(jsonPath("$.addresses[0].desiredDeliveryDate", is(LocalDate.now().toString())))
        .andExpect(jsonPath("$.addresses[1].addressType", is("INTERNAL_SAMPLE")))
        .andExpect(jsonPath("$.addresses[1].recipientCompany", is("SALES")))
        .andExpect(jsonPath("$.addresses[1].deliveryQuantity", is(2)))
        .andExpect(jsonPath("$.addresses[2].recipientCompany", is("ARCHIVE")))
        .andExpect(jsonPath("$.addresses[2].deliveryQuantity", is(3)))
        .andExpect(jsonPath("$.addresses[3].addressType", is("CUSTOMER_SAMPLE")))
        .andExpect(jsonPath("$.addresses[3].recipientCompany", is("Customer")))
        .andExpect(jsonPath("$.addresses[3].deliveryQuantity", is(15)))
        .andExpect(
            jsonPath(
                "$.deliveryAddressText",
                is("Test Customer 納品先\n物流部 山田 太郎\n〒101-0001\n東京都千代田区1-1-1\nTEL 03-0000-0000")))
        .andExpect(jsonPath("$.skuItems.length()", is(1)))
        .andExpect(jsonPath("$.skuItems[0].patternName", is("柄A")))
        .andExpect(jsonPath("$.skuItems[0].sourceFeedbackItemId", not(nullValue())))
        .andExpect(jsonPath("$.skuItems[0].sourceDesignFileId", is(12345)))
        .andExpect(jsonPath("$.skuItems[0].proofSampleAttemptCount", is(1)))
        .andExpect(jsonPath("$.skuItems[0].proofInternalDistributionQuantity", is(5)))
        .andExpect(jsonPath("$.skuItems[0].proofCustomerSendQuantity", is(15)))
        .andExpect(jsonPath("$.skuItems[0].sampleTcpQuantity", is(5)))
        .andExpect(jsonPath("$.skuItems[0].sampleLicensorQuantity", is(15)))
        .andExpect(jsonPath("$.skuItems[0].manufacturingTotalQuantity", is(0)))
        .andExpect(jsonPath("$.suppliedMaterials.length()", is(1)))
        .andExpect(jsonPath("$.suppliedMaterials[0].sourceGridWorkbookId", is((int) quoteSource.workbookId())))
        .andExpect(jsonPath("$.suppliedMaterials[0].sourceGridSheetName", is(quoteSource.sheetName())))
        .andExpect(jsonPath("$.suppliedMaterials[0].sourceRowKey", is(quoteSource.rowKey())))
        .andExpect(jsonPath("$.suppliedMaterials[0].materialName", is("台紙")))
        .andExpect(jsonPath("$.suppliedMaterials[0].materialSpec", is("カード210g/㎡ / 90×140 / 4C/0C / 断裁 / 裏スリット")))
        .andExpect(jsonPath("$.suppliedMaterials[0].quantity", is(12000)))
        .andExpect(jsonPath("$.suppliedMaterials[0].orderTarget", is("資料")))
        .andExpect(jsonPath("$.suppliedMaterials[0].quoteNote", is("見積備考")))
        .andExpect(jsonPath("$.suppliedMaterials[0].proofRoundCount").doesNotExist())
        .andExpect(jsonPath("$.suppliedMaterials[0].formalRequiredQuantity").doesNotExist())
        .andExpect(jsonPath("$.suppliedMaterials[0].unitCost").doesNotExist())
        .andExpect(jsonPath("$.suppliedMaterials[0].amount").doesNotExist());

    long massAddressId =
        jdbcTemplate.queryForObject(
            """
            select production_delivery_address_id
            from production_delivery_addresses
            where package_id = ?
              and address_type = 'MASS_PRODUCTION'
            """,
            Long.class,
            packageId);
    mockMvc
        .perform(
            post(
                    "/api/production/v1/production-delivery-packages/{packageId}/delivery-document-confirmations",
                    packageId)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "documentKey": "mass",
                      "documentKind": "mass",
                      "deliveryAddressId": %d,
                      "documentTitle": "量産納品書",
                      "deliveryDate": "%s"
                    }
                    """
                        .formatted(massAddressId, LocalDate.now())))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.deliveryDocumentConfirmations.length()", is(1)))
        .andExpect(jsonPath("$.deliveryDocumentConfirmations[0].documentKey", is("mass")))
        .andExpect(jsonPath("$.deliveryDocumentConfirmations[0].documentKind", is("mass")))
        .andExpect(jsonPath("$.deliveryDocumentConfirmations[0].deliveryAddressId", is((int) massAddressId)))
        .andExpect(jsonPath("$.deliveryDocumentConfirmations[0].confirmedAt", not(nullValue())));

    mockMvc
        .perform(
            put("/api/production/v1/production-delivery-packages/{packageId}/supplied-materials", packageId)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content(
                    """
                    {
                      "items": [
                        {
                          "sourceGridWorkbookId": %d,
                          "sourceGridSheetName": "%s",
                          "sourceRowKey": "%s",
                          "remark": "正式生産備考"
                        }
                      ]
                    }
                    """
                        .formatted(quoteSource.workbookId(), quoteSource.sheetName(), quoteSource.rowKey())))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.suppliedMaterials.length()", is(1)))
        .andExpect(jsonPath("$.suppliedMaterials[0].sourceRowKey", is(quoteSource.rowKey())))
        .andExpect(jsonPath("$.suppliedMaterials[0].remark", is("正式生産備考")))
	        .andExpect(jsonPath("$.suppliedMaterials[0].formalRequiredQuantity").doesNotExist());
	  }

	  @Test
	  void plateReleaseProductionFilesPrintItemsAndOutputPriceVisibility() throws Exception {
	    ProofSeed seed = seedProof("PROOF_APPROVED");
	    insertFeedback(seed, "OK", null);
	    insertQuoteSuppliedMaterialSource(seed.caseId());
	    long packageId = IDS.incrementAndGet();
	    jdbcTemplate.update(
	        """
	        insert into production_delivery_packages
	          (production_delivery_package_id, case_id, source_proof_request_id, package_status)
	        values (?, ?, ?, 'WAITING_PRODUCTION_ORDER')
	        """,
	        packageId,
	        seed.caseId(),
	        seed.proofId());

	    JsonNode initialBody =
	        objectMapper.readTree(
	            mockMvc
	                .perform(
	                    get("/api/production/v1/production-delivery-packages/by-case/{caseId}", seed.caseId())
	                        .header("Authorization", bearerToken()))
	                .andExpect(status().isOk())
	                .andExpect(jsonPath("$.plateReleasePrintItems.length()", is(2)))
	                .andReturn()
	                .getResponse()
	                .getContentAsString());
	    long skuItemId = initialBody.get("skuItems").get(0).get("skuItemId").asLong();
	    long boxPrintItemId = initialBody.get("plateReleasePrintItems").get(0).get("printItemId").asLong();

	    mockMvc
	        .perform(
	            put("/api/production/v1/production-delivery-packages/{packageId}", packageId)
	                .header("Authorization", bearerToken())
	                .contentType("application/json")
	                .content(
		                    """
		                    {
		                      "labelTitle": "V9専用ラベルタイトル",
		                      "productionNote": "生産メモ",
	                      "deliveryNote": "納品メモ",
	                      "releaseType": "NEW",
	                      "deliveryNoteType": "TEMPORARY",
	                      "customCartonLabelRequired": false
	                    }
	                    """))
	        .andExpect(status().isOk())
	        .andExpect(jsonPath("$.labelTitle", is("V9専用ラベルタイトル")))
	        .andExpect(jsonPath("$.productName", is("Test Product")));

	    mockMvc
	        .perform(
	            put("/api/production/v1/production-delivery-packages/{packageId}/sku-items", packageId)
	                .header("Authorization", bearerToken())
	                .contentType("application/json")
	                .content(
	                    """
	                    {
	                      "items": [
	                        {
	                          "skuItemId": %d,
	                          "sourceSampleItemId": %d,
	                          "sortOrder": 10,
	                          "skuCode": "SKU-V9",
	                          "janCode": "JAN-KEEP",
	                          "priceLabelCode": "PT-V9-001",
	                          "patternName": "柄A",
	                          "productName": "Test Product",
	                          "massProductionQuantity": 1200,
	                          "sampleTcpQuantity": 5,
	                          "sampleLicensorQuantity": 15,
	                          "extraQuantity": 0,
	                          "cartonPackingQuantity": 50,
	                          "isAddedAfterProof": false,
	                          "excludedFromProduction": false
	                        }
	                      ]
	                    }
	                    """
	                        .formatted(skuItemId, seed.sampleItemId())))
	        .andExpect(status().isOk())
	        .andExpect(jsonPath("$.skuItems[0].priceLabelCode", is("PT-V9-001")))
	        .andExpect(jsonPath("$.skuItems[0].manufacturingTotalQuantity", is(1200)));

	    jdbcTemplate.update(
	        """
	        insert into business_files
	          (biz_type, biz_id, case_id, file_type, file_name, file_url)
	        values ('production_delivery_package', ?, ?, 'plate_release_artwork', '柄A-下版後生産資料.pdf', '/files/v9-artwork.pdf')
	        """,
	        String.valueOf(packageId),
	        seed.caseId());
	    mockMvc
	        .perform(
	            put("/api/production/v1/production-delivery-packages/{packageId}/plate-release-print-items", packageId)
	                .header("Authorization", bearerToken())
	                .contentType("application/json")
	                .content(
	                    """
	                    {
	                      "items": [
	                        {
	                          "printItemId": %d,
	                          "itemType": "BOX",
	                          "itemName": "外箱BOX",
	                          "customerConfirmationStatus": "確認済",
	                          "orderMethod": "メール",
	                          "orderStatus": "発注済",
	                          "orderedDate": "2026-05-19",
	                          "remark": "メールで下单",
	                          "sortOrder": 10
	                        }
	                      ]
	                    }
	                    """
	                        .formatted(boxPrintItemId)))
	        .andExpect(status().isOk())
	        .andExpect(jsonPath("$.plateReleasePrintItems[0].itemName", is("外箱BOX")))
	        .andExpect(jsonPath("$.plateReleasePrintItems[0].customerConfirmationStatus", is("確認済")))
	        .andExpect(jsonPath("$.plateReleasePrintItems[0].orderMethod", is("メール")));

	    jdbcTemplate.update(
	        """
	        insert into business_files
	          (biz_type, biz_id, case_id, file_type, file_name, file_url)
	        values ('production_plate_release_print_item', ?, ?, 'order_transmission_evidence', 'BOX-送信控え.pdf', '/files/box-evidence.pdf')
	        """,
	        String.valueOf(boxPrintItemId),
	        seed.caseId());

	    mockMvc
	        .perform(
	            get("/api/production/v1/production-delivery-packages/by-case/{caseId}", seed.caseId())
	                .header("Authorization", bearerToken()))
	        .andExpect(status().isOk())
	        .andExpect(jsonPath("$.skuItems[0].plateReleaseFiles[0].bizType", is("production_delivery_package")))
	        .andExpect(jsonPath("$.skuItems[0].plateReleaseFiles[0].fileType", is("plate_release_artwork")))
	        .andExpect(jsonPath("$.plateReleasePrintItems[0].evidenceFiles[0].bizType", is("production_plate_release_print_item")))
	        .andExpect(jsonPath("$.plateReleasePrintItems[0].evidenceFiles[0].fileType", is("order_transmission_evidence")));

	    mockMvc
	        .perform(
	            get("/api/production/v1/production-delivery-packages/{packageId}/outputs?target=IN_HOUSE_FACTORY", packageId)
	                .header("Authorization", bearerToken()))
	        .andExpect(status().isOk())
	        .andExpect(jsonPath("$.target", is("IN_HOUSE_FACTORY")))
	        .andExpect(jsonPath("$.showManufacturingPrice", is(true)))
	        .andExpect(jsonPath("$.labelTitle", is("V9専用ラベルタイトル")))
	        .andExpect(jsonPath("$.items[0].priceLabelCode", is("PT-V9-001")))
	        .andExpect(jsonPath("$.items[0].manufacturingUnitPrice", is(12.34)))
	        .andExpect(jsonPath("$.items[0].manufacturingAmount", is(14808.00)));

	    mockMvc
	        .perform(
	            get("/api/production/v1/production-delivery-packages/{packageId}/outputs?target=THIRD_PARTY", packageId)
	                .header("Authorization", bearerToken()))
	        .andExpect(status().isOk())
	        .andExpect(jsonPath("$.target", is("THIRD_PARTY")))
	        .andExpect(jsonPath("$.showManufacturingPrice", is(false)))
	        .andExpect(jsonPath("$.items[0].manufacturingUnitPrice").doesNotExist())
	        .andExpect(jsonPath("$.items[0].manufacturingAmount").doesNotExist());
	  }

  @Test
  void deletesProductionSkuItemFromPatternBreakdown() throws Exception {
    ProofSeed seed = seedProof("PROOF_APPROVED");
    insertFeedback(seed, "OK", null);
    long packageId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_delivery_packages
          (production_delivery_package_id, case_id, source_proof_request_id, package_status)
        values (?, ?, ?, 'WAITING_PRODUCTION_ORDER')
        """,
        packageId,
        seed.caseId(),
        seed.proofId());

    JsonNode initialBody =
        objectMapper.readTree(
            mockMvc
                .perform(
                    get("/api/production/v1/production-delivery-packages/by-case/{caseId}", seed.caseId())
                        .header("Authorization", bearerToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.skuItems.length()", is(1)))
                .andReturn()
                .getResponse()
                .getContentAsString());
    long skuItemId = initialBody.get("skuItems").get(0).get("skuItemId").asLong();
    jdbcTemplate.update(
        """
        insert into business_files
          (biz_type, biz_id, case_id, file_type, file_name, file_url)
        values ('production_delivery_package', ?, ?, 'plate_release_artwork', '柄A-下版後生産資料.pdf', '/files/v29-artwork.pdf')
        """,
        String.valueOf(packageId),
        seed.caseId());

    mockMvc
        .perform(
            delete("/api/production/v1/production-delivery-packages/{packageId}/sku-items/{skuItemId}", packageId, skuItemId)
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.skuItems.length()", is(0)));

    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                "select excluded_from_production from production_sku_items where production_sku_item_id = ?",
                Boolean.class,
                skuItemId))
        .isTrue();
    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                """
                select count(*)
                from production_delivery_plan_items i
                join production_delivery_plans p on p.production_delivery_plan_id = i.delivery_plan_id
                where p.package_id = ?
                  and i.sku_item_id = ?
                """,
                Long.class,
                packageId,
                skuItemId))
        .isEqualTo(0L);
    org.assertj.core.api.Assertions.assertThat(
            jdbcTemplate.queryForObject(
                """
                select count(*) from business_files
                where biz_type = 'production_delivery_package'
                  and biz_id = ?
                  and file_type = 'plate_release_artwork'
                """,
                Long.class,
                String.valueOf(packageId)))
        .isEqualTo(1L);
  }

  @Test
  void productionPackageStatusWritesCaseHistoryAndRejectsNonSelfFactoryShipment() throws Exception {
    ProofSeed seed = seedProof("PROOF_APPROVED");
    long packageId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_delivery_packages
          (production_delivery_package_id, case_id, source_proof_request_id, package_status)
        values (?, ?, ?, 'PRODUCTION_IN_PROGRESS')
        """,
        packageId,
        seed.caseId(),
        seed.proofId());
    jdbcTemplate.update(
        """
        insert into production_routes (package_id, production_route_type, factory_name)
        values (?, 'IN_HOUSE_FACTORY', '自社工場')
        """,
        packageId);

    mockMvc
        .perform(
            post("/api/production/v1/production-delivery-packages/{packageId}/status", packageId)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content("{\"status\": \"SHIPPED\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.caseStatus", is("SHIPPED")))
        .andExpect(jsonPath("$.packageStatus", is("SHIPPED")));

    Long historyCount =
        jdbcTemplate.queryForObject(
            """
            select count(*)
            from core_case_status_history
            where case_id = ?
              and from_status = 'PROOF_APPROVED'
              and to_status = 'SHIPPED'
              and reason = '工場発送済み'
              and related_document_type = 'production_delivery_package'
              and related_document_id = ?
            """,
            Long.class,
            seed.caseId(),
            String.valueOf(packageId));
	    org.assertj.core.api.Assertions.assertThat(historyCount).isEqualTo(1L);

	    ProofSeed legacySelfFactorySeed = seedProof("PRODUCTION_IN_PROGRESS");
	    long legacySelfFactoryPackageId = IDS.incrementAndGet();
	    jdbcTemplate.update(
	        """
	        insert into production_delivery_packages
	          (production_delivery_package_id, case_id, source_proof_request_id, package_status)
	        values (?, ?, ?, 'PRODUCTION_IN_PROGRESS')
	        """,
	        legacySelfFactoryPackageId,
	        legacySelfFactorySeed.caseId(),
	        legacySelfFactorySeed.proofId());
	    jdbcTemplate.update(
	        """
	        insert into production_routes (package_id, factory_id, factory_name)
	        values (?, 101, '東京第一工場')
	        """,
	        legacySelfFactoryPackageId);

	    mockMvc
	        .perform(
	            post("/api/production/v1/production-delivery-packages/{packageId}/status", legacySelfFactoryPackageId)
	                .header("Authorization", bearerToken())
	                .contentType("application/json")
	                .content("{\"status\": \"SHIPPED\"}"))
	        .andExpect(status().isOk())
	        .andExpect(jsonPath("$.route.productionRouteType", is("IN_HOUSE_FACTORY")))
	        .andExpect(jsonPath("$.caseStatus", is("SHIPPED")));

	    ProofSeed cancelSeed = seedProof("PRODUCTION_IN_PROGRESS");
	    long cancelPackageId = IDS.incrementAndGet();
	    jdbcTemplate.update(
	        """
	        insert into production_delivery_packages
	          (production_delivery_package_id, case_id, source_proof_request_id, package_status)
	        values (?, ?, ?, 'PRODUCTION_IN_PROGRESS')
	        """,
	        cancelPackageId,
	        cancelSeed.caseId(),
	        cancelSeed.proofId());
	    jdbcTemplate.update(
	        """
	        insert into production_routes (package_id, production_route_type, factory_name)
	        values (?, 'IN_HOUSE_FACTORY', '自社工場')
	        """,
	        cancelPackageId);

	    mockMvc
	        .perform(
	            post("/api/production/v1/production-delivery-packages/{packageId}/status", cancelPackageId)
	                .header("Authorization", bearerToken())
	                .contentType("application/json")
	                .content("{\"status\": \"LOST_OR_CANCELLED\"}"))
	        .andExpect(status().isOk())
	        .andExpect(jsonPath("$.caseStatus", is("LOST_OR_CANCELLED")))
	        .andExpect(jsonPath("$.packageStatus", is("LOST_OR_CANCELLED")));

	    Long cancelHistoryCount =
	        jdbcTemplate.queryForObject(
	            """
	            select count(*)
	            from core_case_status_history
	            where case_id = ?
	              and from_status = 'PRODUCTION_IN_PROGRESS'
	              and to_status = 'LOST_OR_CANCELLED'
	              and reason = '工場取消'
	              and related_document_type = 'production_delivery_package'
	              and related_document_id = ?
	            """,
	            Long.class,
	            cancelSeed.caseId(),
	            String.valueOf(cancelPackageId));
	    org.assertj.core.api.Assertions.assertThat(cancelHistoryCount).isEqualTo(1L);

	    ProofSeed outsourcedSeed = seedProof("PROOF_APPROVED");
    long outsourcedPackageId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_delivery_packages
          (production_delivery_package_id, case_id, source_proof_request_id, package_status)
        values (?, ?, ?, 'PRODUCTION_IN_PROGRESS')
        """,
        outsourcedPackageId,
        outsourcedSeed.caseId(),
        outsourcedSeed.proofId());
    jdbcTemplate.update(
        """
        insert into production_routes (package_id, production_route_type, factory_name)
        values (?, 'OUTSOURCED_FACTORY', '外部委託工場')
        """,
        outsourcedPackageId);

    mockMvc
        .perform(
            post("/api/production/v1/production-delivery-packages/{packageId}/status", outsourcedPackageId)
                .header("Authorization", bearerToken())
                .contentType("application/json")
                .content("{\"status\": \"SHIPPED\"}"))
        .andExpect(status().isBadRequest());
  }

	  @Test
	  void productionContactAggregatesSkuItemsByOriginalReproofStyleChain() throws Exception {
    ProofSeed seed = seedProof("PROOF_APPROVED");
    long okFirstRoundSampleItemId = insertSampleItem(seed.proofId(), seed.caseId(), "柄B");
    ProofSeed okFirstRoundSeed =
        new ProofSeed(seed.caseId(), seed.artworkDataId(), seed.proofId(), seed.proofNo(), okFirstRoundSampleItemId, firstColorCandidateId(okFirstRoundSampleItemId));
    insertFeedback(okFirstRoundSeed, "OK", null);
    jdbcTemplate.update(
        """
        insert into production_proof_sample_stock_movements
          (proof_request_id, sample_item_id, case_id, movement_type, destination_name, quantity)
        values
          (?, ?, ?, 'INTERNAL_DISTRIBUTION', 'ARCHIVE', 4),
          (?, ?, ?, 'CUSTOMER_SEND', 'Customer', 16)
        """,
        seed.proofId(),
        seed.sampleItemId(),
        seed.caseId(),
        seed.proofId(),
        seed.sampleItemId(),
        seed.caseId());
    jdbcTemplate.update(
        """
        insert into production_proof_sample_stock_movements
          (proof_request_id, sample_item_id, case_id, movement_type, destination_name, quantity)
        values
          (?, ?, ?, 'INTERNAL_DISTRIBUTION', 'ARCHIVE', 2),
          (?, ?, ?, 'CUSTOMER_SEND', 'Customer', 18)
        """,
        seed.proofId(),
        okFirstRoundSampleItemId,
        seed.caseId(),
        seed.proofId(),
        okFirstRoundSampleItemId,
        seed.caseId());
    long reproofId = IDS.incrementAndGet();
    long reproofSampleItemId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_proof_requests
          (proof_request_id, case_id, artwork_data_id, management_no, product_name, status, round_no, previous_proof_id)
        values (?, ?, ?, ?, 'Test Product', 'PROOF_APPROVED', 2, ?)
        """,
        reproofId,
        seed.caseId(),
        seed.artworkDataId(),
        seed.proofNo() + "-R2",
        seed.proofId());
    jdbcTemplate.update(
        """
        insert into production_proof_sample_items
          (sample_item_id, proof_request_id, case_id, source_sample_item_id, item_name,
           customer_requirement, customer_file_id, planned_quantity, status, sort_order)
        values (?, ?, ?, ?, '柄A 再校正改名', '顧客要望', 22222, 5, 'PLANNED', 10)
        """,
        reproofSampleItemId,
        reproofId,
        seed.caseId(),
        seed.sampleItemId());
    jdbcTemplate.update(
        """
        insert into production_proof_sample_stock_movements
          (proof_request_id, sample_item_id, case_id, movement_type, destination_name, quantity)
        values
          (?, ?, ?, 'INTERNAL_DISTRIBUTION', 'SALES', 4),
          (?, ?, ?, 'CUSTOMER_SEND', 'Customer', 16)
        """,
        reproofId,
        reproofSampleItemId,
        seed.caseId(),
        reproofId,
        reproofSampleItemId,
        seed.caseId());
    jdbcTemplate.update(
        """
        insert into production_proof_sample_feedback_items
          (proof_request_id, sample_item_id, case_id, decision, reason)
        values (?, ?, ?, 'OK', null)
        """,
        reproofId,
        reproofSampleItemId,
        seed.caseId());
    long packageId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_delivery_packages
          (production_delivery_package_id, case_id, source_proof_request_id, package_status)
        values (?, ?, ?, 'WAITING_PRODUCTION_ORDER')
        """,
        packageId,
        seed.caseId(),
        reproofId);

    mockMvc
        .perform(
            get("/api/production/v1/production-delivery-packages/by-case/{caseId}", seed.caseId())
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.skuItems.length()", is(2)))
        .andExpect(jsonPath("$.colorPrintInstruction", containsString("校正OK柄")))
        .andExpect(jsonPath("$.colorPrintInstruction", containsString("柄A")))
        .andExpect(jsonPath("$.colorPrintInstruction", containsString("柄B")))
        .andExpect(jsonPath("$.skuItems[*].patternName", hasItems("柄A", "柄B")))
        .andExpect(jsonPath("$.skuItems[0].patternName", is("柄A")))
        .andExpect(jsonPath("$.skuItems[0].sourceDesignFileId", is(22222)))
        .andExpect(jsonPath("$.skuItems[0].proofSampleAttemptCount", is(2)))
        .andExpect(jsonPath("$.skuItems[0].proofInternalDistributionQuantity", is(8)))
        .andExpect(jsonPath("$.skuItems[0].proofCustomerSendQuantity", is(32)))
        .andExpect(jsonPath("$.skuItems[0].manufacturingTotalQuantity", is(0)))
        .andExpect(jsonPath("$.skuItems[1].patternName", is("柄B")))
        .andExpect(jsonPath("$.skuItems[1].proofSampleAttemptCount", is(1)))
        .andExpect(jsonPath("$.skuItems[1].proofInternalDistributionQuantity", is(2)))
        .andExpect(jsonPath("$.skuItems[1].proofCustomerSendQuantity", is(18)))
        .andExpect(jsonPath("$.skuItems[1].manufacturingTotalQuantity", is(0)));
  }

  @Test
  void productionContactKeepsManualColorPrintInstruction() throws Exception {
    ProofSeed seed = seedProof("PROOF_APPROVED");
    insertFeedback(seed, "OK", null);
    long packageId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_delivery_packages
          (production_delivery_package_id, case_id, source_proof_request_id, package_status, color_print_instruction)
        values (?, ?, ?, 'WAITING_PRODUCTION_ORDER', '手入力の色味指定')
        """,
        packageId,
        seed.caseId(),
        seed.proofId());

    mockMvc
        .perform(
            get("/api/production/v1/production-delivery-packages/by-case/{caseId}", seed.caseId())
                .header("Authorization", bearerToken()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.colorPrintInstruction", is("手入力の色味指定")));
  }

  private String bearerToken() {
    return "Bearer "
        + jwtService.issue(
            new CurrentUser(1L, "test-admin", "Test Admin", "ADMIN", "ADMIN", "OEM", null));
  }

  private ReprintSourcePackageSeed seedReprintSourcePackage() {
    ProofSeed seed = seedProof("COMPLETED");
    long packageId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_delivery_packages
          (production_delivery_package_id, case_id, source_proof_request_id, package_status,
           production_note, delivery_note, release_type)
        values (?, ?, ?, 'PRODUCTION_COMPLETED', '前回生産メモ', '前回納品メモ', 'NEW')
        """,
        packageId,
        seed.caseId(),
        seed.proofId());
    jdbcTemplate.update(
        """
        insert into production_product_specifications
          (package_id, source_proof_request_id, product_type, pattern_count)
        values (?, ?, 'アクリル', 2)
        """,
        packageId,
        seed.proofId());
    jdbcTemplate.update(
        """
        insert into production_routes (package_id, production_route_type, factory_name)
        values (?, 'IN_HOUSE_FACTORY', '前回工場')
        """,
        packageId);
    long skuAId = IDS.incrementAndGet();
    long skuBId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_sku_items
          (production_sku_item_id, package_id, source_sample_item_id, sort_order, sku_code, pattern_name, product_name,
           mass_production_quantity, manufacturing_total_quantity, excluded_from_production)
        values
          (?, ?, ?, 10, 'SKU-A', '柄A', '再版商品A', 1000, 1000, false),
          (?, ?, null, 20, 'SKU-B', '柄B', '再版商品B', 800, 800, false)
        """,
        skuAId,
        packageId,
        seed.sampleItemId(),
        skuBId,
        packageId);
    long addressId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_delivery_addresses
          (production_delivery_address_id, package_id, address_type, recipient_company)
        values (?, ?, 'MASS_PRODUCTION', '前回納品先')
        """,
        addressId,
        packageId);
    long planId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_delivery_plans
          (production_delivery_plan_id, package_id, delivery_type, delivery_address_id, status)
        values (?, ?, 'MASS_PRODUCTION', ?, 'PLANNED')
        """,
        planId,
        packageId,
        addressId);
    jdbcTemplate.update(
        """
        insert into production_delivery_plan_items
          (delivery_plan_id, sku_item_id, quantity, label_required)
        values
          (?, ?, 1000, true),
          (?, ?, 800, true)
        """,
        planId,
        skuAId,
        planId,
        skuBId);
    return new ReprintSourcePackageSeed(seed.caseId(), packageId, skuAId, skuBId);
  }

  private ProofSeed seedProof(String status) {
    long caseId = IDS.incrementAndGet();
    long artworkId = IDS.incrementAndGet();
    long proofId = IDS.incrementAndGet();
    String proofNo = "PR-TEST-" + proofId;
    jdbcTemplate.update(
        """
        insert into core_cases (case_id, case_no, customer_name, status, product_name, product_category)
        values (?, ?, 'Test Customer', ?, 'Test Product', 'アクリル')
        """,
        caseId,
        "QF-TEST-" + caseId,
        status);
    jdbcTemplate.update(
        """
        insert into production_artwork_data
          (artwork_data_id, case_id, product_name, artwork_data_url)
        values (?, ?, 'Test Product', 'smb://test/artwork')
        """,
        artworkId,
        caseId);
    jdbcTemplate.update(
        """
        insert into production_proof_requests
          (proof_request_id, case_id, artwork_data_id, management_no, product_name, status, round_no)
        values (?, ?, ?, ?, 'Test Product', ?, 1)
        """,
        proofId,
        caseId,
        artworkId,
        proofNo,
        status);
    jdbcTemplate.update(
        """
        insert into production_proof_handoffs
          (proof_request_id, case_id, prepress_status, factory_share_status, assignee_name,
           sample_factory_type, sample_factory_id, production_factory_type, production_factory_id,
           factories_same_flag, factory_selection_note)
        values (?, ?, '制版依頼済み', '工場共有済み', 'Factory',
                '自社工場', 101, '外包工場', 202, false, '初回と同じ工場選択を再校正へ引き継ぐ')
        """,
        proofId,
        caseId);
    long sampleItemId = insertSampleItem(proofId, caseId, "柄A");
    insertRequiredArtworkFormValues(proofId);
    return new ProofSeed(caseId, artworkId, proofId, proofNo, sampleItemId, firstColorCandidateId(sampleItemId));
  }

  private void insertRequiredArtworkFormValues(long proofId) {
    jdbcTemplate.update(
        """
        insert into production_proof_request_values
          (proof_request_id, template_id, field_key, field_label, value_type, value_text, sort_order)
        values
          (?, 1, 'customerArtworkReceivedAt', '入稿メール受領日', 'date', '2026-05-21', 10),
          (?, 1, 'customerArtworkSourceUrl', '顧客原稿リンク', 'input', 'https://drive.example.com/proof-artwork', 20),
          (?, 1, 'customerArtworkFileList', '受領ファイル一覧', 'textarea', 'official.ai\ncolors.pdf', 30)
        """,
        proofId,
        proofId,
        proofId);
  }

  private long insertSampleItem(long proofId, long caseId, String itemName) {
    long sampleItemId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_proof_sample_items
          (sample_item_id, proof_request_id, case_id, item_name, customer_requirement, planned_quantity, status, sort_order)
        values (?, ?, ?, ?, '顧客要望', 5, 'PLANNED', ?)
        """,
        sampleItemId,
        proofId,
        caseId,
        itemName,
        (int) (sampleItemId % 1000));
    insertColorCandidate(sampleItemId, proofId, caseId, "標準色", 5, true);
    return sampleItemId;
  }

  private void insertColorCandidate(
      long sampleItemId, long proofId, long caseId, String colorName, int plannedQuantity, boolean finalSelected) {
    jdbcTemplate.update(
        """
        insert into production_proof_sample_item_colors
          (sample_item_id, proof_request_id, case_id, color_name, planned_quantity, final_selected, sort_order)
        values (?, ?, ?, ?, ?, ?, 10)
        """,
        sampleItemId,
        proofId,
        caseId,
        colorName,
        plannedQuantity,
        finalSelected);
  }

  private long firstColorCandidateId(long sampleItemId) {
    return jdbcTemplate.queryForObject(
        """
        select color_candidate_id
        from production_proof_sample_item_colors
        where sample_item_id = ?
        order by sort_order, color_candidate_id
        limit 1
        """,
        Long.class,
        sampleItemId);
  }

  private long colorCandidateIdByName(long sampleItemId, String colorName) {
    return jdbcTemplate.queryForObject(
        """
        select color_candidate_id
        from production_proof_sample_item_colors
        where sample_item_id = ?
          and color_name = ?
        """,
        Long.class,
        sampleItemId,
        colorName);
  }

  private void insertShipment(ProofSeed seed, String destinationType, int quantity) {
    jdbcTemplate.update(
        """
        insert into production_proof_sample_shipments
          (proof_request_id, sample_item_id, color_candidate_id, color_name, case_id, destination_type, recipient_name, quantity)
        values (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        seed.proofId(),
        seed.sampleItemId(),
        seed.colorCandidateId(),
        "標準色",
        seed.caseId(),
        destinationType,
        destinationType,
        quantity);
  }

  private void insertFeedback(ProofSeed seed, String decision, String reason) {
    jdbcTemplate.update(
        """
        insert into production_proof_sample_feedback_items
          (proof_request_id, sample_item_id, case_id, decision, reason)
        values (?, ?, ?, ?, ?)
        """,
        seed.proofId(),
        seed.sampleItemId(),
        seed.caseId(),
        decision,
        reason);
  }

  private void insertSuppliedMaterial(ProofSeed seed) {
    insertSuppliedMaterial(seed.proofId(), seed.caseId(), 12, "初回工場登録の支給資材");
  }

  private void insertSuppliedMaterial(long proofId, long caseId, int quantity, String detailText) {
    jdbcTemplate.update(
        """
        insert into production_proof_supplied_materials
          (proof_request_id, case_id, material_name, quantity, planned_from_date, planned_to_date,
           detail_text, checked_flag, sort_order)
        values (?, ?, '支給アクリル板', ?, DATE '2026-05-10', DATE '2026-05-18',
                ?, true, 10)
        """,
        proofId,
        caseId,
        quantity,
        detailText);
  }

  private QuoteGridSource insertQuoteSuppliedMaterialSource(long caseId) {
    long quoteVersionId = IDS.incrementAndGet();
    long workbookId = IDS.incrementAndGet();
    long sheetId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        update core_cases
        set actual_quantity = 12000, expected_quantity = 12000
        where case_id = ?
        """,
        caseId);
    jdbcTemplate.update(
        """
        insert into quote_versions
          (quote_version_id, case_id, version_no, status, change_summary)
        values (?, ?, 'V1.0', '現行', 'V8 quote supplied material source')
        """,
        quoteVersionId,
        caseId);
    jdbcTemplate.update(
        """
        insert into quote_cost_grid_workbooks
          (grid_workbook_id, case_id, quote_version_id, template_version_id, status, readonly_flag)
        values (?, ?, ?, 1, 'ACTIVE', false)
        """,
        workbookId,
        caseId,
        quoteVersionId);
    jdbcTemplate.update(
        """
        insert into quote_cost_grid_workbook_sheets
          (workbook_sheet_id, grid_workbook_id, sheet_name, sheet_role, sort_order)
        values (?, ?, '12000', 'cost_quantity', 10)
        """,
        sheetId,
        workbookId);
    insertGridColumn(sheetId, "partName", "B", "品目", "text", "partName", 20);
    insertGridColumn(sheetId, "materialName", "D", "材料", "text", "materialName", 40);
    insertGridColumn(sheetId, "size", "G", "仕様", "text", "size", 70);
    insertGridColumn(sheetId, "print", "J", "印刷", "text", "print", 100);
    insertGridColumn(sheetId, "process", "Q", "加工", "text", "process", 170);
	    insertGridColumn(sheetId, "processor", "R", "発注先 / 加工方", "text", "processor", 180);
	    insertGridColumn(sheetId, "orderQtyFormula", "AC", "発注数量", "number", "orderQtyFormula", 290);
	    insertGridColumn(sheetId, "unitPrice", "AF", "製造単価", "number", "unitPrice", 320);
	    insertGridColumn(sheetId, "note", "AJ", "備考", "text", "note", 360);
    insertGridColumn(sheetId, "suppliedMaterialFlag", "AS", "支給資材", "boolean", "suppliedMaterialFlag", 450);

    insertQuoteSourceRow(sheetId, "backing", 13, "台紙", true);
    insertQuoteSourceRow(sheetId, "opp", 19, "OPP袋", false);
    return new QuoteGridSource(workbookId, "12000", "backing");
  }

  private void insertGridColumn(
      long sheetId, String columnKey, String columnRef, String label, String valueType, String sourceField, int sortOrder) {
    jdbcTemplate.update(
        """
        insert into quote_cost_grid_workbook_columns
          (workbook_sheet_id, column_key, column_ref, label, value_type, source_field, editable, sensitive_flag, sort_order)
        values (?, ?, ?, ?, ?, ?, true, false, ?)
        """,
        sheetId,
        columnKey,
        columnRef,
        label,
        valueType,
        sourceField,
        sortOrder);
  }

  private void insertQuoteSourceRow(long sheetId, String rowKey, int rowNo, String label, boolean suppliedMaterial) {
    jdbcTemplate.update(
        """
        insert into quote_cost_grid_workbook_rows
          (workbook_sheet_id, row_key, row_no, label, sort_order)
        values (?, ?, ?, ?, ?)
        """,
        sheetId,
        rowKey,
        rowNo,
        label,
        rowNo);
    insertGridCell(sheetId, rowKey, "partName", "B" + rowNo, label);
    insertGridCell(sheetId, rowKey, "materialName", "D" + rowNo, rowKey.equals("backing") ? "カード210g/㎡" : "OPP #40 クリア");
    insertGridCell(sheetId, rowKey, "size", "G" + rowNo, rowKey.equals("backing") ? "90×140" : "CH-17");
    insertGridCell(sheetId, rowKey, "print", "J" + rowNo, rowKey.equals("backing") ? "4C/0C" : "");
    insertGridCell(sheetId, rowKey, "process", "Q" + rowNo, rowKey.equals("backing") ? "断裁 / 裏スリット" : "袋詰め");
	    insertGridCell(sheetId, rowKey, "processor", "R" + rowNo, rowKey.equals("backing") ? "資料" : "包装工場");
	    insertGridCell(sheetId, rowKey, "orderQtyFormula", "AC" + rowNo, rowKey.equals("backing") ? "12000" : "12000");
	    insertGridCell(sheetId, rowKey, "unitPrice", "AF" + rowNo, rowKey.equals("backing") ? "12.34" : "5.67");
	    insertGridCell(sheetId, rowKey, "note", "AJ" + rowNo, rowKey.equals("backing") ? "見積備考" : "未チェック行");
    insertGridCell(sheetId, rowKey, "suppliedMaterialFlag", "AS" + rowNo, suppliedMaterial ? "true" : "false");
  }

  private void insertGridCell(long sheetId, String rowKey, String columnKey, String cellRef, String value) {
    jdbcTemplate.update(
        """
        insert into quote_cost_grid_workbook_cells
          (workbook_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
           raw_value, calculated_value, editable, sensitive_flag, overridden, sort_order)
        values (?, ?, ?, ?, 'input', 'text', ?, ?, true, false, false, 0)
        """,
        sheetId,
        rowKey,
        columnKey,
        cellRef,
        value,
        value);
  }

  private long insertProofRound(
      long caseId, long artworkId, String status, int roundNo, long previousProofId, String parentProofNo) {
    long proofId = IDS.incrementAndGet();
    jdbcTemplate.update(
        """
        insert into production_proof_requests
          (proof_request_id, case_id, artwork_data_id, management_no, product_name, status, round_no, previous_proof_id, parent_proof_no)
        values (?, ?, ?, ?, 'Test Product', ?, ?, ?, ?)
        """,
        proofId,
        caseId,
        artworkId,
        "PR-TEST-" + proofId,
        status,
        roundNo,
        previousProofId,
        parentProofNo);
    jdbcTemplate.update(
        """
        insert into production_proof_handoffs
          (proof_request_id, case_id, prepress_status, factory_share_status, assignee_name)
        values (?, ?, '未依頼', '未共有', 'Sales')
        """,
        proofId,
        caseId);
    return proofId;
  }

  private record ProofSeed(
      long caseId, long artworkDataId, long proofId, String proofNo, long sampleItemId, long colorCandidateId) {}

  private record ReprintSourcePackageSeed(long caseId, long packageId, long skuAId, long skuBId) {}

  private record QuoteGridSource(long workbookId, String sheetName, String rowKey) {}
}
