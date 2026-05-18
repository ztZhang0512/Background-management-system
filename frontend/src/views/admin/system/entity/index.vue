<template>
  <CommonPageList
    :columns="columns"
    :data-source="entities"
    :loading="loading"
    :pagination="paginationConfig"
    row-key="id"
    @change="handleTableChange"
    @row-dblclick="edit"
  >
    <template #header-left>
      <a-button type="primary" @click="openCreate">新建实体</a-button>
      <a-button style="margin-left: 8px" @click="syncAllStructure">同步所有结构</a-button>
    </template>

    <template #header-right>
      <a-input-search
        v-model:value="searchText"
        placeholder="搜索实体名或实体中文名"
        style="width: 300px"
        @search="handleSearch"
        @pressEnter="handleSearch"
      />
    </template>

    <template #bodyCell="{ record, column, index }">
      <span v-if="column.key === 'entity_code'">
        {{ record.entity_code || '-' }}
      </span>
      <span v-else-if="column.key === 'entity_name'">
        {{ record.description || '-' }}
      </span>
      <span v-else-if="column.key === 'action'">
        <a @click="edit(record)">编辑</a>
        <a-divider type="vertical" />
        <a @click="remove(record)">删除</a>
      </span>
      <span v-else-if="column.key === 'create_time'">
        {{ formatTime(record[column.dataIndex]) }}
      </span>
      <span v-else>
        {{ record[column.dataIndex] }}
      </span>
    </template>
  </CommonPageList>

  <CommonModal 
    v-model:visible="showModal" 
    :title="editing ? '编辑实体' : '创建实体'" 
    @ok="submit" 
    @cancel="showModal = false"
    :width="600"
    :loading="submitting"
    okText="保存"
    cancelText="取消"
  >
    <a-form :model="form" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
      <a-form-item label="实体英文名" :required="true">
        <a-input 
          v-model="form.entity_code" 
          :disabled="editing"
          placeholder="用于生成数据表名，只能包含字母、数字和下划线"
        />
        <div v-if="!editing" style="color: #999; font-size: 12px; margin-top: 4px">
          将作为数据表的表名，建议使用小写英文和下划线
        </div>
      </a-form-item>
      <a-form-item label="实体中文名" :required="true">
        <a-input v-model="form.description" placeholder="请输入实体中文名称" />
      </a-form-item>
    </a-form>
  </CommonModal>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import { getEntityList, createEntity, updateEntity, deleteEntity, syncAllEntities } from '../../../../api/system';
import { paginationConfig } from '@/utils/pagination';
import CommonPageList from '@/components/common/CommonPageList.vue';
import CommonModal from '@/components/common/CommonModal.vue';
import { showConfirm } from '@/utils/modal';
import { formatTime } from '@/utils/time';

const router = useRouter();
const entities = ref([]);
const loading = ref(false);
const showModal = ref(false);
const editing = ref(false);
const form = ref({ entity_code: '', description: '' });
const editId = ref(null);
const searchText = ref('');
const submitting = ref(false);

const columns = [
  { title: '实体名', dataIndex: 'entity_code', key: 'entity_code' },
  { title: '实体中文名', dataIndex: 'description', key: 'entity_name' },
  { title: '创建时间', dataIndex: 'create_time', key: 'create_time' },
  { title: '操作', key: 'action', width: 120 },
];

function fetchList() {
  loading.value = true;
  const params = searchText.value ? { q: searchText.value } : {};
  getEntityList(params).then((data) => {
    if (data && data.data) {
      entities.value = data.data;
    }
  }).finally(() => (loading.value = false));
}

function handleSearch() {
  fetchList();
}

function handleTableChange(pagination) {
}

function openCreate() {
  editing.value = false;
  form.value = { entity_code: '', description: '' };
  showModal.value = true;
}

function edit(record) {
  // 跳转到详情页
  router.push(`/admin/system/entity/${record.id}`);
}

async function submit() {
  if (!form.value.entity_code || !form.value.description) {
    message.warning('请填写完整信息');
    return;
  }
  submitting.value = true;
  try {
    if (editing.value) {
      await updateEntity(editId.value, form.value);
      message.success('编辑成功');
      showModal.value = false;
      fetchList();
    } else {
      await createEntity(form.value);
      message.success('创建成功');
      showModal.value = false;
      fetchList();
    }
  } catch (err) {
    console.error(err);
    const errorMsg = err.message || '操作失败';
    message.error(errorMsg);
  } finally {
    submitting.value = false;
  }
}

function syncAllStructure() {
  showConfirm({
    title: '确认同步全部',
    content: '确认要同步系统中所有实体的数据库结构吗？\n这将耗费一些时间，请耐心等待。',
    onOk: async () => {
      try {
        loading.value = true;
        const res = await syncAllEntities();
        if (res.code === 0) {
          const { success, failed, errors } = res.data;
          if (failed > 0) {
             message.warning(`同步完成。成功 ${success} 个，失败 ${failed} 个。\n错误信息：${errors.join('; ')}`);     
          } else {
             message.success(`成功同步 ${success} 个实体结构`);
          }
          fetchList(); 
        } else {
          message.error(res.message);
        }
      } catch (e) {
        console.error(e);
        const msg = e.message || '同步失败';
        message.error(msg);
      } finally {
        loading.value = false;
      }
    }
  });
}

function remove(record) {
  showConfirm({
    title: '确认删除',
    content: '删除后将无法恢复，且会删除对应的数据表！',
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      try {
        await deleteEntity(record.id);
        message.success('删除成功');
        fetchList();
      } catch (err) {
        console.error(err);
        message.error(err.message || '删除失败');
      }
    },
  });
}

onMounted(() => {
  fetchList();
});
</script>

<style scoped>
</style>
