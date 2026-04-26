package com.drcoffee.tcperp.production.application;

import com.drcoffee.tcperp.production.api.CreateArtworkDataRequest;
import com.drcoffee.tcperp.production.api.CreateProofAssetRequest;
import com.drcoffee.tcperp.production.api.CreateProofRequestRequest;
import com.drcoffee.tcperp.production.api.ProofConfirmationResponseRequest;
import com.drcoffee.tcperp.production.domain.ArtworkData;
import com.drcoffee.tcperp.production.domain.ProofAsset;
import com.drcoffee.tcperp.production.domain.ProofConfirmation;
import com.drcoffee.tcperp.production.domain.ProofConfirmationDecision;
import com.drcoffee.tcperp.production.domain.ProofRequest;
import com.drcoffee.tcperp.production.domain.ProofStatus;
import com.drcoffee.tcperp.production.infrastructure.JdbcProductionRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class ProductionService {
  private final JdbcProductionRepository repository;

  public ProductionService(JdbcProductionRepository repository) {
    this.repository = repository;
  }

  public List<ArtworkData> listArtworkDataByCase(long caseId) {
    return repository.listArtworkDataByCase(caseId);
  }

  public ArtworkData createArtworkData(CreateArtworkDataRequest request) {
    return repository.createArtworkData(request);
  }

  public List<ProofRequest> listProofRequestsByCase(long caseId) {
    return repository.listProofRequestsByCase(caseId);
  }

  public ProofRequest createProofRequest(CreateProofRequestRequest request) {
    repository.getArtworkData(request.artworkDataId());
    return repository.createProofRequest(request, ProofStatus.REQUESTED);
  }

  public List<ProofAsset> listProofAssetsByCase(long caseId) {
    return repository.listProofAssetsByCase(caseId);
  }

  public ProofAsset createProofAsset(CreateProofAssetRequest request) {
    repository.getProofRequest(request.proofRequestId());
    String token = UUID.randomUUID().toString().replace("-", "");
    ProofAsset asset =
        repository.createProofAsset(request, token, ProofStatus.PENDING_CUSTOMER_CONFIRMATION);
    repository.createProofConfirmation(
        asset.proofAssetId(),
        asset.proofRequestId(),
        asset.caseId(),
        token,
        ProofConfirmationDecision.PENDING,
        null);
    return asset;
  }

  public ProofConfirmation getProofConfirmation(String token) {
    return repository.getProofConfirmation(token);
  }

  public ProofConfirmation respondProofConfirmation(
      String token, ProofConfirmationResponseRequest request) {
    return repository.updateProofConfirmation(token, request.decision(), request.comment());
  }
}
