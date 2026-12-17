package esign.demo.validator;

import eu.europa.esig.dss.enumerations.Indication;
import eu.europa.esig.dss.enumerations.SignatureLevel;

public record SignatureOutcome(
    boolean intact, boolean valid, SignatureLevel format, Indication indication) {}
