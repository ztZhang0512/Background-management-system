import { Modal } from 'ant-design-vue';
import { createVNode } from 'vue';
import { ExclamationCircleOutlined, InfoCircleOutlined } from '@ant-design/icons-vue';

/*
  显示确认框
  @param {Object} options 配置项
  @param {string} options.title 标题
  @param {string} options.content 内容
  @param {Function} options.onOk 确认回调
  @param {Function} options.onCancel 取消回调
  @param {boolean} options.isDanger 是否为危险操作（红色按钮），默认为 true
  @param {string} options.okText 确认按钮文字
  @param {string} options.cancelText 取消按钮文字
 */
export const showConfirm = ({ 
  title = '确认操作', 
  content = '确定要执行此操作吗？', 
  onOk, 
  onCancel, 
  isDanger = true,
  okText = '确定',
  cancelText = '取消'
}) => {
  Modal.confirm({
    title,
    icon: createVNode(isDanger ? ExclamationCircleOutlined : InfoCircleOutlined),
    content,
    okText,
    okType: isDanger ? 'danger' : 'primary',
    cancelText,
    onOk,
    onCancel,
  });
};
