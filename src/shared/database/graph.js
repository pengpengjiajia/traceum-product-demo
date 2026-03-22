// 向后兼容：旧路径重导出引擎层
// 所有消费者通过 @shared/database barrel 或直接 import 此文件仍正常工作
export * from '../../engines/graph';
