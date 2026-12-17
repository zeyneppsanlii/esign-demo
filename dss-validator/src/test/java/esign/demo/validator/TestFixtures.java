package esign.demo.validator;

import eu.europa.esig.dss.model.DSSDocument;
import eu.europa.esig.dss.model.InMemoryDocument;
import eu.europa.esig.dss.model.x509.CertificateToken;
import eu.europa.esig.dss.spi.DSSUtils;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;

final class TestFixtures {

  private static final Path SAMPLES = Path.of("..", "samples");
  private static final Path CERTS = Path.of("..", "certs");
  private static final Path SIGNED_PDF = SAMPLES.resolve("signed.pdf");
  private static final Path UNSIGNED_PDF = SAMPLES.resolve("sample.pdf");
  private static final Path CERTIFICATE = CERTS.resolve("cert.pem");
  private static final Path TSA_CA = CERTS.resolve("freetsa-ca.pem");
  private static final Path SIGNED_TIMESTAMPED_PDF = SAMPLES.resolve("signed-bt.pdf");
  private static final int TAMPER_INDEX = 7;
  private static final int TAMPER_MASK = 1;
  private static final String MISSING_FILE_MESSAGE =
      "Missing %s. Create it first with: npm run gen:cert, npm run gen:sample, then npm run sign"
          + " (see README).";

  private TestFixtures() {}

  static DSSDocument signedPdf() {
    return new InMemoryDocument(signedPdfBytes());
  }

  static DSSDocument unsignedPdf() {
    return new InMemoryDocument(unsignedPdfBytes());
  }

  static DSSDocument tamperedSignedPdf() {
    return new InMemoryDocument(tamperedSignedPdfBytes());
  }

  static DSSDocument signedTimestampedPdf() {
    return new InMemoryDocument(signedTimestampedPdfBytes());
  }

  static byte[] signedTimestampedPdfBytes() {
    return read(SIGNED_TIMESTAMPED_PDF);
  }

  static byte[] tsaCaBytes() {
    return read(TSA_CA);
  }

  static DSSDocument tamperedSignedTimestampedPdf() {
    byte[] copy = read(SIGNED_TIMESTAMPED_PDF);
    copy[TAMPER_INDEX] ^= TAMPER_MASK;
    return new InMemoryDocument(copy);
  }

  static CertificateToken tsaCa() {
    return DSSUtils.loadCertificate(read(TSA_CA));
  }

  static byte[] signedPdfBytes() {
    return read(SIGNED_PDF);
  }

  static byte[] unsignedPdfBytes() {
    return read(UNSIGNED_PDF);
  }

  static byte[] tamperedSignedPdfBytes() {
    byte[] copy = read(SIGNED_PDF);
    copy[TAMPER_INDEX] ^= TAMPER_MASK;
    return copy;
  }

  static CertificateToken trustAnchor() {
    return DSSUtils.loadCertificate(read(CERTIFICATE));
  }

  static byte[] certificateBytes() {
    return read(CERTIFICATE);
  }

  private static byte[] read(Path path) {
    if (!Files.exists(path)) {
      throw new IllegalStateException(MISSING_FILE_MESSAGE.formatted(path));
    }
    try {
      return Files.readAllBytes(path);
    } catch (IOException cause) {
      throw new UncheckedIOException(cause);
    }
  }
}
