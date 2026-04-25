package com.drcoffee.tcperp.production;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "com.drcoffee.tcperp")
public class TcpProductionApiApplication {
  public static void main(String[] args) {
    SpringApplication.run(TcpProductionApiApplication.class, args);
  }
}
