package com.drcoffee.tcperp.quote.api;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
class QuotePdfService {
  private static final int LINES_PER_PAGE = 34;

  byte[] generate(String title, List<String> lines) {
    List<List<String>> pages = pages(lines);
    List<String> objects = new ArrayList<>();
    objects.add("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    int fontObjectNo = 3;
    int firstPageObjectNo = 4;
    List<Integer> pageObjectNos = new ArrayList<>();
    for (int index = 0; index < pages.size(); index++) {
      pageObjectNos.add(firstPageObjectNo + (index * 2));
    }
    String kids =
        pageObjectNos.stream()
            .map(objectNo -> objectNo + " 0 R")
            .reduce((left, right) -> left + " " + right)
            .orElse("");
    objects.add(
        "2 0 obj\n<< /Type /Pages /Kids [" + kids + "] /Count " + pages.size() + " >>\nendobj\n");
    objects.add("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");

    for (int index = 0; index < pages.size(); index++) {
      int pageObjectNo = pageObjectNos.get(index);
      int contentObjectNo = pageObjectNo + 1;
      String content = pageContent(title, pages.get(index), index + 1, pages.size());
      int contentLength = content.getBytes(StandardCharsets.UTF_8).length;
      objects.add(
          pageObjectNo
              + " 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 "
              + fontObjectNo
              + " 0 R >> >> /Contents "
              + contentObjectNo
              + " 0 R >>\nendobj\n");
      objects.add(
          contentObjectNo
              + " 0 obj\n<< /Length "
              + contentLength
              + " >>\nstream\n"
              + content
              + "\nendstream\nendobj\n");
    }

    String header = "%PDF-1.4\n";
    StringBuilder body = new StringBuilder(header);
    List<Integer> offsets = new ArrayList<>();
    int offset = header.getBytes(StandardCharsets.UTF_8).length;
    for (String object : objects) {
      offsets.add(offset);
      body.append(object);
      offset += object.getBytes(StandardCharsets.UTF_8).length;
    }
    int xrefOffset = offset;
    StringBuilder xref = new StringBuilder();
    xref.append("xref\n0 ").append(objects.size() + 1).append("\n");
    xref.append("0000000000 65535 f\n");
    for (Integer itemOffset : offsets) {
      xref.append("%010d 00000 n\n".formatted(itemOffset));
    }
    xref.append("trailer\n<< /Size ")
        .append(objects.size() + 1)
        .append(" /Root 1 0 R >>\nstartxref\n")
        .append(xrefOffset)
        .append("\n%%EOF\n");
    return body.append(xref).toString().getBytes(StandardCharsets.UTF_8);
  }

  private List<List<String>> pages(List<String> lines) {
    List<String> safeLines = lines == null || lines.isEmpty() ? List.of("") : lines;
    List<List<String>> result = new ArrayList<>();
    for (int index = 0; index < safeLines.size(); index += LINES_PER_PAGE) {
      result.add(safeLines.subList(index, Math.min(index + LINES_PER_PAGE, safeLines.size())));
    }
    return result;
  }

  private String pageContent(String title, List<String> lines, int pageNo, int pageCount) {
    StringBuilder content = new StringBuilder();
    content.append("BT\n/F1 16 Tf\n50 790 Td\n(").append(escape(title)).append(") Tj\n");
    content
        .append("/F1 9 Tf\n395 0 Td\n(Page ")
        .append(pageNo)
        .append(" / ")
        .append(pageCount)
        .append(") Tj\n");
    content.append("50 760 Td\n/F1 10 Tf\n");
    for (String line : lines) {
      content.append("(").append(escape(line)).append(") Tj\n0 -18 Td\n");
    }
    content.append("ET");
    return content.toString();
  }

  private static String escape(String value) {
    return String.valueOf(value).replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
  }
}
