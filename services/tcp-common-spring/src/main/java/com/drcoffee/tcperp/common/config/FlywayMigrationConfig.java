package com.drcoffee.tcperp.common.config;

import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

@Configuration
@ConditionalOnClass(Flyway.class)
@ConditionalOnProperty(name = "spring.flyway.enabled", havingValue = "true", matchIfMissing = true)
public class FlywayMigrationConfig {
  @Bean
  @ConditionalOnMissingBean
  Flyway flyway(DataSource dataSource, Environment environment) {
    String locations = environment.getProperty("spring.flyway.locations", "classpath:db/migration");
    return Flyway.configure()
        .dataSource(dataSource)
        .locations(locations.split(","))
        .baselineOnMigrate(true)
        .baselineVersion("0")
        .load();
  }

  @Bean
  InitializingBean migrateFlyway(Flyway flyway) {
    return flyway::migrate;
  }
}
