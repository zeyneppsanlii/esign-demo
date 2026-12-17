package esign.demo.validator;

sealed interface Command permits Command.Help, Command.Validate {

  record Help() implements Command {}

  record Validate(String input, String trustCertificate) implements Command {}
}
