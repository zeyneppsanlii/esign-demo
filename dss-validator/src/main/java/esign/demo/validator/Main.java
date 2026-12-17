package esign.demo.validator;

import java.nio.file.Path;

public final class Main {

  private Main() {}

  public static void main(String[] args) {
    Path workingDirectory = Path.of("").toAbsolutePath();
    System.exit(Cli.run(new CliRequest(args, workingDirectory, System.out, System.err)));
  }
}
