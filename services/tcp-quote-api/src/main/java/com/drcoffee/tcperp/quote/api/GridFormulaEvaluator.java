package com.drcoffee.tcperp.quote.api;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class GridFormulaEvaluator {
  private static final MathContext MATH_CONTEXT = MathContext.DECIMAL64;
  private static final Pattern CELL_REF = Pattern.compile("^[A-Z]+[0-9]+$");
  private final Map<CellKey, CellInput> cells = new LinkedHashMap<>();
  private final Map<CellKey, Value> values = new HashMap<>();
  private final Map<CellKey, String> errors = new HashMap<>();
  private final Set<CellKey> visiting = new HashSet<>();

  Map<CellKey, CellResult> evaluate(List<CellInput> inputs) {
    cells.clear();
    values.clear();
    errors.clear();
    visiting.clear();
    for (CellInput input : inputs) {
      cells.put(new CellKey(input.sheetName(), normalizeRef(input.cellRef())), input);
    }
    for (CellKey key : cells.keySet()) {
      evaluateCell(key, true);
    }
    Map<CellKey, CellResult> results = new LinkedHashMap<>();
    for (CellKey key : cells.keySet()) {
      CellInput input = cells.get(key);
      Value value = values.getOrDefault(key, Value.number(BigDecimal.ZERO));
      results.put(key, new CellResult(format(value, input == null ? null : input.valueType()), errors.get(key)));
    }
    return results;
  }

  private Value evaluateCell(CellKey key, boolean strict) {
    if (values.containsKey(key)) {
      return values.get(key);
    }
    CellInput input = cells.get(key);
    if (input == null) {
      if (strict) {
        throw new FormulaException("Missing cell: " + key.sheetName() + "!" + key.cellRef());
      }
      return Value.number(BigDecimal.ZERO);
    }
    if (visiting.contains(key)) {
      errors.put(key, "Circular reference");
      throw new FormulaException("Circular reference: " + key.sheetName() + "!" + key.cellRef());
    }
    visiting.add(key);
    try {
      Value value;
      String formula = input.formulaText();
      if (formula != null && !formula.isBlank()) {
        value = new Parser(key.sheetName(), formula).parse();
      } else {
        value = parseRaw(input.rawValue());
      }
      value = normalizeValue(value, input.valueType());
      values.put(key, value);
      errors.remove(key);
      return value;
    } catch (FormulaException caught) {
      errors.put(key, caught.getMessage());
      Value zero = Value.number(BigDecimal.ZERO);
      values.put(key, zero);
      return zero;
    } finally {
      visiting.remove(key);
    }
  }

  private Value parseRaw(String raw) {
    if (raw == null || raw.isBlank()) {
      return Value.number(BigDecimal.ZERO);
    }
    String cleaned = raw.trim();
    try {
      return Value.number(parseNumber(cleaned));
    } catch (NumberFormatException ignored) {
      return Value.text(cleaned);
    }
  }

  private static String normalizeRef(String cellRef) {
    return cellRef == null ? "" : cellRef.trim().toUpperCase(Locale.ROOT);
  }

  private static BigDecimal parseNumber(String text) {
    String cleaned = text.replace(",", "").replace(" ", "").trim();
    if (cleaned.endsWith("%")) {
      return new BigDecimal(cleaned.substring(0, cleaned.length() - 1), MATH_CONTEXT)
          .divide(BigDecimal.valueOf(100), MATH_CONTEXT);
    }
    return new BigDecimal(cleaned, MATH_CONTEXT);
  }

  private static Value normalizeValue(Value value, String valueType) {
    if (value.kind() == ValueKind.NUMBER && isMoney(valueType)) {
      return Value.number(roundYen(value.number()));
    }
    return value;
  }

  private static boolean isMoney(String valueType) {
    return valueType != null && "money".equalsIgnoreCase(valueType.trim());
  }

  private static BigDecimal roundYen(BigDecimal value) {
    return value == null ? BigDecimal.ZERO : value.setScale(0, RoundingMode.HALF_UP);
  }

  private static String format(Value value, String valueType) {
    if (value.kind() == ValueKind.TEXT) {
      return value.text();
    }
    BigDecimal number = (isMoney(valueType) ? roundYen(value.number()) : value.number()).stripTrailingZeros();
    if (number.scale() < 0) {
      number = number.setScale(0);
    }
    return number.toPlainString();
  }

  record CellKey(String sheetName, String cellRef) {}

  record CellInput(String sheetName, String cellRef, String rawValue, String formulaText, String valueType) {
    CellInput(String sheetName, String cellRef, String rawValue, String formulaText) {
      this(sheetName, cellRef, rawValue, formulaText, "number");
    }
  }

  record CellResult(String calculatedValue, String errorMessage) {}

  private enum ValueKind {
    NUMBER,
    TEXT,
    LIST
  }

  private record Value(ValueKind kind, BigDecimal number, String text, List<Value> list) {
    static Value number(BigDecimal value) {
      return new Value(ValueKind.NUMBER, value, null, List.of());
    }

    static Value text(String value) {
      return new Value(ValueKind.TEXT, BigDecimal.ZERO, value, List.of());
    }

    static Value list(List<Value> values) {
      return new Value(ValueKind.LIST, BigDecimal.ZERO, null, values);
    }

    boolean truthy() {
      if (kind == ValueKind.TEXT) {
        return text != null && !text.isBlank();
      }
      if (kind == ValueKind.LIST) {
        return !list.isEmpty();
      }
      return number.compareTo(BigDecimal.ZERO) != 0;
    }
  }

  private final class Parser {
    private final String defaultSheet;
    private final String source;
    private int index;

    Parser(String defaultSheet, String formula) {
      this.defaultSheet = defaultSheet;
      this.source = formula.startsWith("=") ? formula.substring(1) : formula;
    }

    Value parse() {
      Value value = parseComparison();
      skipSpaces();
      if (!isEnd()) {
        throw error("Unexpected token");
      }
      return value;
    }

    private Value parseComparison() {
      Value left = parseExpression();
      skipSpaces();
      String op = null;
      if (match(">=")) {
        op = ">=";
      } else if (match("<=")) {
        op = "<=";
      } else if (match("<>")) {
        op = "<>";
      } else if (match(">")) {
        op = ">";
      } else if (match("<")) {
        op = "<";
      } else if (match("=")) {
        op = "=";
      }
      if (op == null) {
        return left;
      }
      Value right = parseExpression();
      int comparison;
      if (left.kind() == ValueKind.TEXT || right.kind() == ValueKind.TEXT) {
        comparison = asText(left).compareTo(asText(right));
      } else {
        comparison = asNumber(left).compareTo(asNumber(right));
      }
      boolean result =
          switch (op) {
            case ">=" -> comparison >= 0;
            case "<=" -> comparison <= 0;
            case "<>" -> comparison != 0;
            case ">" -> comparison > 0;
            case "<" -> comparison < 0;
            case "=" -> comparison == 0;
            default -> false;
          };
      return Value.number(result ? BigDecimal.ONE : BigDecimal.ZERO);
    }

    private Value parseExpression() {
      Value value = parseTerm();
      while (true) {
        skipSpaces();
        if (match("+")) {
          value = Value.number(asNumber(value).add(asNumber(parseTerm()), MATH_CONTEXT));
        } else if (match("-")) {
          value = Value.number(asNumber(value).subtract(asNumber(parseTerm()), MATH_CONTEXT));
        } else {
          return value;
        }
      }
    }

    private Value parseTerm() {
      Value value = parseFactor();
      while (true) {
        skipSpaces();
        if (match("*")) {
          value = Value.number(asNumber(value).multiply(asNumber(parseFactor()), MATH_CONTEXT));
        } else if (match("/")) {
          BigDecimal divisor = asNumber(parseFactor());
          if (divisor.compareTo(BigDecimal.ZERO) == 0) {
            throw error("Division by zero");
          }
          value = Value.number(asNumber(value).divide(divisor, MATH_CONTEXT));
        } else {
          return value;
        }
      }
    }

    private Value parseFactor() {
      skipSpaces();
      if (match("+")) {
        return parseFactor();
      }
      if (match("-")) {
        return Value.number(asNumber(parseFactor()).negate(MATH_CONTEXT));
      }
      return parsePrimary();
    }

    private Value parsePrimary() {
      skipSpaces();
      if (match("(")) {
        Value value = parseComparison();
        expect(")");
        return value;
      }
      if (peek() == '"') {
        return Value.text(readQuoted('"'));
      }
      if (peek() == '\'') {
        String sheet = readQuoted('\'');
        expect("!");
        CellReference start = readCellReference(sheet);
        return maybeRange(start);
      }
      if (Character.isDigit(peek()) || peek() == '.') {
        return Value.number(readNumber());
      }
      if (Character.isLetter(peek()) || peek() == '_' || peek() >= 128) {
        String token = readToken();
        skipSpaces();
        if (match("(")) {
          return function(token, readArguments());
        }
        if (match("!")) {
          CellReference start = readCellReference(token);
          return maybeRange(start);
        }
        if (CELL_REF.matcher(token.toUpperCase(Locale.ROOT)).matches()) {
          return maybeRange(new CellReference(defaultSheet, token.toUpperCase(Locale.ROOT)));
        }
        throw error("Unsupported token: " + token);
      }
      throw error("Unexpected token");
    }

    private Value maybeRange(CellReference start) {
      skipSpaces();
      if (!match(":")) {
        return evaluateCell(new CellKey(start.sheetName(), start.cellRef()), true);
      }
      CellReference end = readCellReference(start.sheetName());
      return Value.list(rangeValues(start, end));
    }

    private List<Value> readArguments() {
      List<Value> args = new ArrayList<>();
      skipSpaces();
      if (match(")")) {
        return args;
      }
      while (true) {
        args.add(parseComparison());
        skipSpaces();
        if (match(")")) {
          return args;
        }
        expect(",");
      }
    }

    private Value function(String rawName, List<Value> args) {
      String name = rawName.toUpperCase(Locale.ROOT);
      return switch (name) {
        case "SUM" -> Value.number(flatten(args).stream().map(this::asNumber).reduce(BigDecimal.ZERO, BigDecimal::add));
        case "MAX" -> Value.number(flatten(args).stream().map(this::asNumber).max(BigDecimal::compareTo).orElse(BigDecimal.ZERO));
        case "MIN" -> Value.number(flatten(args).stream().map(this::asNumber).min(BigDecimal::compareTo).orElse(BigDecimal.ZERO));
        case "ABS" -> Value.number(asNumber(requireArg(name, args, 0)).abs(MATH_CONTEXT));
        case "ROUND" -> Value.number(asNumber(requireArg(name, args, 0)).setScale(scaleArg(name, args), RoundingMode.HALF_UP));
        case "ROUNDUP" -> Value.number(asNumber(requireArg(name, args, 0)).setScale(scaleArg(name, args), RoundingMode.UP));
        case "ROUNDDOWN" -> Value.number(asNumber(requireArg(name, args, 0)).setScale(scaleArg(name, args), RoundingMode.DOWN));
        case "IF" -> {
          if (args.size() < 2 || args.size() > 3) {
            throw error("IF requires 2 or 3 arguments");
          }
          yield args.get(0).truthy()
              ? args.get(1)
              : args.size() == 3 ? args.get(2) : Value.number(BigDecimal.ZERO);
        }
        default -> throw error("Unsupported function: " + rawName);
      };
    }

    private List<Value> flatten(List<Value> args) {
      List<Value> values = new ArrayList<>();
      for (Value arg : args) {
        if (arg.kind() == ValueKind.LIST) {
          values.addAll(arg.list());
        } else {
          values.add(arg);
        }
      }
      return values;
    }

    private Value requireArg(String function, List<Value> args, int position) {
      if (args.size() <= position) {
        throw error(function + " missing argument");
      }
      return args.get(position);
    }

    private int scaleArg(String function, List<Value> args) {
      if (args.size() < 2) {
        return 0;
      }
      return asNumber(requireArg(function, args, 1)).intValue();
    }

    private List<Value> rangeValues(CellReference start, CellReference end) {
      if (!start.sheetName().equals(end.sheetName())) {
        throw error("Range must stay in one sheet");
      }
      CellCoordinate from = coordinate(start.cellRef());
      CellCoordinate to = coordinate(end.cellRef());
      int rowStart = Math.min(from.row(), to.row());
      int rowEnd = Math.max(from.row(), to.row());
      int colStart = Math.min(from.column(), to.column());
      int colEnd = Math.max(from.column(), to.column());
      List<Value> values = new ArrayList<>();
      for (int row = rowStart; row <= rowEnd; row++) {
        for (int col = colStart; col <= colEnd; col++) {
          values.add(evaluateCell(new CellKey(start.sheetName(), cellRef(col, row)), false));
        }
      }
      return values;
    }

    private CellReference readCellReference(String sheetName) {
      skipSpaces();
      String ref = readToken().toUpperCase(Locale.ROOT);
      if (!CELL_REF.matcher(ref).matches()) {
        throw error("Invalid cell reference: " + ref);
      }
      return new CellReference(sheetName, ref);
    }

    private BigDecimal readNumber() {
      int start = index;
      while (!isEnd() && (Character.isDigit(peek()) || peek() == '.')) {
        index++;
      }
      return new BigDecimal(source.substring(start, index), MATH_CONTEXT);
    }

    private String readToken() {
      int start = index;
      while (!isEnd()) {
        char ch = peek();
        if (Character.isLetterOrDigit(ch) || ch == '_' || ch == '.' || ch >= 128) {
          index++;
        } else {
          break;
        }
      }
      if (start == index) {
        throw error("Expected token");
      }
      return source.substring(start, index);
    }

    private String readQuoted(char quote) {
      expect(String.valueOf(quote));
      int start = index;
      while (!isEnd() && peek() != quote) {
        index++;
      }
      if (isEnd()) {
        throw error("Unclosed string");
      }
      String value = source.substring(start, index);
      index++;
      return value;
    }

    private void expect(String token) {
      skipSpaces();
      if (!match(token)) {
        throw error("Expected " + token);
      }
    }

    private boolean match(String token) {
      skipSpaces();
      if (source.startsWith(token, index)) {
        index += token.length();
        return true;
      }
      return false;
    }

    private char peek() {
      return isEnd() ? '\0' : source.charAt(index);
    }

    private boolean isEnd() {
      return index >= source.length();
    }

    private void skipSpaces() {
      while (!isEnd() && Character.isWhitespace(source.charAt(index))) {
        index++;
      }
    }

    private BigDecimal asNumber(Value value) {
      if (value.kind() == ValueKind.NUMBER) {
        return value.number();
      }
      if (value.kind() == ValueKind.TEXT) {
        try {
          return parseNumber(value.text());
        } catch (NumberFormatException ignored) {
          return BigDecimal.ZERO;
        }
      }
      return value.list().stream().map(this::asNumber).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private String asText(Value value) {
      return value.kind() == ValueKind.TEXT ? value.text() : format(value, null);
    }

    private FormulaException error(String message) {
      return new FormulaException(message + " near \"" + source.substring(Math.min(index, source.length())) + "\"");
    }
  }

  private record CellReference(String sheetName, String cellRef) {}

  private record CellCoordinate(int column, int row) {}

  private static CellCoordinate coordinate(String ref) {
    Matcher matcher = Pattern.compile("^([A-Z]+)([0-9]+)$").matcher(ref);
    if (!matcher.matches()) {
      throw new FormulaException("Invalid cell reference: " + ref);
    }
    String letters = matcher.group(1);
    int column = 0;
    for (int i = 0; i < letters.length(); i++) {
      column = column * 26 + (letters.charAt(i) - 'A' + 1);
    }
    return new CellCoordinate(column, Integer.parseInt(matcher.group(2)));
  }

  private static String cellRef(int column, int row) {
    StringBuilder letters = new StringBuilder();
    int value = column;
    while (value > 0) {
      value--;
      letters.insert(0, (char) ('A' + (value % 26)));
      value /= 26;
    }
    return letters + String.valueOf(row);
  }

  private static final class FormulaException extends RuntimeException {
    FormulaException(String message) {
      super(message);
    }
  }
}
