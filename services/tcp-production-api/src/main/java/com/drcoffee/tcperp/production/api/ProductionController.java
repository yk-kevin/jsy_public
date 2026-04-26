package com.drcoffee.tcperp.production.api;

import com.drcoffee.tcperp.production.application.ProductionService;
import com.drcoffee.tcperp.production.domain.ArtworkData;
import com.drcoffee.tcperp.production.domain.ProofAsset;
import com.drcoffee.tcperp.production.domain.ProofConfirmation;
import com.drcoffee.tcperp.production.domain.ProofRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/production/v1")
class ProductionController {
  private final ProductionService productionService;

  ProductionController(ProductionService productionService) {
    this.productionService = productionService;
  }

  @GetMapping("/cases/{caseId}/artwork-data")
  List<ArtworkData> listArtworkData(@PathVariable("caseId") long caseId) {
    return productionService.listArtworkDataByCase(caseId);
  }

  @PostMapping("/artwork-data")
  @ResponseStatus(HttpStatus.CREATED)
  ArtworkData createArtworkData(@Valid @RequestBody CreateArtworkDataRequest request) {
    return productionService.createArtworkData(request);
  }

  @GetMapping("/cases/{caseId}/proof-requests")
  List<ProofRequest> listProofRequests(@PathVariable("caseId") long caseId) {
    return productionService.listProofRequestsByCase(caseId);
  }

  @PostMapping("/proof-requests")
  @ResponseStatus(HttpStatus.CREATED)
  ProofRequest createProofRequest(@Valid @RequestBody CreateProofRequestRequest request) {
    return productionService.createProofRequest(request);
  }

  @GetMapping("/cases/{caseId}/proof-assets")
  List<ProofAsset> listProofAssets(@PathVariable("caseId") long caseId) {
    return productionService.listProofAssetsByCase(caseId);
  }

  @PostMapping("/proof-assets")
  @ResponseStatus(HttpStatus.CREATED)
  ProofAsset createProofAsset(@Valid @RequestBody CreateProofAssetRequest request) {
    return productionService.createProofAsset(request);
  }

  @GetMapping("/proof-confirmations/{token}")
  ProofConfirmation getProofConfirmation(@PathVariable("token") String token) {
    return productionService.getProofConfirmation(token);
  }

  @PostMapping("/proof-confirmations/{token}/responses")
  ProofConfirmation respondProofConfirmation(
      @PathVariable("token") String token,
      @Valid @RequestBody ProofConfirmationResponseRequest request) {
    return productionService.respondProofConfirmation(token, request);
  }
}
