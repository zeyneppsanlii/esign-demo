package esign.demo.validator;

import java.nio.charset.StandardCharsets;

final class InputRules {

  static final int KIBIBYTE = 1024;
  static final int MEBIBYTE = 1024 * KIBIBYTE;
  static final int MAX_PDF_BYTES = 10 * MEBIBYTE;
  static final int MAX_CERTIFICATE_BYTES = 64 * KIBIBYTE;
  static final byte[] PDF_HEADER = "%PDF-".getBytes(StandardCharsets.US_ASCII);
  static final byte[] CERTIFICATE_PEM_HEADER =
      "-----BEGIN CERTIFICATE-----".getBytes(StandardCharsets.US_ASCII);
  static final char NULL_CHARACTER = '\0';

  static final String INVALID_CHARACTER_MESSAGE = "The path contains an invalid character.";
  static final String OUTSIDE_MESSAGE = "The path must stay inside the working directory.";
  static final String MISSING_MESSAGE = "The file \"%s\" does not exist.";
  static final String PDF_TOO_LARGE_MESSAGE =
      "The PDF is too large (limit: %d MiB).".formatted(MAX_PDF_BYTES / MEBIBYTE);
  static final String NOT_A_PDF_MESSAGE = "The input is not a PDF (missing %PDF- header).";
  static final String CERTIFICATE_TOO_LARGE_MESSAGE =
      "The file \"%s\" is too large to be a certificate.";
  static final String NOT_A_CERTIFICATE_MESSAGE = "The text is not a PEM certificate.";

  private InputRules() {}
}
