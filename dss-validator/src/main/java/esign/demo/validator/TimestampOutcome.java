package esign.demo.validator;

import java.time.Instant;

public record TimestampOutcome(boolean imprintMatches, boolean valid, boolean trusted, Instant time) {}
