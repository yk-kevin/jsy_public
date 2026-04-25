package com.drcoffee.tcperp.deliveryfinance.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class OpenApiConfiguration {
  @Bean
  OpenAPI deliveryFinanceOpenApi() {
    return new OpenAPI()
        .info(new Info().title("TCP Delivery Finance API").version("v1").description("納品、仕入、アラジン"));
  }
}
