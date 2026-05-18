<template>
  <div class="sys-user-list">
    <CommonPageList
      ref="listRef"
      :columns="columns"
      :data-source="dataSource"
      :loading="loading"
      row-key="id"
      @row-dblclick="handleEdit"
    >
      <template #header-left>
        <a-button type="primary" @click="handleAdd">
          <template #icon><PlusOutlined /></template>
          新增用户
        </a-button>
      </template>

      <template #header-right>
        <a-space>
          <a-tree-select
            v-model:value="selectedDeptId"
            :tree-data="deptTree"
            placeholder="按部门筛选"
            tree-default-expand-all
            :field-names="{ children: 'children', label: 'dept_name', value: 'id' }"
            allow-clear
            style="width: 200px"
            @change="refreshList"
          />
          <a-input-search
            v-model:value="searchText"
            placeholder="搜索账号/姓名/手机"
            style="width: 250px"
            @search="refreshList"
            allowClear
          />
        </a-space>
      </template>

      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'roles'">
          <a-tag v-for="role in record.roles" :key="role.id" color="blue">
            {{ role.role_name }}
          </a-tag>
        </template>
        
        <template v-else-if="column.key === 'department'">
          {{ record.department?.dept_name || '-' }}
        </template>

        <template v-else-if="column.key === 'create_time'">
          {{ formatTime(record.create_time) }}
        </template>

        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="handleEdit(record)">编辑</a-button>
            <a-button type="link" danger size="small" @click="handleDelete(record)">删除</a-button>
          </a-space>
        </template>
      </template>
    </CommonPageList>

    <!-- 新增/编辑弹窗 -->
    <CommonModal
      v-model:visible="modalVisible"
      :title="isEdit ? '编辑用户' : '新增用户'"
      :loading="submitting"
      @ok="handleSubmit"
      :width="600"
    >
      <a-form
        ref="formRef"
        :model="formState"
        :rules="rules"
        :label-col="{ span: 5 }"
        :wrapper-col="{ span: 18 }"
      >
        <a-form-item label="用户名" name="nickname">
          <a-input v-model:value="formState.nickname" placeholder="请输入用户名/昵称" />
        </a-form-item>
        
        <a-form-item label="账号" name="account">
          <a-input 
            v-model:value="formState.account" 
            placeholder="请输入登录账号" 
            :disabled="isEdit" 
          />
        </a-form-item>

        <a-form-item 
          label="密码" 
          name="password" 
          :rules="isEdit ? [] : rules.password"
        >
          <a-input-password 
            v-model:value="formState.password" 
            :placeholder="isEdit ? '如不修改请留空' : '请输入密码'" 
          />
        </a-form-item>

        <a-form-item label="手机号" name="phone">
          <a-input v-model:value="formState.phone" placeholder="请输入手机号 (选填)" />
        </a-form-item>

        <a-form-item label="所属部门" name="dept_id">
          <a-tree-select
            v-model:value="formState.dept_id"
            :tree-data="deptTree"
            placeholder="请选择所属部门"
            tree-default-expand-all
            :field-names="{ children: 'children', label: 'dept_name', value: 'id' }"
          />
        </a-form-item>

        <a-form-item label="角色" name="roles">
          <a-select 
            v-model:value="formState.roles" 
            mode="multiple" 
            placeholder="请选择角色"
            :loading="loadingRoles"
          >
            <a-select-option 
              v-for="role in roleList" 
              :key="role.role_code" 
              :value="role.role_code"
              :disabled="role.disabled"
            >
              {{ role.role_name }}
            </a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </CommonModal>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { message } from 'ant-design-vue';
import { PlusOutlined } from '@ant-design/icons-vue';
import CommonPageList from '@/components/common/CommonPageList.vue';
import CommonModal from '@/components/common/CommonModal.vue';
import { showConfirm } from '@/utils/modal';
import {
  getUserList, getUserDetail, createUser, updateUser, deleteUser,
  getRoleList, getDeptList
} from '@/api/system';

// 列表相关
const listRef = ref(null);
const searchText = ref('');
const selectedDeptId = ref(null);
const deptTree = ref([]);
const dataSource = ref([]);
const loading = ref(false);

const columns = [
  { title: '账号', dataIndex: 'account', key: 'account' },
  { title: '用户名', dataIndex: 'nickname', key: 'nickname' },
  { title: '手机号', dataIndex: 'phone', key: 'phone' },
  { title: '所属部门', key: 'department' },
  { title: '角色', dataIndex: 'roles', key: 'roles' },
  { title: '创建时间', dataIndex: 'create_time', key: 'create_time' },
  { title: '操作', key: 'action', width: 150, align: 'center' }
];

const loadData = async () => {
  loading.value = true;
  try {
    const params = { q: searchText.value };
    if (selectedDeptId.value) {
      params.dept_id = selectedDeptId.value;
    }
    const res = await getUserList(params);
    if (res.code === 0) {
      dataSource.value = res.data || [];
    } else {
      message.error(res.message || '加载用户列表失败');
    }
  } catch (err) {
    message.error('系统错误');
  } finally {
    loading.value = false;
  }
};

const refreshList = () => {
  loadData();
};

const loadDeptTree = async () => {
  try {
    const res = await getDeptList();
    if (res.code === 0) {
      deptTree.value = res.data || [];
    }
  } catch (e) {
    // 静默加载失败
  }
};

onMounted(() => {
  loadDeptTree();
  loadData();
});

const formatTime = (time) => {
  if (!time) return '-';
  return new Date(time).toLocaleString();
};

// 表单相关
const modalVisible = ref(false);
const submitting = ref(false);
const isEdit = ref(false);
const formRef = ref(null);
const loadingRoles = ref(false);
const roleList = ref([]);

const formState = reactive({
  id: '',
  account: '', // 账号
  nickname: '', // 用户名
  password: '',
  phone: '',
  dept_id: null,
  roles: []
});

const rules = {
  nickname: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  account: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  dept_id: [{ required: true, message: '请选择所属部门', trigger: 'change' }],
  roles: [{ required: true, message: '请选择角色', trigger: 'change', type: 'array' }]
};

// 方法

const loadRoles = async () => {
  if (roleList.value.length > 0) return;
  loadingRoles.value = true;
  try {
    const res = await getRoleList(); // 假设获取全部角色不分页，或者需要另外的API
    if (res.code === 0) {
      // 前端权限过滤：如果当前用户不是 developer_admin，则从列表中移除 developer_admin 选项
      let allRoles = res.data || [];
      const currentRoles = JSON.parse(localStorage.getItem('roles') || '[]');
      const isDeveloperAdmin = currentRoles.includes('developer_admin');
      
      if (!isDeveloperAdmin) {
        allRoles = allRoles.map(r => {
           if (r.role_code === 'developer_admin') {
               // 如果是开发管理员角色，则将其设为禁用
               return { ...r, disabled: true };
           }
           return r;
        });
      }
      roleList.value = allRoles;
    }
  } finally {
    loadingRoles.value = false;
  }
};

const handleAdd = () => {
  isEdit.value = false;
  formState.id = '';
  formState.account = '';
  formState.nickname = '';
  formState.password = '';
  formState.phone = '';
  formState.dept_id = null;
  formState.roles = [];
  modalVisible.value = true;
  loadRoles();
};

const handleEdit = async (record) => {
  isEdit.value = true;
  modalVisible.value = true;
  loadRoles();
  
  // 先重置表单防止闪烁
  formState.id = record.id;
  formState.account = record.account;
  formState.nickname = record.nickname;
  formState.password = ''; // 密码留空
  formState.phone = record.phone;
  formState.dept_id = record.dept_id || null;
  formState.roles = []; // 先置空，等待详情加载

  // 获取详情以确保角色数据最新
  try {
    const res = await getUserDetail(record.id);
    if (res.code === 0) {
      const data = res.data;
      formState.account = data.account;
      formState.nickname = data.nickname;
      formState.phone = data.phone;
      formState.dept_id = data.dept_id || null;
      formState.roles = data.roles || [];
    }
  } catch(e) {
    message.error('获取详情失败');
  }
};

const handleDelete = (record) => {
  showConfirm({
    title: '确认删除',
    content: `确定要删除用户 "${record.nickname || record.account}" 吗？此操作不可恢复。`,
    onOk: async () => {
      try {
        const res = await deleteUser(record.id);
        if (res.code === 0) {
          message.success('删除成功');
          refreshList();
        } else {
          message.error(res.message || '删除失败');
        }
      } catch (e) {
        message.error('系统错误');
      }
    }
  });
};

const handleSubmit = async () => {
  try {
    await formRef.value.validate();
    submitting.value = true;

    const apiCall = isEdit.value ? updateUser : createUser;
    // 如果是编辑且密码为空，delete password字段或者传空由后端处理
    const payload = { ...formState };
    if (isEdit.value && !payload.password) {
        delete payload.password;
    }

    let res;
    if (isEdit.value) {
      res = await updateUser(formState.id, payload);
    } else {
      res = await createUser(payload);
    }
    
    if (res.code === 0) {
      message.success(isEdit.value ? '更新成功' : '创建成功');
      modalVisible.value = false;
      refreshList();
    } else {
      message.error(res.message || '操作失败');
    }
  } catch (e) {
    // 验证失败
  } finally {
    submitting.value = false;
  }
};
</script>

<style scoped>
</style>
