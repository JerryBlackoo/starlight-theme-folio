# F-044 独立验收门禁

中文 | [English](independent-review-gate.en.md)

此门禁绑定开放 PR 的当前 head。它要求至少一名不是 PR 作者的 GitHub 账号，在当前 head 上提交 `APPROVED` 审查，并要求清单所列 CI check 在同一 head 上成功。旧 head 的批准、作者自评、挂起检查、失败检查、缺失证据、未解决差异或仍有阻塞都会拒绝通过。

## 证据清单

清单路径为 `docs/learning-site/review-evidence.json`，schema 为 `folio.independent-review-evidence/v1`。每项必须填写 `feature_id`、`evidence_kind`、`required_checks`、`test_assertions`、`differences` 和 `blockers`。

- UI 功能必须分别提供 `reference`、`before`、`after` 三阶段截图的私有证据 ID、SHA-256、相对路由、视口和主题。验证器只检查哈希字段格式，不会读取私有截图或重算截图字节的哈希；独立审查者必须取得原件、核对 SHA-256 并亲自查看截图，不把合成页面当成原站证据。
- 非 UI 工程改动不得伪造截图，但必须提供通过的可复现断言和带 SHA-256 的测试证据。
- `differences` 中每项都必须写明 `resolution: "resolved"` 与处理说明；尚未修复的差异写入 `blockers` 并保持拒绝。
- GitHub reviewer 身份、PR 作者、PR 当前 head 和 check-run 状态来自 GitHub API，不由清单自报。批准必须对应准确的当前 head。
- 单纯的审查留言和待提交审查保留该审查者最近的正式决定。正式决定被撤销后，需重新提交明确决定才会生效。

截图及含真实页面内容的证据必须保存在私有证据空间。公开仓仅能保存合成或脱敏样例、证据 ID 和哈希。清单中出现哈希不等于验证器已经验证截图字节；哈希本身也不能证明截图内容真实或功能与参考页相同，独立审查者必须检查实际图片、测试结果和哈希对应关系。

## 运行与复核

```sh
node --test tests/verification/independent-review-gate.test.mjs
```

GitHub Actions 在 PR 更新和新 review 提交后运行同一验证器。必须先让普通 CI 在当前 head 上全部成功，再由独立 reviewer 查看该 head 的实际证据并提交批准；过时批准不会放行更新后的提交。若审批后必需 CI 仍未完成，应等待 CI 后重新提交审查，使 review 事件重跑门禁。门禁不会在单纯 CI 完成时自动重跑。门禁只报告接受或具体拒绝原因，不会替审查者合并 PR 或关闭 Issue。

当前清单和测试使用合成数据，仅证明拒绝规则能工作；它们不宣称 BrushUP 站点已经复刻，也不满足真实页面的截图对照验收。

## 回滚

撤销 F-044 提交中的 workflow、验证器、测试和本文档；无主题 UI、数据或用户记录被更改。
