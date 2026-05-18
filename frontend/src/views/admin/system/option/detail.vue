<template>
  <div class="option-set-detail">
    <a-card :title="isEdit ? '编辑选项集' : '新增选项集'" :bordered="false">
      <a-form
        ref="formRef"
        :model="formState"
        :rules="rules"
        layout="vertical"
      >
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="选项集名称" name="set_name">
              <a-input v-model:value="formState.set_name" placeholder="请输入选项集名称" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="选项集编码" name="set_code">
              <a-input
                v-model:value="formState.set_code"
                placeholder="请输入选项集编码"
                :disabled="isEdit"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="描述" name="description">
          <a-textarea v-model:value="formState.description" placeholder="请输入描述" :rows="2" />
        </a-form-item>

        <a-divider orientation="left">选项值列表</a-divider>
        
        <a-table
          :columns="valueColumns"
          :data-source="formState.values"
          :pagination="false"
          row-key="tempId"
          size="small"
        >
          <template #bodyCell="{ column, record, index }">
            <template v-if="column.key === 'value_code'">
              <a-form-item
                :name="['values', index, 'value_code']"
                :rules="[{ required: true, message: '请输入值编码' }]"
                style="margin-bottom: 0"
              >
                <a-input v-model:value="record.value_code" placeholder="值编码" />
              </a-form-item>
            </template>
            <template v-if="column.key === 'value_name'">
              <a-form-item
                :name="['values', index, 'value_name']"
                :rules="[{ required: true, message: '请输入值名称' }]"
                style="margin-bottom: 0"
              >
                <a-input v-model:value="record.value_name" placeholder="值名称" />
              </a-form-item>
            </template>
            <template v-if="column.key === 'sort_order'">
              <a-space>
                <a-button type="text" size="small" @click="moveValueUp(index)" :disabled="index === 0">
                  <template #icon><UpCircleOutlined /></template>
                </a-button>
                <a-button type="text" size="small" @click="moveValueDown(index)" :disabled="index === formState.values.length - 1">
                  <template #icon><DownCircleOutlined /></template>
                </a-button>
              </a-space>
            </template>
            <template v-if="column.key === 'description'">
              <a-form-item style="margin-bottom: 0">
                <a-input v-model:value="record.description" placeholder="描述" />
              </a-form-item>
            </template>
            <template v-if="column.key === 'action'">
              <a-button type="link" danger @click="removeValue(index)">删除</a-button>
            </template>
          </template>
        </a-table>
        
        <a-button type="dashed" block style="margin-top: 16px" @click="addValue">
          <PlusOutlined /> 添加选项值
        </a-button>

        <div class="form-actions">
          <a-space>
            <a-button @click="handleCancel">取消</a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit">保存</a-button>
          </a-space>
        </div>
      </a-form>
    </a-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import { PlusOutlined, UpCircleOutlined, DownCircleOutlined } from '@ant-design/icons-vue';
import { getOptionSetDetail, createOptionSet, updateOptionSet } from '@/api/system';

const route = useRoute();
const router = useRouter();
const formRef = ref();
const submitting = ref(false);

const id = route.query.id;
const isEdit = computed(() => !!id);

const formState = reactive({
  set_name: '',
  set_code: '',
  description: '',
  values: [],
});

const rules = {
  set_name: [{ required: true, message: '请输入选项集名称', trigger: 'blur' }],
  set_code: [{ required: true, message: '请输入选项集编码', trigger: 'blur' }],
};

const valueColumns = [
  { title: '值编码', key: 'value_code', width: '20%' },
  { title: '值名称', key: 'value_name', width: '20%' },
  { title: '排序', key: 'sort_order', width: '15%' },
  { title: '描述', key: 'description', width: '30%' },
  { title: '操作', key: 'action', width: '15%' },
];

const addValue = () => {
  formState.values.push({
    tempId: Date.now(),
    value_code: '',
    value_name: '',
    sort_order: formState.values.length * 10,
    description: '',
  });
};

const removeValue = (index) => {
  formState.values.splice(index, 1);
};

const moveValueUp = (index) => {
  if (index > 0) {
    const temp = formState.values[index];
    formState.values[index] = formState.values[index - 1];
    formState.values[index - 1] = temp;
    updateSortOrders();
  }
};

const moveValueDown = (index) => {
  if (index < formState.values.length - 1) {
    const temp = formState.values[index];
    formState.values[index] = formState.values[index + 1];
    formState.values[index + 1] = temp;
    updateSortOrders();
  }
};

const updateSortOrders = () => {
  formState.values.forEach((item, index) => {
    item.sort_order = index * 10;
  });
};

// 获取详情
const fetchDetail = async () => {
  if (!id) return;
  try {
    const res = await getOptionSetDetail(id);
    if (res.code === 0) {
      const { set_name, set_code, description, values } = res.data;
      formState.set_name = set_name;
      formState.set_code = set_code;
      formState.description = description;
      formState.values = (values || []).map(v => ({
        ...v,
        tempId: v.id || Date.now() + Math.random(),
      }));
    } else {
      message.error(res.message || '获取详情失败');
    }
  } catch (error) {
    message.error('系统错误');
  }
};

const handleSubmit = () => {
  formRef.value.validate().then(async () => {
    submitting.value = true;
    try {
      const data = { ...formState };
      // Remove tempId before sending
      data.values = data.values.map(({ tempId, ...rest }) => rest);
      
      let res;
      if (isEdit.value) {
        res = await updateOptionSet(id, data);
      } else {
        res = await createOptionSet(data);
      }

      if (res.code === 0) {
        message.success('保存成功');
        router.push('/admin/system/option'); 
      } else {
        message.error(res.message || '保存失败');
      }
    } catch (error) {
      console.error(error);
      message.error('系统错误');
    } finally {
      submitting.value = false;
    }
  });
};

const handleCancel = () => {
  router.back();
};

onMounted(() => {
  if (isEdit.value) {
    fetchDetail();
  } else {
    addValue();
  }
});
</script>

<style scoped>
.option-set-detail {
  padding: 24px;
}
.form-actions {
  margin-top: 24px;
  text-align: center;
}
</style>
