package com.drcoffee.tcperp.platform;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "com.drcoffee.tcperp")
public class TcpPlatformApiApplication {
  public static void main(String[] args) {
    SpringApplication.run(TcpPlatformApiApplication.class, args);
  }
}
