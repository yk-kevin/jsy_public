package com.drcoffee.tcperp.platform.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class OpenApiConfiguration {
  @Bean
  OpenAPI platformOpenApi() {
    return new OpenAPI()
        .info(new Info().title("TCP Platform API").version("v1").description("権限、マスタ、ファイル、通知"));
  }
}
