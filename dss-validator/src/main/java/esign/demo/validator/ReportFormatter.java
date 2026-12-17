package esign.demo.validator;

import java.util.ArrayList;
import java.util.List;

final class ReportFormatter {

  private ReportFormatter() {}

  static boolean isOk(Report report) {
    return report.outcome().signatures().stream()
        .allMatch(
            signature ->
                signature.intact()
                    && signature.valid()
                    && timestampsAcceptable(signature, report.timestampsChecked()));
  }

  static String format(Report report) {
    List<String> lines = new ArrayList<>();
    lines.add(CliRules.FILE_LINE.formatted(report.file()));
    int number = CliRules.FIRST_SIGNATURE_NUMBER;
    for (SignatureOutcome signature : report.outcome().signatures()) {
      lines.addAll(signatureLines(number, signature, report.timestampsChecked()));
      number++;
    }
    lines.add(CliRules.RESULT_LINE.formatted(isOk(report) ? CliRules.RESULT_OK : CliRules.RESULT_FAILED));
    return String.join(CliRules.LINE_BREAK, lines);
  }

  private static boolean timestampsAcceptable(SignatureOutcome signature, boolean checked) {
    return !checked || signature.timestamps().stream().allMatch(ReportFormatter::timestampOk);
  }

  private static boolean timestampOk(TimestampOutcome timestamp) {
    return timestamp.imprintMatches() && timestamp.valid() && timestamp.trusted();
  }

  private static List<String> signatureLines(int number, SignatureOutcome signature, boolean checked) {
    boolean technicallyValid = signature.intact() && signature.valid();
    List<String> lines = new ArrayList<>();
    lines.add(
        CliRules.SIGNATURE_LINE.formatted(
            number, technicallyValid ? CliRules.SIGNATURE_VALID : CliRules.SIGNATURE_NOT_VALID));
    lines.add(CliRules.UNCHANGED_LINE.formatted(yesNo(signature.intact())));
    lines.add(CliRules.VALID_LINE.formatted(yesNo(signature.valid())));
    lines.add(CliRules.FORMAT_LINE.formatted(signature.format()));
    lines.add(CliRules.INDICATION_LINE.formatted(signature.indication()));
    lines.addAll(timestampLines(signature.timestamps(), checked));
    return lines;
  }

  private static List<String> timestampLines(List<TimestampOutcome> timestamps, boolean checked) {
    if (timestamps.isEmpty()) {
      return List.of(CliRules.TIMESTAMP_LINE.formatted(CliRules.TIMESTAMP_NONE));
    }
    return timestamps.stream()
        .map(timestamp -> CliRules.TIMESTAMP_LINE.formatted(timestampText(timestamp, checked)))
        .toList();
  }

  private static String timestampText(TimestampOutcome timestamp, boolean checked) {
    if (!checked) {
      return CliRules.TIMESTAMP_NOT_CHECKED;
    }
    if (timestampOk(timestamp)) {
      return CliRules.TIMESTAMP_VALID.formatted(timestamp.time());
    }
    return CliRules.TIMESTAMP_NOT_VALID.formatted(String.join(CliRules.CHECK_SEPARATOR, failedChecks(timestamp)));
  }

  private static List<String> failedChecks(TimestampOutcome timestamp) {
    List<String> failed = new ArrayList<>();
    if (!timestamp.imprintMatches()) {
      failed.add(CliRules.CHECK_IMPRINT);
    }
    if (!timestamp.valid()) {
      failed.add(CliRules.CHECK_TSA_SIGNATURE);
    }
    if (!timestamp.trusted()) {
      failed.add(CliRules.CHECK_TSA_TRUST);
    }
    return failed;
  }

  private static String yesNo(boolean value) {
    return value ? CliRules.YES : CliRules.NO;
  }
}
