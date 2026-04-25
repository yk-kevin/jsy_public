package com.drcoffee.tcperp.deliveryfinance;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "com.drcoffee.tcperp")
public class TcpDeliveryFinanceApiApplication {
  public static void main(String[] args) {
    SpringApplication.run(TcpDeliveryFinanceApiApplication.class, args);
  }
}
