package esign.demo.validator;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

final class CommandLineParser {

  private static final List<String> VALUE_OPTIONS =
      List.of(CliRules.IN_OPTION, CliRules.TRUST_CERT_OPTION, CliRules.TSA_CA_OPTION);
  private static final int PAIR_LENGTH = 2;

  private CommandLineParser() {}

  static Command parse(String[] args) {
    if (args.length == 0) {
      return new Command.Help();
    }
    Map<String, String> values = new HashMap<>();
    for (int index = 0; index < args.length; index += PAIR_LENGTH) {
      String option = args[index];
      if (CliRules.HELP_OPTION.equals(option)) {
        return new Command.Help();
      }
      if (!VALUE_OPTIONS.contains(option)) {
        throw new InputException(CliRules.UNKNOWN_OPTION_MESSAGE.formatted(option));
      }
      if (values.put(option, valueAfter(args, index)) != null) {
        throw new InputException(CliRules.REPEATED_OPTION_MESSAGE.formatted(option));
      }
    }
    return new Command.Validate(
        required(values, CliRules.IN_OPTION),
        required(values, CliRules.TRUST_CERT_OPTION),
        Optional.ofNullable(values.get(CliRules.TSA_CA_OPTION)));
  }

  private static String valueAfter(String[] args, int optionIndex) {
    int valueIndex = optionIndex + 1;
    boolean hasValue =
        valueIndex < args.length && !args[valueIndex].startsWith(CliRules.OPTION_PREFIX);
    if (!hasValue) {
      throw new InputException(CliRules.NEEDS_VALUE_MESSAGE.formatted(args[optionIndex]));
    }
    return args[valueIndex];
  }

  private static String required(Map<String, String> values, String option) {
    String value = values.get(option);
    if (value == null) {
      throw new InputException(CliRules.MISSING_OPTION_MESSAGE.formatted(option));
    }
    return value;
  }
}
