package com.drcoffee.tcperp.quote.api;

import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
class QuotePdfService {
  byte[] generate(String title, List<String> lines) {
    StringBuilder content = new StringBuilder();
    content.append("BT\n/F1 16 Tf\n50 780 Td\n(").append(escape(title)).append(") Tj\n");
    content.append("/F1 10 Tf\n0 -28 Td\n");
    for (String line : lines) {
      content.append("(").append(escape(line)).append(") Tj\n0 -18 Td\n");
    }
    content.append("ET");

    byte[] contentBytes = content.toString().getBytes(StandardCharsets.UTF_8);
    String header = "%PDF-1.4\n";
    String object1 = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
    String object2 = "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n";
    String object3 =
        "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n";
    String object4 = "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n";
    String object5Prefix = "5 0 obj\n<< /Length " + contentBytes.length + " >>\nstream\n";
    String object5Suffix = "\nendstream\nendobj\n";

    int offset1 = header.getBytes(StandardCharsets.UTF_8).length;
    int offset2 = offset1 + object1.getBytes(StandardCharsets.UTF_8).length;
    int offset3 = offset2 + object2.getBytes(StandardCharsets.UTF_8).length;
    int offset4 = offset3 + object3.getBytes(StandardCharsets.UTF_8).length;
    int offset5 = offset4 + object4.getBytes(StandardCharsets.UTF_8).length;
    int xrefOffset =
        offset5
            + object5Prefix.getBytes(StandardCharsets.UTF_8).length
            + contentBytes.length
            + object5Suffix.getBytes(StandardCharsets.UTF_8).length;
    String xref =
        """
        xref
        0 6
        0000000000 65535 f
        %010d 00000 n
        %010d 00000 n
        %010d 00000 n
        %010d 00000 n
        %010d 00000 n
        trailer
        << /Size 6 /Root 1 0 R >>
        startxref
        %d
        %%EOF
        """
            .formatted(offset1, offset2, offset3, offset4, offset5, xrefOffset);
    return (header + object1 + object2 + object3 + object4 + object5Prefix + new String(contentBytes, StandardCharsets.UTF_8) + object5Suffix + xref)
        .getBytes(StandardCharsets.UTF_8);
  }

  private static String escape(String value) {
    return value.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
  }
}
