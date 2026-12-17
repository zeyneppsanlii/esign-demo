package esign.demo.validator;

import eu.europa.esig.dss.model.DSSDocument;
import eu.europa.esig.dss.model.x509.CertificateToken;

public record ValidationRequest(DSSDocument pdf, CertificateToken trustAnchor) {}
