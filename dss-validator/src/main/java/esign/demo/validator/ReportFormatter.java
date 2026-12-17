package esign.demo.validator;

import java.util.ArrayList;
import java.util.List;

final class ReportFormatter {

  private ReportFormatter() {}

  static boolean isOk(ValidationOutcome outcome) {
    return outcome.signatures().stream()
        .allMatch(signature -> signature.intact() && signature.valid());
  }

  static String format(Report report) {
    List<String> lines = new ArrayList<>();
    lines.add(CliRules.FILE_LINE.formatted(report.file()));
    int number = CliRules.FIRST_SIGNATURE_NUMBER;
    for (SignatureOutcome signature : report.outcome().signatures()) {
      lines.addAll(signatureLines(number, signature));
      number++;
    }
    lines.add(CliRules.RESULT_LINE.formatted(isOk(report.outcome()) ? CliRules.RESULT_OK : CliRules.RESULT_FAILED));
    return String.join(CliRules.LINE_BREAK, lines);
  }

  private static List<String> signatureLines(int number, SignatureOutcome signature) {
    boolean technicallyValid = signature.intact() && signature.valid();
    return List.of(
        CliRules.SIGNATURE_LINE.formatted(
            number, technicallyValid ? CliRules.SIGNATURE_VALID : CliRules.SIGNATURE_NOT_VALID),
        CliRules.UNCHANGED_LINE.formatted(yesNo(signature.intact())),
        CliRules.VALID_LINE.formatted(yesNo(signature.valid())),
        CliRules.FORMAT_LINE.formatted(signature.format()),
        CliRules.INDICATION_LINE.formatted(signature.indication()));
  }

  private static String yesNo(boolean value) {
    return value ? CliRules.YES : CliRules.NO;
  }
}
