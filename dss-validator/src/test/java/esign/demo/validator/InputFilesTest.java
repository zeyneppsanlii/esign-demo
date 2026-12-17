package esign.demo.validator;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import eu.europa.esig.dss.model.DSSDocument;
import eu.europa.esig.dss.model.x509.CertificateToken;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class InputFilesTest {

  private static final byte[] PDF_HEADER = "%PDF-".getBytes(StandardCharsets.US_ASCII);
  private static final byte[] GOOD_PDF = "%PDF-1.7 good".getBytes(StandardCharsets.US_ASCII);
  private static final byte[] NOT_A_PDF =
      "just text with a pdf name".getBytes(StandardCharsets.US_ASCII);
  private static final String GOOD_NAME = "good.pdf";
  private static final String TEXT_NAME = "text.pdf";
  private static final String HUGE_NAME = "huge.pdf";
  private static final String LINK_NAME = "link.pdf";
  private static final String OUTSIDE_NAME = "outside.pdf";
  private static final String MISSING_NAME = "missing.pdf";
  private static final String TRAVERSAL = "../" + OUTSIDE_NAME;
  private static final String BIG_CERT_NAME = "big.pem";
  private static final String BAD_CERT_NAME = "bad.pem";
  private static final String GOOD_CERT_NAME = "good.pem";
  private static final String BROKEN_CERT_NAME = "broken.pem";
  private static final byte[] BROKEN_CERT =
      "-----BEGIN CERTIFICATE-----\nnot base64 data\n-----END CERTIFICATE-----\n"
          .getBytes(StandardCharsets.US_ASCII);

  @TempDir Path root;
  private Path work;

  @BeforeEach
  void createFiles() throws IOException {
    work = Files.createDirectory(root.resolve("work"));
    Files.write(root.resolve(OUTSIDE_NAME), GOOD_PDF);
    Files.write(work.resolve(GOOD_NAME), GOOD_PDF);
    Files.write(work.resolve(TEXT_NAME), NOT_A_PDF);
    Files.write(work.resolve(HUGE_NAME), concat(PDF_HEADER, new byte[InputRules.MAX_PDF_BYTES]));
    Files.createSymbolicLink(work.resolve(LINK_NAME), root.resolve(OUTSIDE_NAME));
    Files.write(work.resolve(BIG_CERT_NAME), new byte[InputRules.MAX_CERTIFICATE_BYTES + 1]);
    Files.write(work.resolve(BAD_CERT_NAME), NOT_A_PDF);
    Files.write(work.resolve(GOOD_CERT_NAME), TestFixtures.certificateBytes());
    Files.write(work.resolve(BROKEN_CERT_NAME), BROKEN_CERT);
  }

  private static byte[] concat(byte[] first, byte[] second) {
    byte[] result = new byte[first.length + second.length];
    System.arraycopy(first, 0, result, 0, first.length);
    System.arraycopy(second, 0, result, first.length, second.length);
    return result;
  }

  private DSSDocument readPdf(String name) {
    return InputFiles.readPdf(new PathRequest(work, name));
  }

  private CertificateToken readCertificate(String name) {
    return InputFiles.readCertificate(new PathRequest(work, name));
  }

  @Test
  void readsAPdfInsideTheBase() throws IOException {
    assertEquals(GOOD_PDF.length, readPdf(GOOD_NAME).openStream().readAllBytes().length);
  }

  @Test
  void decidesByContentNotByFileName() {
    InputException error = assertThrows(InputException.class, () -> readPdf(TEXT_NAME));
    assertEquals(InputRules.NOT_A_PDF_MESSAGE, error.getMessage());
  }

  @Test
  void rejectsAFileOverTheSizeLimit() {
    InputException error = assertThrows(InputException.class, () -> readPdf(HUGE_NAME));
    assertEquals(InputRules.PDF_TOO_LARGE_MESSAGE, error.getMessage());
  }

  @Test
  void rejectsTraversalAndLinksThatLeaveTheBase() {
    InputException traversal = assertThrows(InputException.class, () -> readPdf(TRAVERSAL));
    InputException link = assertThrows(InputException.class, () -> readPdf(LINK_NAME));
    assertEquals(InputRules.OUTSIDE_MESSAGE, traversal.getMessage());
    assertEquals(InputRules.OUTSIDE_MESSAGE, link.getMessage());
  }

  @Test
  void reportsAMissingFileClearly() {
    InputException error = assertThrows(InputException.class, () -> readPdf(MISSING_NAME));
    assertEquals(InputRules.MISSING_MESSAGE.formatted(MISSING_NAME), error.getMessage());
  }

  @Test
  void readsACertificate() {
    assertNotNull(readCertificate(GOOD_CERT_NAME));
  }

  @Test
  void rejectsACertificateFileOverTheSizeLimit() {
    InputException error =
        assertThrows(InputException.class, () -> readCertificate(BIG_CERT_NAME));
    assertEquals(InputRules.CERTIFICATE_TOO_LARGE_MESSAGE.formatted(BIG_CERT_NAME), error.getMessage());
  }

  @Test
  void rejectsTextThatIsNotACertificate() {
    InputException error = assertThrows(InputException.class, () -> readCertificate(BAD_CERT_NAME));
    assertEquals(InputRules.NOT_A_CERTIFICATE_MESSAGE, error.getMessage());
  }

  @Test
  void reportsACertificateWithBrokenContentAsBadInput() {
    InputException error =
        assertThrows(InputException.class, () -> readCertificate(BROKEN_CERT_NAME));
    assertEquals(InputRules.NOT_A_CERTIFICATE_MESSAGE, error.getMessage());
  }
}
