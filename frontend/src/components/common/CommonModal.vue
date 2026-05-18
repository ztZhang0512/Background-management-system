<!-- 公共模态框组件 -->
<template>
  <a-modal
    :visible="visible"
    :title="title"
    :width="width"
    :confirm-loading="loading"
    :ok-text="okText"
    :cancel-text="cancelText"
    :ok-type="computedOkType"
    :mask-closable="maskClosable"
    @update:visible="handleVisibleChange"
    @ok="handleOk"
    @cancel="handleCancel"
  >
    <slot></slot>
    
    <template #footer v-if="$slots.footer">
      <slot name="footer"></slot>
    </template>
  </a-modal>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: '标题'
  },
  width: {
    type: [String, Number],
    default: 520
  },
  loading: {
    type: Boolean,
    default: false
  },
  okText: {
    type: String,
    default: '确定'
  },
  cancelText: {
    type: String,
    default: '取消'
  },
  danger: {
    type: Boolean,
    default: false
  },
  maskClosable: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['update:visible', 'ok', 'cancel']);

const computedOkType = computed(() => {
  return props.danger ? 'danger' : 'primary';
});

const handleVisibleChange = (val) => {
  emit('update:visible', val);
};

const handleOk = () => {
  emit('ok');
};

const handleCancel = () => {
  emit('cancel');
};
</script>
