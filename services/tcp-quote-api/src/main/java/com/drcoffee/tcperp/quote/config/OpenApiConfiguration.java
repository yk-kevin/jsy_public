package com.drcoffee.tcperp.quote.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class OpenApiConfiguration {
  @Bean
  OpenAPI quoteOpenApi() {
    return new OpenAPI()
        .info(new Info().title("TCP Quote API").version("v1").description("見積、原価、报价确认"));
  }
}
