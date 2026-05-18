<template>
  <CommonPageList
    :columns="columns"
    :data-source="list"
    :loading="loading"
    row-key="id"
    @row-dblclick="handleEdit"
  >
    <template #header-left>
      <a-button type="primary" @click="handleAdd">
        新建角色
      </a-button>
    </template>

    <template #header-right>
      <a-input-search
        v-model:value="searchText"
        placeholder="搜索角色名或编码"
        style="width: 300px"
        @search="fetchList"
        @pressEnter="fetchList"
      />
    </template>

    <template #bodyCell="{ column, record }">
      <template v-if="column.key === 'action'">
        <a-button type="link" @click="handleEdit(record)">编辑</a-button>
        <a-button type="link" danger @click="handleDelete(record)">删除</a-button>
      </template>
      <template v-else-if="column.dataIndex === 'create_time'">
        {{ formatTime(record.create_time) }}
      </template>
    </template>
  </CommonPageList>

  <CommonModal
    v-model:visible="showModal"
    title="新增角色"
    :loading="submitting"
    @ok="handleSubmit"
    @cancel="showModal = false"
  >
    <a-form :model="form" layout="vertical">
      <a-form-item label="角色名" required>
        <a-input v-model:value="form.role_name" placeholder="请输入角色名" />
      </a-form-item>
      <a-form-item label="编码" required>
        <a-input v-model:value="form.role_code" placeholder="请输入角色编码 (唯一)" />
        <div style="color: #999; font-size: 12px; margin-top: 4px">
          建议使用大写英文和下划线，如 ROLE_ADMIN
        </div>
      </a-form-item>
      <a-form-item label="描述">
        <a-textarea v-model:value="form.description" placeholder="角色描述" :rows="4" />
      </a-form-item>
    </a-form>
  </CommonModal>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import { PlusOutlined } from '@ant-design/icons-vue';
import { getRoleList, createRole, deleteRole } from '@/api/system';
import CommonPageList from '@/components/common/CommonPageList.vue';
import CommonModal from '@/components/common/CommonModal.vue';
import { Modal } from 'ant-design-vue';
import { formatTime } from '@/utils/time';

const router = useRouter();
const loading = ref(false);
const list = ref([]);
const searchText = ref('');

const showModal = ref(false);
const submitting = ref(false);
const form = ref({
  role_name: '',
  role_code: '',
  description: ''
});

const columns = [
  { title: '角色名', dataIndex: 'role_name', key: 'role_name' },
  { title: '编码', dataIndex: 'role_code', key: 'role_code' },
  { title: '角色描述', dataIndex: 'description', key: 'description' },
  { title: '创建时间', dataIndex: 'create_time', key: 'create_time' }, // 这里的 key 和 dataIndex 都是 'create_time'
  { title: '操作', key: 'action', width: 200, align: 'center' } // 宽度调整宽一点放下两个按钮
];

const fetchList = async () => {
  loading.value = true;
  try {
    const params = searchText.value ? { q: searchText.value } : {};
    const res = await getRoleList(params);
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

const handleAdd = () => {
  form.value = { role_name: '', role_code: '', description: '' };
  showModal.value = true;
};

const handleEdit = (record) => {
  router.push(`/admin/system/role/${record.id}`);
};

const handleDelete = (record) => {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除角色 "${record.role_name}" 吗？此操作无法撤销。`,
    okText: '删除',
    okType: 'danger',
    cancelText: '取消',
    onOk: async () => {
      try {
        const res = await deleteRole(record.id);
        if (res.code === 0) {
          message.success('删除成功');
          fetchList();
        } else {
          message.error(res.message || '删除失败');
        }
      } catch (err) {
        message.error('系统错误');
      }
    }
  });
};

const handleSubmit = async () => {
  if (!form.value.role_name || !form.value.role_code) {
    message.warning('请填写角色名和编码');
    return;
  }
  
  submitting.value = true;
  try {
    const res = await createRole(form.value);
    if (res.code === 0) {
      message.success('创建成功');
      showModal.value = false;
      fetchList();
    } else {
      message.error(res.message || '创建失败');
    }
  } catch (err) {
    message.error('系统错误');
  } finally {
    submitting.value = false;
  }
};

onMounted(() => {
  fetchList();
});
</script>
