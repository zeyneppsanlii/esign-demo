package esign.demo.validator;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import eu.europa.esig.dss.enumerations.Indication;
import eu.europa.esig.dss.enumerations.SignatureLevel;
import eu.europa.esig.dss.model.DSSDocument;
import java.util.List;
import org.junit.jupiter.api.Test;

class PdfValidatorTest {

  private static final int ONE_SIGNATURE = 1;

  private static List<SignatureOutcome> validate(DSSDocument pdf) {
    return PdfValidator.validate(new ValidationRequest(pdf, TestFixtures.trustAnchor()))
        .signatures();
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
}
