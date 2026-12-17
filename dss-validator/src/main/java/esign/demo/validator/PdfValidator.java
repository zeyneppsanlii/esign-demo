package esign.demo.validator;

import eu.europa.esig.dss.diagnostic.CertificateWrapper;
import eu.europa.esig.dss.diagnostic.DiagnosticData;
import eu.europa.esig.dss.diagnostic.SignatureWrapper;
import eu.europa.esig.dss.diagnostic.TimestampWrapper;
import eu.europa.esig.dss.simplereport.SimpleReport;
import eu.europa.esig.dss.validation.SignedDocumentValidator;
import eu.europa.esig.dss.validation.reports.Reports;
import java.util.List;

public final class PdfValidator {

  private PdfValidator() {}

  public static ValidationOutcome validate(ValidationRequest request) {
    SignedDocumentValidator validator = SignedDocumentValidator.fromDocument(request.pdf());
    validator.setCertificateVerifier(OfflineVerifier.create(request.trustAnchors()));
    Reports reports = validator.validateDocument();
    DiagnosticData diagnosticData = reports.getDiagnosticData();
    SimpleReport simpleReport = reports.getSimpleReport();
    List<SignatureOutcome> signatures =
        diagnosticData.getSignatures().stream()
            .map(signature -> toOutcome(signature, simpleReport))
            .toList();
    return new ValidationOutcome(signatures);
  }

  private static SignatureOutcome toOutcome(SignatureWrapper signature, SimpleReport report) {
    return new SignatureOutcome(
        signature.isSignatureIntact(),
        signature.isSignatureValid(),
        signature.getSignatureFormat(),
        report.getIndication(signature.getId()),
        signature.getSignatureTimestamps().stream().map(PdfValidator::toOutcome).toList());
  }

  private static TimestampOutcome toOutcome(TimestampWrapper timestamp) {
    return new TimestampOutcome(
        timestamp.isMessageImprintDataFound() && timestamp.isMessageImprintDataIntact(),
        timestamp.isSignatureIntact() && timestamp.isSignatureValid(),
        timestamp.getCertificateChain().stream().anyMatch(CertificateWrapper::isTrusted),
        timestamp.getProductionTime().toInstant());
  }
}
