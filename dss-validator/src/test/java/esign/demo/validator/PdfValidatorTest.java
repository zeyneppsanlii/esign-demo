package esign.demo.validator;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import eu.europa.esig.dss.enumerations.Indication;
import eu.europa.esig.dss.enumerations.SignatureLevel;
import eu.europa.esig.dss.model.DSSDocument;
import eu.europa.esig.dss.model.x509.CertificateToken;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class PdfValidatorTest {

  private static final int ONE_SIGNATURE = 1;
  private static final int ONE_TIMESTAMP = 1;

  private static List<SignatureOutcome> validate(DSSDocument pdf, CertificateToken... anchors) {
    return PdfValidator.validate(new ValidationRequest(pdf, List.of(anchors))).signatures();
  }

  private static List<SignatureOutcome> validate(DSSDocument pdf) {
    return validate(pdf, TestFixtures.trustAnchor());
  }

  @Test
  void acceptsTheUnchangedSignedDocument() {
    List<SignatureOutcome> signatures = validate(TestFixtures.signedPdf());
    assertEquals(ONE_SIGNATURE, signatures.size());
    SignatureOutcome signature = signatures.getFirst();
    assertTrue(signature.intact());
    assertTrue(signature.valid());
    assertEquals(SignatureLevel.PAdES_BASELINE_B, signature.format());
    assertEquals(Indication.TOTAL_PASSED, signature.indication());
  }

  @Test
  void detectsAChangedDocument() {
    List<SignatureOutcome> signatures = validate(TestFixtures.tamperedSignedPdf());
    assertEquals(ONE_SIGNATURE, signatures.size());
    SignatureOutcome signature = signatures.getFirst();
    assertFalse(signature.intact());
    assertFalse(signature.valid());
    assertEquals(Indication.TOTAL_FAILED, signature.indication());
  }

  @Test
  void findsNoSignatureInAnUnsignedDocument() {
    assertTrue(validate(TestFixtures.unsignedPdf()).isEmpty());
  }

  @Test
  void hasNoTimestampsInAPlainSignature() {
    assertTrue(validate(TestFixtures.signedPdf()).getFirst().timestamps().isEmpty());
  }

  @Test
  void checksTheTimestampOfABTSignatureWhenTheTsaCaIsTrusted() {
    SignatureOutcome signature =
        validate(TestFixtures.signedTimestampedPdf(), TestFixtures.trustAnchor(), TestFixtures.tsaCa())
            .getFirst();
    assertEquals(SignatureLevel.PAdES_BASELINE_T, signature.format());
    assertTrue(signature.intact());
    assertTrue(signature.valid());
    assertEquals(ONE_TIMESTAMP, signature.timestamps().size());
    TimestampOutcome timestamp = signature.timestamps().getFirst();
    assertTrue(timestamp.imprintMatches());
    assertTrue(timestamp.valid());
    assertTrue(timestamp.trusted());
    assertFalse(timestamp.time().isAfter(Instant.now()));
  }

  @Test
  void doesNotTrustTheTimestampWithoutTheTsaCa() {
    TimestampOutcome timestamp =
        validate(TestFixtures.signedTimestampedPdf(), TestFixtures.trustAnchor())
            .getFirst()
            .timestamps()
            .getFirst();
    assertTrue(timestamp.imprintMatches());
    assertTrue(timestamp.valid());
    assertFalse(timestamp.trusted());
  }

  @Test
  void keepsTheTimestampValidWhenOnlyTheDocumentChanged() {
    SignatureOutcome signature =
        validate(
                TestFixtures.tamperedSignedTimestampedPdf(),
                TestFixtures.trustAnchor(),
                TestFixtures.tsaCa())
            .getFirst();
    assertFalse(signature.intact());
    TimestampOutcome timestamp = signature.timestamps().getFirst();
    assertTrue(timestamp.imprintMatches());
    assertTrue(timestamp.valid());
  }
}
