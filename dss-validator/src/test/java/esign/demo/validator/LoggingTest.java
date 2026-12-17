package esign.demo.validator;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

class LoggingTest {
  private static final Logger LOGGER = LoggerFactory.getLogger(LoggingTest.class);

  @Test
  void staysQuietBelowErrorLevel() {
    assertFalse(LOGGER.isInfoEnabled());
    assertFalse(LOGGER.isWarnEnabled());
  }

  @Test
  void stillReportsErrors() {
    assertTrue(LOGGER.isErrorEnabled());
  }
}
