package esign.demo.validator;

import java.util.Optional;

sealed interface Command permits Command.Help, Command.Validate {

  record Help() implements Command {}

  record Validate(String input, String trustCertificate, Optional<String> tsaCaCertificate)
      implements Command {}
}
