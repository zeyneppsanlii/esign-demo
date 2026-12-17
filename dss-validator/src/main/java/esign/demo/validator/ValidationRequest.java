package esign.demo.validator;

import eu.europa.esig.dss.model.DSSDocument;
import eu.europa.esig.dss.model.x509.CertificateToken;
import java.util.List;

public record ValidationRequest(DSSDocument pdf, List<CertificateToken> trustAnchors) {}
