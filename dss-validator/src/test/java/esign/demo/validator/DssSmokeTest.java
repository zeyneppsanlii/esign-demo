package esign.demo.validator;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import eu.europa.esig.dss.enumerations.DigestAlgorithm;
import eu.europa.esig.dss.model.DSSDocument;
import eu.europa.esig.dss.model.InMemoryDocument;
import eu.europa.esig.dss.spi.DSSUtils;
import eu.europa.esig.dss.spi.validation.CommonCertificateVerifier;
import eu.europa.esig.dss.utils.Utils;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import org.junit.jupiter.api.Test;

class DssSmokeTest {

  private static final byte[] INPUT = "esign-demo".getBytes(StandardCharsets.UTF_8);

  @Test
  void dssDigestMatchesTheJdkDigest() throws NoSuchAlgorithmException {
    byte[] expected =
        MessageDigest.getInstance(DigestAlgorithm.SHA256.getJavaName()).digest(INPUT);
    assertArrayEquals(expected, DSSUtils.digest(DigestAlgorithm.SHA256, INPUT));
  }

  @Test
  void utilsImplementationIsOnTheClasspath() throws NoSuchAlgorithmException {
    byte[] digest = DSSUtils.digest(DigestAlgorithm.SHA256, INPUT);
    assertEquals(HexFormat.of().formatHex(digest), Utils.toHex(digest));
  }

  @Test
  void documentKeepsItsBytes() throws java.io.IOException {
    DSSDocument document = new InMemoryDocument(INPUT);
    assertArrayEquals(INPUT, document.openStream().readAllBytes());
  }

  @Test
  void certificateVerifierCanBeCreated() {
    assertNotNull(new CommonCertificateVerifier());
  }
}
