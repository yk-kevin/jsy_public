package com.drcoffee.tcperp.quote.api;

import com.drcoffee.tcperp.quote.application.QuoteService;
import com.drcoffee.tcperp.quote.domain.CostCalculation;
import com.drcoffee.tcperp.quote.domain.QuoteConfirmation;
import com.drcoffee.tcperp.quote.domain.QuoteDocument;
import com.drcoffee.tcperp.quote.domain.QuoteInstruction;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/quote/v1")
class QuoteController {
  private final QuoteService quoteService;

  QuoteController(QuoteService quoteService) {
    this.quoteService = quoteService;
  }

  @PostMapping("/instructions")
  @ResponseStatus(HttpStatus.CREATED)
  QuoteInstruction createInstruction(@Valid @RequestBody QuoteInstructionRequest request) {
    return quoteService.createInstruction(request);
  }

  @PostMapping("/cost-calculations")
  @ResponseStatus(HttpStatus.CREATED)
  CostCalculation createCostCalculation(@Valid @RequestBody CostCalculationRequest request) {
    return quoteService.createCostCalculation(request);
  }

  @PostMapping("/quote-documents")
  @ResponseStatus(HttpStatus.CREATED)
  QuoteDocument createQuoteDocument(@Valid @RequestBody CreateQuoteDocumentRequest request) {
    return quoteService.createQuoteDocument(request);
  }

  @GetMapping("/quote-documents/{quoteDocumentId}")
  QuoteDocument getQuoteDocument(@PathVariable long quoteDocumentId) {
    return quoteService.getQuoteDocument(quoteDocumentId);
  }

  @GetMapping("/customer-confirmations/{token}")
  QuoteConfirmation getConfirmation(@PathVariable String token) {
    return quoteService.getConfirmation(token);
  }

  @PostMapping("/customer-confirmations/{token}/responses")
  QuoteConfirmation respond(
      @PathVariable String token, @Valid @RequestBody QuoteConfirmationResponseRequest request) {
    return quoteService.respond(token, request);
  }
}
