package esign.demo.validator;

import eu.europa.esig.dss.model.DSSDocument;
import eu.europa.esig.dss.model.x509.CertificateToken;
import java.util.List;

final class Cli {

  private Cli() {}

  static int run(CliRequest request) {
    try {
      return switch (CommandLineParser.parse(request.args())) {
        case Command.Help help -> printUsage(request);
        case Command.Validate validate -> validate(request, validate);
      };
    } catch (InputException error) {
      request.err().println(CliRules.ERROR_PREFIX + error.getMessage());
      return CliRules.EXIT_ERROR;
    } catch (RuntimeException error) {
      request.err().println(CliRules.ERROR_PREFIX + CliRules.UNEXPECTED_ERROR_MESSAGE);
      return CliRules.EXIT_ERROR;
    }
  }

  private static int printUsage(CliRequest request) {
    request.out().println(CliRules.USAGE);
    return CliRules.EXIT_OK;
  }

  private static int validate(CliRequest request, Command.Validate command) {
    DSSDocument pdf = InputFiles.readPdf(new PathRequest(request.base(), command.input()));
    CertificateToken trustAnchor =
        InputFiles.readCertificate(new PathRequest(request.base(), command.trustCertificate()));
    ValidationOutcome outcome = PdfValidator.validate(new ValidationRequest(pdf, List.of(trustAnchor)));
    if (outcome.signatures().isEmpty()) {
      throw new InputException(CliRules.NO_SIGNATURE_MESSAGE);
    }
    request.out().println(ReportFormatter.format(new Report(command.input(), outcome)));
    return ReportFormatter.isOk(outcome) ? CliRules.EXIT_OK : CliRules.EXIT_INVALID;
  }
}
