/**
 * engines/thought-template — 想法模板引擎
 *
 * 实时 Markdown 编辑 + @mention 补全 + 键盘工具栏 + 编辑器状态机
 * 目前由 BioDetailScreen 消费，未来可扩展到行动沉思区、日记编辑等
 */

// UI 组件
export { default as LiveMarkdownEditor } from './LiveMarkdownEditor';
export { default as ThoughtDocumentEditor } from './ThoughtDocumentEditor';
export { default as AutocompleteInput, TYPE_CONFIG } from './AutocompleteInput';
export { default as MarkdownToolbar } from './MarkdownToolbar';
export { resolveMarkdownNewlineEdit } from './newlineContinuation';

// 编辑器状态 Hook
export { default as useBioEditor } from './useBioEditor';
