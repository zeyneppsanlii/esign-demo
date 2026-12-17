package esign.demo.validator;

import java.nio.file.Path;

final class SafePath {

  private SafePath() {}

  static Path resolveInside(PathRequest request) {
    if (request.target().indexOf(InputRules.NULL_CHARACTER) >= 0) {
      throw new InputException(InputRules.INVALID_CHARACTER_MESSAGE);
    }
    Path resolved = request.base().resolve(request.target()).normalize();
    requireInside(request.base(), resolved);
    return resolved;
  }

  static void requireInside(Path base, Path candidate) {
    boolean escapes = candidate.equals(base) || !candidate.startsWith(base);
    if (escapes) {
      throw new InputException(InputRules.OUTSIDE_MESSAGE);
    }
  }
}
