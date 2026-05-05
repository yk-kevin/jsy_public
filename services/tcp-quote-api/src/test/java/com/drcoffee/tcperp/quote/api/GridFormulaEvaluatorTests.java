package com.drcoffee.tcperp.quote.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class GridFormulaEvaluatorTests {
  private final GridFormulaEvaluator evaluator = new GridFormulaEvaluator();

  @Test
  void recalculatesQuantitySheetCoreFormulas() {
    Map<GridFormulaEvaluator.CellKey, GridFormulaEvaluator.CellResult> results =
        evaluator.evaluate(
            List.of(
                moneyCell("16200", "L1", "355", null),
                cell("16200", "R1", "0", null),
                cell("16200", "L8", "18", null),
                cell("16200", "L9", "900", null),
                cell("16200", "L10", null, "=L8*L9"),
                moneyCell("16200", "Y1", null, "=L10*L1+R1"),
                cell("16200", "AC13", null, "=L10+(L8*20)"),
                moneyCell("16200", "AF13", "227.25", null),
                moneyCell("16200", "AH13", null, "=AC13*AF13"),
                moneyCell("16200", "AH16", "102600", null),
                moneyCell("16200", "AJ43", null, "=SUM(AH13:AI42)"),
                moneyCell("16200", "AA43", null, "=AJ43/L10"),
                cell("16200", "AH1", null, "=(Y1-AJ43)/Y1")));

    assertValue(results, "16200", "L10", "16200");
    assertValue(results, "16200", "Y1", "5751000");
    assertValue(results, "16200", "AC13", "16560");
    assertValue(results, "16200", "AH13", "3759120");
    assertValue(results, "16200", "AJ43", "3861720");
    assertValue(results, "16200", "AA43", "238");
    assertValue(results, "16200", "AH1", "0.3285133020344288");
  }

  @Test
  void supportsCrossSheetReferencesAndFirstWaveFunctions() {
    Map<GridFormulaEvaluator.CellKey, GridFormulaEvaluator.CellResult> results =
        evaluator.evaluate(
            List.of(
                cell("本体(※8面に変更)", "S77", "13194", null),
                cell("本体(※8面に変更)", "V82", "8", null),
                cell("本体(※8面に変更)", "V83", null, "=ROUNDUP(S77/V82+6,0)"),
                cell("本体(※8面に変更)", "X80", "710", null),
                cell("本体(※8面に変更)", "X83", null, "=V83*X80"),
                cell("本体(※8面に変更)", "Z83", null, "=((866.3*V83)+X83)/S77"),
                cell("本体(※8面に変更)", "AA83", null, "=ROUNDDOWN(Z83*1.15,2)"),
                moneyCell("16200", "AF13", null, "='本体(※8面に変更)'!AA83"),
                moneyCell("16200", "AH13", null, "=MAX(AF13, 200)"),
                cell("16200", "AI13", null, "=MIN(ABS(-3), ROUND(2.55,1))"),
                cell("16200", "AJ13", null, "=IF(AH13>200,1,0)")));

    assertValue(results, "本体(※8面に変更)", "V83", "1656");
    assertValue(results, "16200", "AF13", "228");
    assertValue(results, "16200", "AH13", "228");
    assertValue(results, "16200", "AI13", "2.6");
    assertValue(results, "16200", "AJ13", "1");
  }

  @Test
  void reportsFormulaErrorsWithoutStoppingWorkbookEvaluation() {
    Map<GridFormulaEvaluator.CellKey, GridFormulaEvaluator.CellResult> results =
        evaluator.evaluate(
            List.of(
                cell("16200", "A1", null, "=MISSING1"),
                cell("16200", "A2", null, "=10/0"),
                cell("16200", "A3", null, "=UNKNOWN(1)"),
                cell("16200", "B1", null, "=B2"),
                cell("16200", "B2", null, "=B1"),
                cell("16200", "C1", "5", null),
                cell("16200", "C2", null, "=C1*2")));

    assertErrorContains(results, "16200", "A1", "Missing cell");
    assertErrorContains(results, "16200", "A2", "Division by zero");
    assertErrorContains(results, "16200", "A3", "Unsupported function");
    assertErrorContains(results, "16200", "B2", "Circular reference");
    assertValue(results, "16200", "C2", "10");
  }

  private GridFormulaEvaluator.CellInput cell(String sheetName, String cellRef, String rawValue, String formulaText) {
    return new GridFormulaEvaluator.CellInput(sheetName, cellRef, rawValue, formulaText);
  }

  private GridFormulaEvaluator.CellInput moneyCell(String sheetName, String cellRef, String rawValue, String formulaText) {
    return new GridFormulaEvaluator.CellInput(sheetName, cellRef, rawValue, formulaText, "money");
  }

  private void assertValue(
      Map<GridFormulaEvaluator.CellKey, GridFormulaEvaluator.CellResult> results,
      String sheetName,
      String cellRef,
      String expected) {
    GridFormulaEvaluator.CellResult result = results.get(new GridFormulaEvaluator.CellKey(sheetName, cellRef));
    assertNotNull(result);
    assertEquals(expected, result.calculatedValue());
    assertEquals(null, result.errorMessage());
  }

  private void assertErrorContains(
      Map<GridFormulaEvaluator.CellKey, GridFormulaEvaluator.CellResult> results,
      String sheetName,
      String cellRef,
      String expected) {
    GridFormulaEvaluator.CellResult result = results.get(new GridFormulaEvaluator.CellKey(sheetName, cellRef));
    assertNotNull(result);
    assertNotNull(result.errorMessage());
    assertTrue(result.errorMessage().contains(expected), result.errorMessage());
  }
}
