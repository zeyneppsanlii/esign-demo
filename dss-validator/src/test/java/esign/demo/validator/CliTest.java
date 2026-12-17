package esign.demo.validator;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class CliTest {

  private static final String SIGNED = "signed.pdf";
  private static final String TAMPERED = "tampered.pdf";
  private static final String UNSIGNED = "sample.pdf";
  private static final String CERTIFICATE = "cert.pem";
  private static final String OUTSIDE = "../outside.pdf";
  private static final String TIMESTAMPED = "signed-bt.pdf";
  private static final String TSA_CA = "freetsa-ca.pem";
  private static final String MISSING_CA = "missing-ca.pem";

  @TempDir Path work;
  private ByteArrayOutputStream out;
  private ByteArrayOutputStream err;

  @BeforeEach
  void createFiles() throws IOException {
    Files.write(work.resolve(SIGNED), TestFixtures.signedPdfBytes());
    Files.write(work.resolve(TAMPERED), TestFixtures.tamperedSignedPdfBytes());
    Files.write(work.resolve(UNSIGNED), TestFixtures.unsignedPdfBytes());
    Files.write(work.resolve(CERTIFICATE), TestFixtures.certificateBytes());
    Files.write(work.resolve(TIMESTAMPED), TestFixtures.signedTimestampedPdfBytes());
    Files.write(work.resolve(TSA_CA), TestFixtures.tsaCaBytes());
    out = new ByteArrayOutputStream();
    err = new ByteArrayOutputStream();
  }

  private int run(String... args) {
    return Cli.run(new CliRequest(args, work, new PrintStream(out), new PrintStream(err)));
  }

  private int validate(String pdf) {
    return run(CliRules.IN_OPTION, pdf, CliRules.TRUST_CERT_OPTION, CERTIFICATE);
  }

  private String stdout() {
    return out.toString(StandardCharsets.UTF_8);
  }

  private String stderr() {
    return err.toString(StandardCharsets.UTF_8);
  }

  @Test
  void acceptsTheUnchangedDocumentWithExitCodeZero() {
    assertEquals(CliRules.EXIT_OK, validate(SIGNED));
    assertTrue(stdout().contains(CliRules.RESULT_OK));
    assertEquals("", stderr());
  }

  @Test
  void reportsAChangedDocumentWithExitCodeOne() {
    assertEquals(CliRules.EXIT_INVALID, validate(TAMPERED));
    assertTrue(stdout().contains(CliRules.RESULT_FAILED));
    assertFalse(stdout().contains(CliRules.RESULT_OK));
  }

  @Test
  void treatsAnUnsignedDocumentAsAnErrorWithExitCodeTwo() {
    assertEquals(CliRules.EXIT_ERROR, validate(UNSIGNED));
    assertTrue(stderr().contains(CliRules.NO_SIGNATURE_MESSAGE));
  }

  @Test
  void refusesPathsOutsideTheWorkingDirectory() {
    assertEquals(CliRules.EXIT_ERROR, validate(OUTSIDE));
    assertTrue(stderr().contains(InputRules.OUTSIDE_MESSAGE));
  }

  @Test
  void reportsUsageMistakesWithExitCodeTwo() {
    assertEquals(CliRules.EXIT_ERROR, run(CliRules.IN_OPTION, SIGNED));
    assertTrue(stderr().contains(CliRules.TRUST_CERT_OPTION));
  }

  @Test
  void printsUsageForHelpWithExitCodeZero() {
    assertEquals(CliRules.EXIT_OK, run(CliRules.HELP_OPTION));
    assertTrue(stdout().contains(CliRules.IN_OPTION));
    assertTrue(stdout().contains(CliRules.TRUST_CERT_OPTION));
  }

  @Test
  void printsTheFileNameAndSignatureDetails() {
    validate(SIGNED);
    assertTrue(stdout().contains(SIGNED));
    assertTrue(stdout().contains("PAdES-BASELINE-B"));
    assertTrue(stdout().contains("TOTAL_PASSED"));
  }

  private int validateWithTsaCa(String pdf, String tsaCa) {
    return run(
        CliRules.IN_OPTION,
        pdf,
        CliRules.TRUST_CERT_OPTION,
        CERTIFICATE,
        CliRules.TSA_CA_OPTION,
        tsaCa);
  }

  @Test
  void acceptsATimestampWhenTheTsaCaIsGiven() {
    assertEquals(CliRules.EXIT_OK, validateWithTsaCa(TIMESTAMPED, TSA_CA));
    assertTrue(stdout().contains("PAdES-BASELINE-T"));
    assertTrue(stdout().contains(CliRules.TIMESTAMP_VALID.formatted("")));
    assertFalse(stdout().contains(CliRules.TIMESTAMP_NOT_VALID.formatted("")));
  }

  @Test
  void saysTheTimestampWasNotCheckedWithoutTheTsaCa() {
    assertEquals(CliRules.EXIT_OK, validate(TIMESTAMPED));
    assertTrue(stdout().contains(CliRules.TIMESTAMP_NOT_CHECKED));
    assertTrue(stdout().contains(CliRules.RESULT_OK));
  }

  @Test
  void failsWhenTheGivenCaDoesNotTrustTheTimestamp() {
    assertEquals(CliRules.EXIT_INVALID, validateWithTsaCa(TIMESTAMPED, CERTIFICATE));
    assertTrue(stdout().contains(CliRules.TIMESTAMP_NOT_VALID.formatted(CliRules.CHECK_TSA_TRUST)));
    assertTrue(stdout().contains(CliRules.RESULT_FAILED));
  }

  @Test
  void reportsNoTimestampForAPlainSignature() {
    assertEquals(CliRules.EXIT_OK, validateWithTsaCa(SIGNED, TSA_CA));
    assertTrue(stdout().contains(CliRules.TIMESTAMP_NONE));
  }

  @Test
  void reportsAMissingTsaCaFileWithExitCodeTwo() {
    assertEquals(CliRules.EXIT_ERROR, validateWithTsaCa(TIMESTAMPED, MISSING_CA));
    assertTrue(stderr().contains(MISSING_CA));
  }
}
