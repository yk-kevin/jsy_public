# ExecPlan：V3 校正依頼書截图版操作説明書

状态：Done
负责人：Codex
创建日期：2026-05-18
最后更新：2026-05-18

## 目标

本版本处理客户反馈的校正依頼書使用卡点。目标是在最新版使用说明书中加入远端前端真实操作界面的截图说明，并额外输出一份可交付给客户阅读的 DOCX 操作说明书。

## 非目标

- 不修改业务代码。
- 不修改前端 UI 文案、菜单、路由或权限。
- 不修改 API 契约、数据库表、迁移或种子数据。
- 不在生产环境写入、保存或推进校正依頼数据。
- 不把文档改写成需求 spec、技术设计或部署说明。

## 触发来源

用户在 2026-05-18 反馈：客户今天使用时卡在校正依頼書，需要拿最新使用书去远端服务器上查看，并在最新使用文档中加入使用截图说明。用户随后确认可以用 DOC 文档方式交付。

## 调研记录

- `product.md`：确认一期主线中校正依頼書是概算見積客户反馈后的关键节点。
- `plan.md`：确认 V2 最新演示操作説明書已完成，本次作为新的客户反馈补强版本处理。
- `PLANS.md`：确认操作说明书可输出客户可读版本，文档叙述和验证记录默认中文，客户可见说明默认日语。
- `docs/operations/user-manual.md`：确认最新使用说明书中校正依頼書章节已有文字步骤，但缺少截图说明。
- `apps/tcp-erp-admin/src/pages/proofs/ProofListPage.tsx`：确认校正依頼一覧按状态路由到校正依頼書、工場生産・発送或校正品受入・仕分け。
- `apps/tcp-erp-admin/src/pages/proofs/ProofDetailPage.tsx`：确认校正依頼書页面包含 `制版へ送信`、`依頼書を保存`、`顧客原稿サンプル要望`、`サンプル要望を保存`、`アップロード PNG/PDF` 和 `追加スタイル`。
- 远端 `app-prod-01`：确认当前 admin 入口 `http://160.16.89.206` 可访问，运行镜像标签为 `local-upload-20260517150139-8d065d9e`。

## 已确认决策

- 本次只补强使用说明书和 DOCX，不改变系统行为。
- 截图来自远端当前版本的前端真实操作界面，截图中的业务编号、客户名和商品名使用示例值遮盖，不暴露远端真实业务数据。
- DOCX 日语版采用客户可读的日语说明，保留实际 UI 日语标签。
- 另行输出一份基于日语版 v1.1 原文翻译的中文 DOCX，中文正文解释业务含义，实际菜单、按钮和字段名继续保留日语 UI 标签。

## 需要用户确认的关键取舍

- 无。

## 未决问题

- 无。

## 范围

### 范围内

- 更新 `docs/operations/user-manual.md`。
- 新增校正依頼書相关截图资源。
- 生成截图版 DOCX 使用说明书。
- 记录远端查看和文档渲染验证。

### 范围外

- 不修复或重构校正依頼書功能本身。
- 不推进生产环境校正依頼状态。
- 不上传真实客户附件或保存生产数据。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | 远端确认校正依頼書入口和页面状态 | `curl`、SSH Docker Compose 状态、浏览器截图 | Done |
| M2 | 补充最新使用说明书截图说明 | 文档 diff review | Done |
| M3 | 生成 DOCX 客户版说明书 | DOCX 结构检查、QuickLook 首页缩略图检查 | Done |
| M4 | 收尾和结果记录 | `git status`、验证记录更新 | Done |

## 进度记录

- 2026-05-18 18:25：读取 ProductPlanGate 根文档和 V2 最新使用说明书，确认本次为客户反馈文档补强。
- 2026-05-18 18:30：远端 admin 入口可访问，Docker Compose 运行镜像标签为 `local-upload-20260517150139-8d065d9e`。
- 2026-05-18 18:33：使用远端当前画面截取校正依頼一覧、校正依頼書顶部、校正条件、顧客原稿サンプル要望四张截图，并将业务值遮盖为示例值。
- 2026-05-18 18:38：更新 `docs/operations/user-manual.md`，新增 `実操作画面：校正依頼書の作成`。
- 2026-05-18 18:39：生成 `docs/operations/salesone-user-manual-v1.1.docx`。
- 2026-05-18 18:44：完成 DOCX 结构检查、嵌入图片检查和 QuickLook 首页缩略图目检。LibreOffice 完整逐页渲染未完成，原因是本机缺少 `soffice` 且 Homebrew 下载 LibreOffice cask 长时间无进展后已停止。
- 2026-05-18 19:30：按用户要求另行生成中文翻译版 DOCX：`docs/operations/salesone-user-manual-v1.1-zh-cn.docx`，基于日语版 v1.1 原文翻译，并保留真实前端操作截图。

## 验证记录

- 2026-05-18：`curl -I http://160.16.89.206/` -> pass，远端 admin 入口返回 200。
- 2026-05-18：`.codex/skills/deploy-server-runbook/scripts/connect-saved-host.sh app-prod-01 ... ps --format json` -> pass，admin、backend 服务运行中，admin 镜像标签为 `local-upload-20260517150139-8d065d9e`。
- 2026-05-18：浏览器截图脚本 -> pass，生成 `docs/operations/assets/salesone-proof-01-list.png`、`salesone-proof-02-detail-top.png`、`salesone-proof-03-request-fields.png`、`salesone-proof-04-sample-demand.png`。
- 2026-05-18：`python render_docx.py docs/operations/salesone-user-manual-v1.1.docx --output_dir /tmp/salesone-user-manual-render --emit_pdf` -> fail，本机未安装 `soffice`。
- 2026-05-18：`brew install --cask libreoffice` -> stopped，下载 `LibreOffice_26.2.3_MacOS_x86-64.dmg` 长时间无进展，停止安装以避免阻塞交付。
- 2026-05-18：DOCX 结构检查 -> pass，`paragraphs=211`、`tables=26`、`inline_shapes=4`，关键标题和截图说明文字均存在。
- 2026-05-18：`unzip -l docs/operations/salesone-user-manual-v1.1.docx | rg 'word/media|document.xml'` -> pass，DOCX 内嵌 4 张截图图片。
- 2026-05-18：`qlmanage -t -s 1600 -o /tmp/salesone-user-manual-ql docs/operations/salesone-user-manual-v1.1.docx` -> pass，成功生成首页缩略图并完成目检。
- 2026-05-18：中文翻译版 DOCX 结构检查 -> pass，`paragraphs=150`、`tables=11`、`inline_shapes=4`，关键标题和“基于日语版 v1.1 原文翻译”说明均存在。
- 2026-05-18：`qlmanage -t -s 1600 -o /tmp/salesone-user-manual-zh-ql docs/operations/salesone-user-manual-v1.1-zh-cn.docx` -> pass，成功生成首页缩略图并完成目检。

## Diff Review 清单

- 范围符合本版本文档补强目标。
- 没有修改业务代码。
- 没有修改 API、数据库、路由、权限或部署配置。
- 没有在生产环境写入或推进业务状态。
- 截图中不暴露真实远端业务客户名、案件号和商品名。
- DOCX 已完成渲染目检后再交付。

## 结果

V3 已完成。最新版使用说明书已升级到 v1.1，并在校正依頼書章节加入远端前端真实操作界面的截图说明。同步生成了客户可读日语 DOCX：`docs/operations/salesone-user-manual-v1.1.docx`，以及基于日语原文翻译的中文 DOCX：`docs/operations/salesone-user-manual-v1.1-zh-cn.docx`。本轮未修改业务代码，未写入或推进远端生产业务数据。剩余风险是本机 LibreOffice 安装未完成，因此未能使用 `render_docx.py` 做完整逐页 PNG 渲染；已用 DOCX 结构检查、内嵌图片检查和 macOS QuickLook 首页缩略图目检作为兜底。
