package esign.demo.validator;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.Optional;
import org.junit.jupiter.api.Test;

class CommandLineParserTest {

  private static final String PDF = "signed.pdf";
  private static final String CERTIFICATE = "cert.pem";
  private static final String UNKNOWN_OPTION = "--bogus";
  private static final String TSA_CA = "tsa-ca.pem";

  @Test
  void readsBothRequiredOptions() {
    Command command =
        CommandLineParser.parse(
            new String[] {CliRules.IN_OPTION, PDF, CliRules.TRUST_CERT_OPTION, CERTIFICATE});
    Command.Validate validate = assertInstanceOf(Command.Validate.class, command);
    assertEquals(PDF, validate.input());
    assertEquals(CERTIFICATE, validate.trustCertificate());
    assertEquals(Optional.empty(), validate.tsaCaCertificate());
  }

  @Test
  void readsTheOptionalTsaCaOption() {
    Command command =
        CommandLineParser.parse(
            new String[] {
              CliRules.IN_OPTION,
              PDF,
              CliRules.TRUST_CERT_OPTION,
              CERTIFICATE,
              CliRules.TSA_CA_OPTION,
              TSA_CA
            });
    Command.Validate validate = assertInstanceOf(Command.Validate.class, command);
    assertEquals(Optional.of(TSA_CA), validate.tsaCaCertificate());
  }

  @Test
  void rejectsARepeatedTsaCaOption() {
    InputException error =
        assertThrows(
            InputException.class,
            () ->
                CommandLineParser.parse(
                    new String[] {
                      CliRules.IN_OPTION,
                      PDF,
                      CliRules.TRUST_CERT_OPTION,
                      CERTIFICATE,
                      CliRules.TSA_CA_OPTION,
                      TSA_CA,
                      CliRules.TSA_CA_OPTION,
                      TSA_CA
                    }));
    assertEquals(
        CliRules.REPEATED_OPTION_MESSAGE.formatted(CliRules.TSA_CA_OPTION), error.getMessage());
  }

  @Test
  void showsHelpWithoutArgumentsOrWithTheHelpFlag() {
    assertInstanceOf(Command.Help.class, CommandLineParser.parse(new String[] {}));
    assertInstanceOf(
        Command.Help.class, CommandLineParser.parse(new String[] {CliRules.HELP_OPTION}));
  }

  @Test
  void reportsAMissingOption() {
    InputException error =
        assertThrows(
            InputException.class,
            () -> CommandLineParser.parse(new String[] {CliRules.IN_OPTION, PDF}));
    assertEquals(CliRules.MISSING_OPTION_MESSAGE.formatted(CliRules.TRUST_CERT_OPTION), error.getMessage());
  }

  @Test
  void rejectsAnUnknownOption() {
    InputException error =
        assertThrows(
            InputException.class,
            () -> CommandLineParser.parse(new String[] {UNKNOWN_OPTION, PDF}));
    assertEquals(
        CliRules.UNKNOWN_OPTION_MESSAGE.formatted(UNKNOWN_OPTION),
        error.getMessage());
  }

  @Test
  void rejectsAnOptionWithoutValue() {
    InputException atEnd =
        assertThrows(
            InputException.class,
            () -> CommandLineParser.parse(new String[] {CliRules.IN_OPTION}));
    InputException beforeOption =
        assertThrows(
            InputException.class,
            () ->
                CommandLineParser.parse(
                    new String[] {CliRules.IN_OPTION, CliRules.TRUST_CERT_OPTION, CERTIFICATE}));
    assertEquals(CliRules.NEEDS_VALUE_MESSAGE.formatted(CliRules.IN_OPTION), atEnd.getMessage());
    assertEquals(
        CliRules.NEEDS_VALUE_MESSAGE.formatted(CliRules.IN_OPTION), beforeOption.getMessage());
  }

  @Test
  void rejectsARepeatedOption() {
    InputException error =
        assertThrows(
            InputException.class,
            () ->
                CommandLineParser.parse(
                    new String[] {CliRules.IN_OPTION, PDF, CliRules.IN_OPTION, PDF}));
    assertEquals(CliRules.REPEATED_OPTION_MESSAGE.formatted(CliRules.IN_OPTION), error.getMessage());
  }
}
