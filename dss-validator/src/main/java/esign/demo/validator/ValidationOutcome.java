package esign.demo.validator;

import java.util.List;

public record ValidationOutcome(List<SignatureOutcome> signatures) {}
