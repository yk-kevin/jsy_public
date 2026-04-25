package com.drcoffee.tcperp.core;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "com.drcoffee.tcperp")
public class TcpCoreApiApplication {
  public static void main(String[] args) {
    SpringApplication.run(TcpCoreApiApplication.class, args);
  }
}
