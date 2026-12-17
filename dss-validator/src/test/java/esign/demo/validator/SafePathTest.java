package esign.demo.validator;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.nio.file.Path;
import org.junit.jupiter.api.Test;

class SafePathTest {

  private static final Path BASE = Path.of("/work/project");
  private static final String INSIDE = "samples/signed.pdf";
  private static final String PARENT_ESCAPE = "../outside.pdf";
  private static final String NESTED_ESCAPE = "samples/../../outside.pdf";
  private static final String ABSOLUTE_OUTSIDE = "/etc/passwd";
  private static final String BASE_ITSELF = ".";
  private static final String WITH_NULL = "signed\0.pdf";

  private static Path resolve(String target) {
    return SafePath.resolveInside(new PathRequest(BASE, target));
  }

  @Test
  void resolvesAPathInsideTheBase() {
    assertEquals(BASE.resolve(INSIDE), resolve(INSIDE));
  }

  @Test
  void rejectsPathsThatLeaveTheBase() {
    assertThrows(InputException.class, () -> resolve(PARENT_ESCAPE));
    assertThrows(InputException.class, () -> resolve(NESTED_ESCAPE));
    assertThrows(InputException.class, () -> resolve(ABSOLUTE_OUTSIDE));
  }

  @Test
  void rejectsTheBaseItself() {
    assertThrows(InputException.class, () -> resolve(BASE_ITSELF));
  }

  @Test
  void rejectsANullCharacter() {
    InputException error = assertThrows(InputException.class, () -> resolve(WITH_NULL));
    assertEquals(InputRules.INVALID_CHARACTER_MESSAGE, error.getMessage());
  }
}
