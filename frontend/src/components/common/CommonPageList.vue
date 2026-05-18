<!-- 通用列表组件 -->
<template>
  <a-card :bordered="false" class="common-page-list">
    <div class="table-header">
      <div class="left-actions">
        <slot name="header-left"></slot>
      </div>
      <div class="right-actions">
        <slot name="header-right"></slot>
      </div>
    </div>

    <a-table
      v-bind="$attrs"
      :columns="innerColumns"
      :data-source="dataSource"
      :loading="loading"
      :pagination="pagination"
      :row-key="rowKey"
      :custom-row="customRow"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.key === '_common_index'">
          {{ calculateIndex(index) }}
        </template>
        <slot v-else name="bodyCell" :column="column" :record="record" :index="index"></slot>
      </template>
    </a-table>
  </a-card>
</template>

<script setup>
import { computed, useAttrs } from 'vue';

defineOptions({
  inheritAttrs: false
});

const props = defineProps({
  columns: { type: Array, default: () => [] },
  dataSource: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  pagination: { type: [Object, Boolean], default: false },
  rowKey: { type: [String, Function], default: 'id' },
  showIndex: { type: Boolean, default: true }
});

const emit = defineEmits(['change', 'row-dblclick']);

const innerColumns = computed(() => {
  if (!props.showIndex) {
    return props.columns;
  }
  return [
    { title: '#', key: '_common_index', width: 60, align: 'center' },
    ...props.columns
  ];
});

const calculateIndex = (index) => {
  if (props.pagination && props.pagination.current && props.pagination.pageSize) {
    return (props.pagination.current - 1) * props.pagination.pageSize + index + 1;
  }
  return index + 1;
};

const handleTableChange = (pagination, filters, sorter) => {
  emit('change', { pagination, filters, sorter });
};

const customRow = (record) => {
  return {
    onDblclick: (event) => {
      emit('row-dblclick', record);
    }
  };
};
</script>

<style scoped>
.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.common-page-list {
  box-shadow: none;
  background: transparent;
}
</style>
