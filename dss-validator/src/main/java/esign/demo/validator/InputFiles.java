package esign.demo.validator;

import eu.europa.esig.dss.model.DSSDocument;
import eu.europa.esig.dss.model.DSSException;
import eu.europa.esig.dss.model.InMemoryDocument;
import eu.europa.esig.dss.model.x509.CertificateToken;
import eu.europa.esig.dss.spi.DSSUtils;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;

public final class InputFiles {

  private InputFiles() {}

  public static DSSDocument readPdf(PathRequest request) {
    byte[] bytes = readBounded(request, InputRules.MAX_PDF_BYTES, InputRules.PDF_TOO_LARGE_MESSAGE);
    requireHeader(bytes, InputRules.PDF_HEADER, InputRules.NOT_A_PDF_MESSAGE);
    return new InMemoryDocument(bytes);
  }

  public static CertificateToken readCertificate(PathRequest request) {
    byte[] bytes =
        readBounded(
            request,
            InputRules.MAX_CERTIFICATE_BYTES,
            InputRules.CERTIFICATE_TOO_LARGE_MESSAGE.formatted(request.target()));
    requireHeader(bytes, InputRules.CERTIFICATE_PEM_HEADER, InputRules.NOT_A_CERTIFICATE_MESSAGE);
    try {
      return DSSUtils.loadCertificate(bytes);
    } catch (DSSException cause) {
      throw new InputException(InputRules.NOT_A_CERTIFICATE_MESSAGE, cause);
    }
  }

  private static byte[] readBounded(PathRequest request, int maxBytes, String tooLargeMessage) {
    try {
      Path real = existingFile(request);
      if (Files.size(real) > maxBytes) {
        throw new InputException(tooLargeMessage);
      }
      return Files.readAllBytes(real);
    } catch (IOException cause) {
      throw new UncheckedIOException(cause);
    }
  }

  private static Path existingFile(PathRequest request) throws IOException {
    Path base = request.base().toRealPath();
    Path resolved = SafePath.resolveInside(new PathRequest(base, request.target()));
    if (!Files.isRegularFile(resolved)) {
      throw new InputException(InputRules.MISSING_MESSAGE.formatted(request.target()));
    }
    Path real = resolved.toRealPath();
    SafePath.requireInside(base, real);
    return real;
  }

  private static void requireHeader(byte[] bytes, byte[] header, String message) {
    boolean hasHeader =
        bytes.length >= header.length
            && Arrays.equals(bytes, 0, header.length, header, 0, header.length);
    if (!hasHeader) {
      throw new InputException(message);
    }
  }
}
