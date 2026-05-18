// 分页组件的默认配置
export const paginationConfig = {
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (total) => `共 ${total} 条`,
  buildOptionText: (value) => `${value.value}条/页`,
  pageSizeOptions: ['10', '20', '30', '50','100'],
  defaultPageSize: 10
};
