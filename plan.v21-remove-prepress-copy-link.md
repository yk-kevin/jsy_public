# ExecPlan：V21 删除送制版内部链接弹窗

状态：Done
负责人：Codex
创建日期：2026-05-24
最后更新：2026-05-24

## 目标

营业在校正依頼书点击 `制版へ送信` 后，只完成状态推进和站内信通知，不再弹出“内部链接复制”弹窗，也不再要求营业把链接复制给制版担当。

## 非目标

- 不新增案件或校正状态。
- 不新增菜单、页面或单据。
- 不改变制版处理页 `/proofs/:proofNo/prepress` 的存在意义；该页面继续作为站内信点击后的跳转目标。
- 不改变后端 `send-prepress` 的站内信生成逻辑。

## 触发来源

用户反馈：截图中的“制版へ送信しました”内部链接复制设计现在不要了，因为已经有站内信。

## 开发前判断

1. 业务环节：校正依頼的営業送制版交接。
2. 影响领域模块：`production` 的校正流程前端交互；`platform` 站内信作为既有通知能力保留。
3. 是否新增状态：否。
4. 是否新增菜单或页面：否。
5. 是否新增单据：否。
6. 是否需要审批：否。
7. 是否需要文件/PDF/Excel/Grid 输出：否。
8. 是否影响一期范围：不扩大一期范围，只删除与站内信重复的旧交接 UI。

## 已确认决策

- 営業送制版后，制版担当通过站内信进入对应校正轮次的制版处理页。
- 前端不再拼接、展示或复制 `/proofs/{proofNo}/prepress` 内部链接。
- 发送成功后只显示普通成功提示 `制版へ送信しました`。
- 删除旧弹窗时不保留兼容分支、fallback 或隐藏入口。

## 范围内

- `apps/tcp-erp-admin/src/pages/proofs/ProofDetailPage.tsx`
- `apps/tcp-erp-admin/src/App.test.tsx`
- 当前产品事实和计划文档同步。

## 范围外

- 后端通知投递规则重做。
- 通知列表 UI 重做。
- 制版页面权限或路由重做。

## 验证记录

- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin test -- --run src/App.test.tsx` 通过：75 tests。
- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin run lint` 通过。
- Browser 本地验收：在固定入口 `http://localhost:5173/proofs/PR-DEMO-20260524-110119-01` 点击 `制版へ送信` 后，页面只出现成功提示；`ant-modal` 数量为 0，`リンクをコピー` 按钮数量为 0，`/prepress` 链接输入框数量为 0。
- 旧关键词确认：当前业务代码中不再存在 `handoffLink`、`copyHandoffLink`、`internalProofLink`、`この内部リンクを制版担当へ送ってください`。

## Diff Review

- `ProofDetailPage` 删除内部链接拼接、clipboard 写入、链接复制 Modal 和 `CopyOutlined` 图标依赖。
- `sendToPrepress` 保持保存依頼书、调用 `send-prepress` 和刷新校正详情；成功后只显示 `制版へ送信しました`。
- `App.test.tsx` 将旧“显示内部链接”断言改为“发送后不显示复制链接弹窗/输入框”，并保持必填校验失败时不提交的覆盖。
- `product.md` 和 `docs/flows/quote-to-proof-spec.md` 同步：送制版由站内信承接跳转，不再展示内部链接复制弹窗。

## 结果

- V21 完成。营业送制版后不再要求复制内部链接；制版担当继续通过站内信进入对应校正轮次的制版处理页。
