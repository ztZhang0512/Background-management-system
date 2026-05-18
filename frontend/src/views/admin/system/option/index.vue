<template>
  <div class="option-set-list">
    <CommonPageList
      :columns="columns"
      :data-source="list"
      :loading="loading"
      row-key="id"
      @row-dblclick="handleEdit"
    >
      <template #header-left>
        <a-button type="primary" @click="handleAdd">
          新建选项集
        </a-button>
      </template>

      <template #header-right>
        <a-input-search
          v-model:value="searchText"
          placeholder="搜索选项集名称或编码"
          style="width: 300px"
          @search="handleSearch"
          @pressEnter="handleSearch"
        />
      </template>

      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'create_time'">
          {{ formatTime(record.create_time) }}
        </template>
        <template v-if="column.key === 'action'">
          <a-space>
            <a-button type="link" @click="handleEdit(record)">编辑</a-button>
            <a-button type="link" danger @click="handleDelete(record)">删除</a-button>
          </a-space>
        </template>
      </template>
    </CommonPageList>
  </div>
</template>

<script setup>
import { ref, onMounted, createVNode } from 'vue';
import { useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import { PlusOutlined } from '@ant-design/icons-vue';
import { getOptionSetList, deleteOptionSet } from '@/api/system';
import CommonPageList from '@/components/common/CommonPageList.vue';
import { showConfirm } from '@/utils/modal';

const router = useRouter();
const loading = ref(false);
const list = ref([]);
const searchText = ref('');

const formatTime = (text) => {
  if (!text) return '';
  const d = new Date(text);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hour = String(d.getHours()).padStart(2, '0');
  const minute = String(d.getMinutes()).padStart(2, '0');
  return `${year}/${month}/${day} ${hour}:${minute}`;
};

const columns = [
  {
    title: '选项集名称',
    dataIndex: 'set_name',
    key: 'set_name',
  },
  {
    title: '选项集编码',
    dataIndex: 'set_code',
    key: 'set_code',
  },
  {
    title: '描述',
    dataIndex: 'description',
    key: 'description',
  },
  {
    title: '创建时间',
    dataIndex: 'create_time',
    key: 'create_time',
  },
  {
    title: '操作',
    key: 'action',
    width: 200,
  },
];

const fetchList = async () => {
  loading.value = true;
  try {
    const params = searchText.value ? { q: searchText.value } : {};
    const res = await getOptionSetList(params);
    if (res.code === 0) {
      list.value = res.data;
    } else {
      message.error(res.message || '获取列表失败');
    }
  } catch (error) {
    message.error('系统错误');
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  fetchList();
};

const handleAdd = () => {
  router.push('/admin/system/option/detail');
};

const handleEdit = (record) => {
  router.push(`/admin/system/option/detail?id=${record.id}`);
};

const handleDelete = (record) => {
  showConfirm({
    title: '确认删除',
    content: `确定要删除选项集 "${record.set_name}" 吗？此操作不可恢复。`,
    onOk: async () => {
      try {
        const res = await deleteOptionSet(record.id);
        if (res.code === 0) {
          message.success('删除成功');
          fetchList();
        } else {
          message.error(res.message || '删除失败');
        }
      } catch (error) {
        message.error('系统错误');
      }
    },
  });
};

onMounted(() => {
  fetchList();
});
</script>

<style scoped>
.option-set-list {
  padding: 24px;
}
</style>
