package com.drcoffee.tcperp.quote;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "com.drcoffee.tcperp")
public class TcpQuoteApiApplication {
  public static void main(String[] args) {
    SpringApplication.run(TcpQuoteApiApplication.class, args);
  }
}
