# 多级分类

> 状态：已定。主题提供分类页与 sidebar 分组能力，分类数据本身属于站点。

[English](categories.en.md) | 中文

## 数据形状

站点维护一份树，最多三级；`path` 与内容目录同名：

```ts
export type CategoryNode = {
  name?: string;
  path: string;
  additionalDocs?: string[];
  children?: CategoryNode[];
};
```

## 路由

| URL | 内容 |
| --- | --- |
| `/categories` | 一级分类卡片总览 |
| `/categories/{l1}` | 该分类的子分类折叠区块 + 直属文章 |
| `/categories/{l1}/{l2}` | 同上，逐级下钻 |
| `/categories/{l1}/{l2}/{l3}` | 叶子分类文章列表 |

## 生成规则

- 文档 ID 的目录段按**最长前缀匹配**得到主要分类。节点的 `additionalDocs` 还可列出文档 ID，使文章进入额外分类。同一文档的各入口共用原链接，父类汇总按不同文档计数。
- `/categories` 总览页按瀑布流渲染互斥卡片（`CategoryCard`：存在子分类时展示最多 8 枚子分类药丸，否则展示最新 4 篇文章，卡片底部显示双行统计）。
- 分类分支页统一语义 `<h1>` 标题并按发布日期降序排列；子分类树（`CategorySubTree`）区分 L2 折叠块、L3 1/2/3 列等宽圆角分格卡与 L4+ 嵌套折叠，所有分支标题均支持点击直达；直属文章与叶子列表共用紧凑日期分组组件 `PostRows`（首篇自动标注 `ink` 「最新」徽章，无日期文章平滑回退）。
- `categories.defaultOpen` 控制分类分支页初次打开和刷新时的折叠状态，并应用到嵌套分组。默认展开，设为 `false` 时默认收起。页面上的全部展开与收起控件仍可使用。
- 分类页不进搜索索引（`pagefind: false`），也不进 sitemap 之外的重复入口。

## Sidebar

- 分组由同一棵树生成，可折叠；条目排序按 `pubDatetime` 降序，缺失视作 0 排最后。生成侧栏使用扫描到的文档路径匹配 `additionalDocs`，多语言站点可针对相应内容根目录配置扫描。
- 跳过 `_` 前缀、`draft: true`、空分类。
- 分组与条目文案走 `t()` 或站点的 `translations`，主题不写死中文。

## 约束

- 主题不内置任何具体分类名或站点路由；`categories` 选项接收站点导出的树。
- 分类页与 sidebar 必须用同一份树，禁止两处各写一份。
- 旧路径重定向由站点负责，主题不生成重定向表。

## 验收

- 三级分类各建一页，面包屑与高亮正确。
- 一篇文章可以从多个配置分类进入，每个分类内只列一次，公共父类也只计一次。
- 分类页 HTML 里无 `data-pagefind-body`。
