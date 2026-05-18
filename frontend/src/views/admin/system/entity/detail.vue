<template>
  <a-card>
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px">
      <div style="font-size: 20px; font-weight: 500">
        {{ entity.description || entity.entity_name || '' }}（{{ entity.entity_code || entity.description || '' }}）
      </div>
      <a-button @click="cancel">返回</a-button>
    </div>
    <a-tabs v-model:activeKey="activeKey">
      <a-tab-pane key="info" tab="修改实体信息">
        <a-form 
          :labelCol="{ span: 6 }" 
          :wrapperCol="{ span: 14 }" 
          style="max-width: 720px; margin-top: 20px"
        >
          <a-form-item label="实体英文名">
            <a-input :value="entity.entity_code || ''" disabled />
          </a-form-item>
          <a-form-item label="实体中文名">
            <a-input v-model:value="form.description" />
          </a-form-item>
          <a-form-item>
            <a-button type="primary" @click="saveInfo" :loading="saving">保存</a-button>
          </a-form-item>
        </a-form>
      </a-tab-pane>

      <a-tab-pane key="fields" tab="字段列表">
        <div style="display: flex; justify-content: space-between; margin-bottom: 12px">
          <a-space>
            <a-button type="primary" @click="openAdd">新增字段</a-button>
          </a-space>
        </div>

        <a-table 
          :columns="attrColumns" 
          :data-source="attributes" 
          row-key="id" 
          :loading="loading"
        >
          <template #bodyCell="{ record, column, index }">
            <span v-if="column.key === 'index'">
              {{ index + 1 }}
            </span>
            <span v-else-if="column.key === 'action'">
              <a @click="editAttr(record)">编辑</a>
              <a-divider type="vertical" />
              <a @click="deleteAttr(record)" style="color: #ff4d4f">删除</a>
            </span>
            <span v-else-if="column.key === 'create_time'">
              {{ formatTime(record[column.dataIndex]) }}
            </span>
            <span v-else-if="column.key === 'is_system_att'">
              {{ record.is_system_att === 1 ? '是' : '否' }}
            </span>
            <span v-else-if="column.key === 'length'">
              {{ record.length === 0 || record.length === null ? '-' : record.length }}
            </span>
            <span v-else-if="column.key === 'default_value'">
              {{ record.default_value || '-' }}
            </span>
            <span v-else>
              {{ record[column.dataIndex] }}
            </span>
          </template>
        </a-table>
      </a-tab-pane>
    </a-tabs>

    <a-modal 
      v-model:visible="showAttrModal" 
      :title="attrEditing ? '编辑字段' : '新增字段'" 
      @ok="submitAttr" 
      @cancel="showAttrModal = false"
      :width="700"
      :confirmLoading="submitting"
      okText="保存"
      cancelText="取消"
    >
      <a-form 
        :labelCol="{ span: 6 }" 
        :wrapperCol="{ span: 16 }"
        :model="attrForm"
      >
        <a-form-item label="字段中文名" :required="true">
          <a-input 
            v-model:value="attrForm.display_name" 
            placeholder="请输入字段中文名称"
          />
        </a-form-item>
        <a-form-item label="字段英文名" :required="true">
          <a-input 
            v-model:value="attrForm.attribute_name" 
            placeholder="数据库字段名，只能包含字母、数字和下划线"
            :disabled="attrEditing"
          />
        </a-form-item>
        <a-form-item label="字段类型" :required="true">
          <a-select 
            v-model:value="attrForm.type" 
            style="width: 200px"
            :disabled="attrEditing"
            @change="handleTypeChange"
          >
            <a-select-option value="VARCHAR">VARCHAR</a-select-option>
            <a-select-option value="INT">INT</a-select-option>
            <a-select-option value="TINYINT">TINYINT</a-select-option>
            <a-select-option value="BIGINT">BIGINT</a-select-option>
            <a-select-option value="TEXT">TEXT</a-select-option>
            <a-select-option value="LONGTEXT">LONGTEXT</a-select-option>
            <a-select-option value="DECIMAL">DECIMAL</a-select-option>
            <a-select-option value="DATETIME">DATETIME</a-select-option>
            <a-select-option value="DATE">DATE</a-select-option>
            <a-select-option value="BOOLEAN">BOOLEAN</a-select-option>
            <a-select-option value="PICKLIST">PICKLIST</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item 
          label="字段长度" 
          v-if="needLength"
        >
          <a-input-number 
            v-model:value="attrForm.length" 
            :min="1" 
            :max="65535"
            style="width: 200px"
            :disabled="attrEditing"
          />
        </a-form-item>
        <a-form-item 
          label="Picklist来源" 
          v-if="attrForm.type === 'PICKLIST'"
        >
          <a-select 
            v-model:value="attrForm.picklist" 
            style="width: 300px"
            placeholder="请选择选项集"
            :loading="optionSetsLoading"
            :disabled="attrEditing"
          >
            <a-select-option 
              v-for="opt in optionSets" 
              :key="opt.id" 
              :value="opt.id"
            >
              {{ opt.set_name }} ({{ opt.set_code }})
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="默认值">
          <a-input 
            v-model:value="attrForm.default_value" 
            placeholder="留空则为NULL"
            :disabled="attrEditing"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </a-card>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { message, Modal } from 'ant-design-vue';
import { getEntityDetail, updateEntity, getOptionSetList } from '../../../../api/system';
import { formatTime } from '@/utils/time';

const route = useRoute();
const router = useRouter();
const id = route.params.id; 

const activeKey = ref('info');
const entity = ref({});
const form = ref({ description: '' });

const attributes = ref([]);
const loading = ref(false);
const submitting = ref(false);
const saving = ref(false);

const showAttrModal = ref(false);
const attrEditing = ref(false);
const attrForm = ref({ 
  display_name: '', 
  attribute_name: '', 
  type: 'VARCHAR', 
  length: 255, 
  default_value: null,
  picklist: null,
});

const optionSets = ref([]);
const optionSetsLoading = ref(false);

// 需要长度的字段类型
const needLengthTypes = ['VARCHAR', 'CHAR', 'DECIMAL'];
const needLength = computed(() => {
  return needLengthTypes.includes(attrForm.value.type) && !attrEditing.value;
});

const attrColumns = [
  { title: '#', key: 'index', width: 60 },
  { title: '字段英文名', dataIndex: 'attribute_name', key: 'attribute_name' },
  { title: '字段中文名', dataIndex: 'display_name', key: 'display_name' },
  { title: '字段创建时间', dataIndex: 'create_time', key: 'create_time' },
  { title: '字段类型', dataIndex: 'type', key: 'type' },
  { title: '字段长度', key: 'length', width: 100 },
  { title: '默认值', key: 'default_value', width: 120 },
  { title: '系统字段', key: 'is_system_att', width: 100 },
  { title: '操作', key: 'action', width: 120 },
];

async function fetchEntity() {
  loading.value = true;
  try {
    const res = await getEntityDetail(id);
    if (res.code === 0) {
      entity.value = res.data.entity || {};
      form.value.description = entity.value.description || '';
      attributes.value = res.data.attributes || [];
    }
  } catch (err) {
    console.error('fetch entity failed', err);
  } finally {
    loading.value = false;
  }
}

async function fetchOptionSets() {
  optionSetsLoading.value = true;
  try {
    const res = await getOptionSetList();
    if (res.code === 0) {
      optionSets.value = res.data || [];
    }
  } catch (err) {
    console.error('fetch option sets failed', err);
  } finally {
    optionSetsLoading.value = false;
  }
}

function handleTypeChange(value) {
  // 当类型改变时，重置长度
  if (value === 'INT' || value === 'TINYINT' || value === 'BIGINT' || value === 'TEXT' || value === 'LONGTEXT') {
    attrForm.value.length = null;
  } else if (value === 'VARCHAR' && !attrForm.value.length) {
    attrForm.value.length = 255;
  }
}

function openAdd() {
  attrEditing.value = false;
  attrForm.value = { 
    display_name: '', 
    attribute_name: '', 
    type: 'VARCHAR', 
    length: 255, 
    default_value: null,
    picklist: null,
  };
  showAttrModal.value = true;
}

function editAttr(rec) {
  attrEditing.value = true;
  attrForm.value = { 
    display_name: rec.display_name || '', 
    attribute_name: rec.attribute_name || '', 
    type: rec.type || 'VARCHAR', 
    length: rec.length || null, 
    default_value: rec.default_value || null,
    picklist: rec.picklist || null,
  };
  showAttrModal.value = true;
}

async function submitAttr() {
  if (!attrForm.value.display_name) {
    message.warning('请填写字段中文名');
    return;
  }
  if (!attrEditing.value && !attrForm.value.attribute_name) {
    message.warning('请填写字段英文名');
    return;
  }

  submitting.value = true;
  try {
    if (attrEditing.value) {
      // 编辑可以修改中文名
      await updateEntity(id, { 
        attributesEdit: [{ 
          attribute_name: attrForm.value.attribute_name, 
          display_name: attrForm.value.display_name 
        }] 
      });
      message.success('编辑成功');
    } else {
      // 新增
      const payload = {
        attribute_name: attrForm.value.attribute_name,
        display_name: attrForm.value.display_name,
        type: attrForm.value.type,
        length: attrForm.value.length || 0,
        default_value: attrForm.value.default_value || null,
        picklist: attrForm.value.picklist || null,
      };
      await updateEntity(id, { 
        attributesAdd: [payload] 
      });
      message.success('新增成功');
    }
    showAttrModal.value = false;
    await fetchEntity();
  } catch (err) {
    console.error('submit attribute failed', err);
    const errorMsg = err.message || '操作失败';
    message.error(errorMsg);
  } finally {
    submitting.value = false;
  }
}

async function deleteAttr(rec) {
  Modal.confirm({
    title: '确认删除',
    content: '删除后将无法恢复，且会删除数据库表中的对应列！',
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      try {
        await updateEntity(id, { 
          attributesRemove: [rec.attribute_name] 
        });
        message.success('删除成功');
        await fetchEntity();
      } catch (err) {
        console.error('delete attribute failed', err);
        const errorMsg = err.message || '删除失败';
        message.error(errorMsg);
      }
    },
  });
}

async function saveInfo() {
  if (!form.value.description) {
    message.warning('请填写实体中文名');
    return;
  }
  saving.value = true;
  try {
    await updateEntity(id, { 
      description: form.value.description 
    });
    message.success('保存成功');
    await fetchEntity();
  } catch (err) {
    console.error('save info failed', err);
    const errorMsg = err.message || '保存失败';
    message.error(errorMsg);
  } finally {
    saving.value = false;
  }
}

function cancel() {
  router.back();
}

onMounted(() => {
  fetchEntity();
  fetchOptionSets();
});
</script>

<style scoped>
</style>
