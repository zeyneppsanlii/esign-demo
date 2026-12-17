package esign.demo.validator;

import java.io.PrintStream;
import java.nio.file.Path;

record CliRequest(String[] args, Path base, PrintStream out, PrintStream err) {}
