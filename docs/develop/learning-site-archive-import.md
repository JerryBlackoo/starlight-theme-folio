# 学习站受控归档导入

[English](learning-site-archive-import.en.md)

## 范围与依赖

`F-006` 在已有 `F-005` 公开交换契约之上增加 Linux 文件系统暂存与激活。入口为 `scripts/import-archive.mjs`，复用 `src/lib/archive-adapter.ts` 的原始字节、权利、引用、字段和区间校验。调用方必须通过独立可信渠道提供清单 SHA-256、数据集版本及明确的 `public` 受众。包里的声明不能替代这个 pin。

实现只接受已下载的目录，不访问来源 URL，不从权利声明推导未来网络许可。公开测试全部为本仓原创合成材料。暂存结果不会写入 Astro 内容集合、站点公共目录或 Pagefind；`F-007` 的元数据映射、`F-009` 的安全显示、后续全文索引及 `F-039` 的人工回滚策略分别继续约束其消费方式。

父分支包含 PR #62 的固定 Unicode 15.0 分类修复；其独立复核与跨运行时验收仍单独保留。本功能成功不代表父契约、参考站证据或整个 Issue 已通过。

## 调用与存储

使用 Node 24、仓库固定依赖和独立云端 Linux 文件系统。输入根与存储根必须是绝对路径，不能使用符号链接或重叠目录。存储根须预先存在、由当前用户拥有，且无组或其他用户访问位。导入器进一步拒绝应用仓库内部的存储位置；运维也须确保该位置不属于任何其他服务器的公开目录。

```sh
mkdir -m 700 /srv/folio-private-store
node scripts/import-archive.mjs \
  --input /srv/downloaded-public-exchange \
  --store /srv/folio-private-store \
  --manifest-sha256 TRUSTED_MANIFEST_SHA256 \
  --dataset-version TRUSTED_DATASET_VERSION \
  --audience public
```

程序接口如下。`readCurrentArchive` 重新验证当前版本，返回 pin 与冻结的目录元数据；不返回正文。新建空存储返回 `null`。调用方得到的元数据不能作为另一个输入包的权限证明。

```js
import { activateArchive, readCurrentArchive } from "../../scripts/import-archive.mjs";

await activateArchive({
  inputDirectory: "/srv/downloaded-public-exchange",
  storeDirectory: "/srv/folio-private-store",
  pin: {
    manifestSha256: "independently-verified-64-lowercase-hex-characters",
    datasetVersion: "original-v1",
    audience: "public",
  },
});
const current = await readCurrentArchive({ storeDirectory: "/srv/folio-private-store" });
```

存储布局为 `versions/<manifestSha256>/package/` 下的原包字节，以及同级 `catalog.json`。`current.json` 是原子替换的指针，绑定清单、数据集、目录哈希和内容配置。`staging/` 仅供本轮随机标识目录和待切换指针使用；`rejections/` 仅保存无正文、无来源 URL、无提交路径的错误代码报告。`history/` 在尝试下一次激活前保存已观察到的当前指针，区分已被替换的历史版本与尚未激活的完整暂存版本。

文件以 `0600`、受管理目录以 `0700` 创建。导入器不自动删除任何已保存版本，不自动移除既有锁。存储所有者和采用同一锁的写入进程属于信任边界；本机制不试图防御拥有相同系统身份、可以重写整个存储的其他程序。

## 校验与内容边界

根路径逐级打开并拒绝符号链接。Linux 文件描述符路径固定已打开目录，后续操作不重新解析可变父路径。允许的输入名称只有清单、七张固定 JSONL 表和 `blobs/<64 位小写哈希>`。只读普通单硬链接文件，以读取前后的大小、修改时间和状态变化发现不稳定输入；文件计数、字节总量、单文件大小和清单大小均有限制。

导入器将受控快照写入私有暂存区，再从实际暂存文件读回，调用完整 `F-005` 验证器。默认上限为 100,000 个文件、总计 128 MiB、单文件 16 MiB、清单 64 KiB；正文另限 4 MiB 和 250,000 个解析节点。调用方可通过 `limits` 收紧 `maxFiles`、`maxTotalBytes`、`maxFileBytes`、`maxBodyBytes`，不能放宽上限。包的原始字节不被换行正规化或重新编码。

初始内容配置 `inert-text-v1` 只接纳 UTF-8 `text/plain` 与 `text/markdown`。复用既有 Markdown 依赖的解析器，外来内容仅进入 `parse()`；初始化解析上下文时渲染的字符串为空。不会把外来正文交给 MDX、Kit 组件、导出降级引擎或模板求值。

默认拒绝原始 HTML、完整或不完整的 JSX 标签、模块导入导出、front matter、控制字符、嵌入图片及非 HTTPS／片内锚点链接。围栏与行内代码作为惰性示例保留；普通数学不等式和 CRLF 原字节也保留。该策略是保守的准入检查，不是通用 HTML 净化器。当前不接纳 HTML、MDX、SVG、脚本或二进制图像包，也不自动剥离这些内容；安全媒体与复杂组件支持须由后续工作明确扩展并独立验收。

目录状态独立于正文是否纳入：合法的仅目录、未决和阻止条目会保留其合法元信息；零题文档、未分类文档和独立资产也不会被题目数量过滤。只有原契约允许交付的正文才可能出现在最终版本内。

## 原子提交、失败和恢复

一次激活持有排他创建的 `.activation.lock`。已有当前版本先被完整重验；本轮暂存验证和目录投影完成后同步文件与目录，再将完整版本目录移入 `versions/`。最后一次同文件系统 `rename` 替换 `current.json`，读者只会取得完整旧指针或完整新指针。

指针切换前发生的任何拒绝不会改变当前指针；旧版本原字节保持。普通清理会移除本轮暂存文件并释放本轮自己的锁。指针切换前发生 I/O 故障可能留下完整、尚未激活的版本，使用相同独立 pin 重试会先完整重验它。重复激活当前版本返回 `UNCHANGED`。导入器拒绝直接重新激活已被替换的历史版本，避免把失败恢复变成未经复核的历史回滚。

指针切换是提交点。若提交之后目录同步失败，返回 `ACTIVATED` 与 `durability: UNKNOWN_AFTER_COMMIT`，不会声称旧指针仍在。若清理失败，`cleanupStatus` 明确为 `INCOMPLETE`，可能保留私有暂存内容或锁，须核对实际文件系统后人工恢复。进程崩溃也可能留下锁或暂存区；不要自动清锁、发布暂存内容或在未验证状态下强行回滚。

最终指针 `rename` 本身报错时，不能仅凭异常认定切换未发生。导入器继续持锁，完整重验实际当前版本：确认候选指针后报告 `ACTIVATED` 与同步状态不确定；观察到旧值、没有当前值或无法读回时，均明确返回 `COMMIT_OUTCOME_UNKNOWN` 与 `UNKNOWN_COMMIT_RESULT`。报告记录实际观察，不伪造 `REJECTED` 或“旧版本未变”。独占创建临时指针即记录清理责任，即使写入或同步随后失败也会清理；异常重命名已移走临时文件时，缺失原临时路径不被误报成清理失败。

`COMMIT_OUTCOME_UNKNOWN` 还会保留本轮 `.activation.lock`，并返回 `writeBarrier: RETAINED_FOR_RECOVERY`。后续写者继续被阻止，直到运维停止相关写入、核对实际状态并明确处理该锁；导入器不会因为读到旧值就自行解除这个屏障。已完整重验候选指针的 `ACTIVATED` 结果则按既有清理规则处理锁。

CLI 正常激活或幂等操作返回 `0`；提交前明确拒绝返回 `1` 和脱敏 JSON；同步／清理不完整或提交结果未知返回 `2`。需要恢复时先停止其他写入进程，保留错误报告和旧版本，以 `readCurrentArchive` 核对实际当前 pin，再处理已确认无主的临时状态。历史回滚、撤回与删除需要后续专门的权限复核流程。

## 验证与浏览器证据

专项测试实际创建目录、文件、符号链接和并发写入，覆盖原包落盘、完整读取、权限拒绝、错误 hash、未知组件、范围限制、锁保留、坏指针、读时文件变化、提交前故障重试、临时指针写入／同步失败、重命名应答丢失及读回失败、提交后同步不确定及清理失败。故障注入是对真实临时文件的可靠性模拟，不冒称已观察到物理存储故障。所有测试输入为原创 `example.invalid` 数据。测试同时保留原 `F-005` 回归，不能把编译或断言通过当作参考站等价证明。

`.github/workflows/archive-import.yml` 在独立 GitHub Actions Linux runner 中检出本 PR 的真实头，运行原契约与新增测试、格式、lint、类型、双语文档、npm 包清单和真实应用构建。测试管道明确使用带 `pipefail` 的 Bash，并以预期失败控制验证 `tee` 不会掩盖 Node 的非零退出。原始 TAP 与提交／树／运行环境收据单独保存。

这是不改变 UI 的文件导入功能，但仍补适用页面证据。第二个 job 复用固定 `5ddcf75ae142aec851d478121a8789b47d8fe6da` 的既有 `F-041` Playwright 测试及稳定截图逻辑，只将应用工作目录和输出目录绑定到本 PR。四种桌面／移动、浅色／深色组合实际操作首页、阅读、答案开合、搜索、滚动与刷新；保存原图、连续采样证明、断言及 trace。收据分别记录应用提交和原测试提交，不能把合成页面称为真实外部参考，也不能把这些页面称为已导入正文的渲染。

继续使用已有 `F-044` 验收机制和真实独立 Agent 复核，不新增另一套审批判定器。父 PR、参考图覆盖、权限与 required review 规则仍各自有效；本工作流无合并或关单权限，也不自动关闭 `F-006`。
