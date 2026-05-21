# ExecPlan: 原価計算テンプレート名称重複禁止

状態: Done
責任者: Codex
作成日: 2026-05-21
最終更新: 2026-05-21

## 目標

原価計算 Grid テンプレートの一覧で同名テンプレートが複数表示されないよう、テンプレート名をシステム上で一意にする。あわせて、現在のローカル検証データは画面上の先頭行 `ID: 4` だけを残し、それ以外の原価計算テンプレートを削除する。

## 非目標

- 原価計算 Grid の行・列・計算式仕様は変更しない。
- 仕様テンプレートや案件作成フローの振る舞いは変更しない。
- 既存 workbook の履歴データは削除しない。

## 触発来源

2026-05-21 のユーザー指示: 原価計算テンプレート画面で「名前不允许重复; 然后除了第一条数据把其他都删掉」。

## 調査記録

- `product.md`: V11 まで完了済みで、原価計算テンプレートは quote/platform 領域。
- `plan.md`: 現在アクティブな ExecPlan はなし。
- `PLANS.md`: API / DB / Grid テンプレート変更は ExecPlan 対象。
- `docs/requirements/cost-grid-template-gap-list.md`: 原価計算 Grid テンプレートは構造化 seed / 草稿として運用。
- `docs/requirements/salesone-customer-feedback-20260519.md`: CF-20260519-07 / 12 が原価計算柔軟化と商品・顧客別テンプレートに対応。
- `docs/db/core-entities.md`: `quote_cost_grid_template_versions` と `platform_spec_templates.cost_grid_template_version_id` の関係を確認。
- `docs/api/contracts.md`: `GET /api/quote/v1/cost-grid-templates` などがテンプレート API。
- `services/tcp-quote-api/.../QuoteWorkflowController.java`: copy/update/publish/save-as-template がテンプレート名を書き込む入口。

## 已确认决策

- テンプレート名は全体で重複禁止とする。
- ローカルデータは画面上の先頭行 `template_version_id = 4` を残す。
- 重複禁止は API 入力検証と DB 一意制約の両方で担保する。
- 削除対象テンプレートに紐づく仕様テンプレート参照は、残すテンプレートへ寄せてから削除する。

## 需要用户确认的关键取舍

なし。今回のユーザー指示で範囲と残す対象が明確。

## 未决问题

なし。

## 范围

### 范围内

- 原価計算テンプレート名の重複チェックを追加。
- `quote_cost_grid_template_versions.template_name` に一意制約を追加。
- ローカル / migration 上で `template_version_id = 4` 以外のテンプレート構造データを削除。
- API テスト追加。

### 范围外

- 画面デザイン変更。
- 原価計算 workbook 履歴の削除。
- 仕様テンプレートそのものの削除。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | API / DB 名称重複禁止 | quote API test / DB constraint check | Done |
| M2 | ローカルデータ整理 | SQL count / ブラウザ一覧確認 | Done |

## 进度记录

- 2026-05-21: 計画作成。実装開始。
- 2026-05-21: quote API の重複名チェック、V92 migration、API テストを追加。
- 2026-05-21: ローカル quote API を再パッケージして再起動し、MySQL を V92 へ migration。

## 验证记录

- `mvn -pl services/tcp-quote-api -am -Dtest=TcpQuoteApiApplicationTests "-Dsurefire.failIfNoSpecifiedTests=false" test`: PASS。Flyway V92 と重複名 409 を確認。
- `mvn -pl services/tcp-quote-api -am test`: PASS。quote API 全 9 tests。
- `mvn -pl services/tcp-quote-api -am -DskipTests package`: PASS。quote API jar 再作成。
- `http://localhost:8082/actuator/health`: `UP`。
- MySQL 確認: `quote_cost_grid_template_versions` は `template_version_id = 4` の 1 件のみ。`uk_quote_cost_grid_template_versions_name` が存在。
- Local API 確認: `POST /api/quote/v1/cost-grid-templates/4/copy` with default duplicate name returns `409`。
- Browser 確認: `http://127.0.0.1:5176/masters/cost-grid-templates` の公共テンプレートは `(1)`、表示行は `標準新規案件 原価Grid 21092237 / ID: 4` のみ。

## Diff Review 清单

- 範囲は quote 原価計算テンプレートに限定。
- 不要な互換分岐や fallback を追加しない。
- 生産ページに mock/fallback 業務データを追加しない。
- テストとローカル DB 確認を記録する。

## 结果

完了。テンプレート名は API と DB 制約の両方で重複禁止になり、ローカルデータは画面先頭の `ID: 4` のみを残した。
