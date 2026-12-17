package esign.demo.validator;

final class CliRules {

  static final String IN_OPTION = "--in";
  static final String TRUST_CERT_OPTION = "--trust-cert";
  static final String TSA_CA_OPTION = "--tsa-ca";
  static final String HELP_OPTION = "--help";
  static final String OPTION_PREFIX = "--";

  static final int EXIT_OK = 0;
  static final int EXIT_INVALID = 1;
  static final int EXIT_ERROR = 2;

  static final String LINE_BREAK = "\n";
  static final String ERROR_PREFIX = "Error: ";
  static final String UNEXPECTED_ERROR_MESSAGE = "Unexpected error.";
  static final String NO_SIGNATURE_MESSAGE = "The PDF contains no signature.";
  static final String MISSING_OPTION_MESSAGE = "Missing %s.";
  static final String NEEDS_VALUE_MESSAGE = "%s needs a value.";
  static final String REPEATED_OPTION_MESSAGE = "%s was given more than once.";
  static final String UNKNOWN_OPTION_MESSAGE =
      "Unknown option \"%s\". Use "
          + IN_OPTION
          + ", "
          + TRUST_CERT_OPTION
          + ", "
          + TSA_CA_OPTION
          + " or "
          + HELP_OPTION
          + ".";

  static final String USAGE =
      String.join(
          LINE_BREAK,
          "Usage:",
          "  dss-validator "
              + IN_OPTION
              + " <pdf> "
              + TRUST_CERT_OPTION
              + " <cert.pem> ["
              + TSA_CA_OPTION
              + " <tsa-ca.pem>]",
          "",
          "Validates a signed PDF offline with EU DSS. The given certificate is the only trust anchor.",
          "A timestamp is checked only when "
              + TSA_CA_OPTION
              + " is given: that certificate is then trusted for it.",
          "All paths must stay inside the current directory.",
          "Exit codes: 0 ok, 1 validation failed, 2 error.");

  static final String FILE_LINE = "File:        %s";
  static final String SIGNATURE_LINE = "Signature %d:  %s";
  static final String UNCHANGED_LINE = "  document unchanged:  %s";
  static final String VALID_LINE = "  signature is valid:  %s";
  static final String FORMAT_LINE = "  format:              %s";
  static final String INDICATION_LINE = "  DSS indication:      %s";
  static final String TIMESTAMP_LINE = "  timestamp:           %s";
  static final String TIMESTAMP_NONE = "none";
  static final String TIMESTAMP_NOT_CHECKED = "present, not checked (add " + TSA_CA_OPTION + ")";
  static final String TIMESTAMP_VALID = "VALID %s";
  static final String TIMESTAMP_NOT_VALID = "NOT VALID (%s)";
  static final String CHECK_IMPRINT = "message imprint";
  static final String CHECK_TSA_SIGNATURE = "TSA signature";
  static final String CHECK_TSA_TRUST = "TSA trust";
  static final String CHECK_SEPARATOR = ", ";
  static final String RESULT_LINE = "Result:      %s";
  static final String SIGNATURE_VALID = "VALID";
  static final String SIGNATURE_NOT_VALID = "NOT VALID";
  static final String YES = "yes";
  static final String NO = "NO";
  static final String RESULT_OK = "OK";
  static final String RESULT_FAILED = "FAILED";
  static final int FIRST_SIGNATURE_NUMBER = 1;

  private CliRules() {}
}
