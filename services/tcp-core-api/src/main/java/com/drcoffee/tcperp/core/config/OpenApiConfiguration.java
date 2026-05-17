package com.drcoffee.tcperp.core.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class OpenApiConfiguration {
  @Bean
  OpenAPI coreOpenApi() {
    return new OpenAPI()
        .info(new Info().title("TCP Core API").version("v1").description("案件、ステータス管理、業務履歴"));
  }
}
