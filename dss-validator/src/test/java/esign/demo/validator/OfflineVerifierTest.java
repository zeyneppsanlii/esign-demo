package esign.demo.validator;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import eu.europa.esig.dss.model.x509.CertificateToken;
import eu.europa.esig.dss.spi.validation.CertificateVerifier;
import java.util.List;
import org.junit.jupiter.api.Test;

class OfflineVerifierTest {

  private static final int ONLY_THE_ANCHOR = 1;
  private static final int TWO_ANCHORS = 2;

  @Test
  void hasNoOnlineSources() {
    CertificateVerifier verifier = OfflineVerifier.create(List.of(TestFixtures.trustAnchor()));
    assertNull(verifier.getOcspSource());
    assertNull(verifier.getCrlSource());
    assertNull(verifier.getAIASource());
  }

  @Test
  void trustsOnlyTheGivenCertificate() {
    CertificateToken anchor = TestFixtures.trustAnchor();
    CertificateVerifier verifier = OfflineVerifier.create(List.of(anchor));
    assertTrue(verifier.getTrustedCertSources().isTrusted(anchor));
    assertEquals(ONLY_THE_ANCHOR, verifier.getTrustedCertSources().getNumberOfCertificates());
  }

  @Test
  void trustsEveryGivenCertificate() {
    CertificateToken signer = TestFixtures.trustAnchor();
    CertificateToken tsaCa = TestFixtures.tsaCa();
    CertificateVerifier verifier = OfflineVerifier.create(List.of(signer, tsaCa));
    assertTrue(verifier.getTrustedCertSources().isTrusted(signer));
    assertTrue(verifier.getTrustedCertSources().isTrusted(tsaCa));
    assertEquals(TWO_ANCHORS, verifier.getTrustedCertSources().getNumberOfCertificates());
  }
}
