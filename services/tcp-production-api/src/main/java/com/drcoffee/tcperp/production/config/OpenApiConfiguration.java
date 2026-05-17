package com.drcoffee.tcperp.production.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class OpenApiConfiguration {
  @Bean
  OpenAPI productionOpenApi() {
    return new OpenAPI()
        .info(new Info().title("TCP Production API").version("v1").description("仕様、校正、下版、生産"));
  }
}
