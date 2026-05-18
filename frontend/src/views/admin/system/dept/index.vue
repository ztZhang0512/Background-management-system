<template>
  <div class="dept-management">
    <a-row :gutter="16">
      <!-- 左侧部门树 -->
      <a-col :span="8">
        <a-card :bordered="false" title="部门管理">
          <template #extra>
            <a-space>
              <a-button type="primary" size="small" @click="handleAddDept">
                <template #icon><PlusOutlined /></template>
                新增
              </a-button>
              <a-button size="small" @click="handleEditDept" :disabled="!selectedDeptId">
                <template #icon><EditOutlined /></template>
                修改
              </a-button>
              <a-button type="primary" danger size="small" @click="handleDeleteDept" :disabled="!selectedDeptId || selectedDeptId === rootId">
                <template #icon><DeleteOutlined /></template>
                删除
              </a-button>
            </a-space>
          </template>

          <a-input-search
            v-model:value="deptSearchText"
            placeholder="搜索部门"
            style="margin-bottom: 16px"
            @search="loadDeptTree"
            allowClear
          />

          <a-spin :spinning="deptTreeLoading">
            <a-tree
              :tree-data="deptTree"
              :field-names="{ title: 'dept_name', key: 'id', children: 'children' }"
              :selected-keys="selectedDeptKeys"
              @select="onDeptSelect"
              default-expand-all
              block-node
            />
          </a-spin>
        </a-card>
      </a-col>

      <!-- 右侧用户列表 -->
      <a-col :span="16">
        <a-card :bordered="false">
          <div class="table-header">
            <div class="left-actions">
              <a-button type="primary" @click="handleAddUser">
                <template #icon><PlusOutlined /></template>
                新增用户
              </a-button>
            </div>
            <div class="right-actions">
              <a-input-search
                v-model:value="userSearchText"
                placeholder="搜索用户"
                style="width: 250px"
                @search="loadUserList"
                allowClear
              />
            </div>
          </div>

          <a-table
            :columns="columns"
            :data-source="userList"
            :loading="userLoading"
            :pagination="pagination"
            row-key="id"
            @change="handleTableChange"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'roles'">
                <a-tag v-for="role in record.roles" :key="role.id" color="blue">
                  {{ role.role_name }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'department'">
                {{ record.department?.dept_name || '-' }}
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space>
                  <a-button type="link" size="small" @click="handleEditUser(record)">编辑</a-button>
                  <a-button type="link" danger size="small" @click="handleDeleteUser(record)">删除</a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-card>
      </a-col>
    </a-row>

    <!-- 新增/编辑部门弹窗 -->
    <CommonModal
      v-model:visible="deptModalVisible"
      :title="isEditDept ? '编辑部门' : '新增部门'"
      :loading="deptSubmitting"
      @ok="handleDeptSubmit"
      :width="500"
    >
      <a-form
        ref="deptFormRef"
        :model="deptFormState"
        :rules="deptRules"
        :label-col="{ span: 5 }"
        :wrapper-col="{ span: 18 }"
      >
        <a-form-item label="部门名称" name="dept_name">
          <a-input v-model:value="deptFormState.dept_name" placeholder="请输入部门名称" />
        </a-form-item>
        <a-form-item label="上级部门" name="parent_id">
          <a-tree-select
            v-model:value="deptFormState.parent_id"
            :tree-data="deptTreeForSelect"
            placeholder="请选择上级部门"
            tree-default-expand-all
            :field-names="{ children: 'children', label: 'dept_name', value: 'id' }"
            allow-clear
          />
        </a-form-item>
        <a-form-item label="排序号" name="sort_order">
          <a-input-number v-model:value="deptFormState.sort_order" :min="0" style="width: 100%" />
        </a-form-item>
      </a-form>
    </CommonModal>

    <!-- 新增/编辑用户弹窗 -->
    <CommonModal
      v-model:visible="userModalVisible"
      :title="isEditUser ? '编辑用户' : '新增用户'"
      :loading="userSubmitting"
      @ok="handleUserSubmit"
      :width="600"
    >
      <a-form
        ref="userFormRef"
        :model="userFormState"
        :rules="userRules"
        :label-col="{ span: 5 }"
        :wrapper-col="{ span: 18 }"
      >
        <a-form-item label="用户名" name="nickname">
          <a-input v-model:value="userFormState.nickname" placeholder="请输入用户名/昵称" />
        </a-form-item>
        <a-form-item label="账号" name="account">
          <a-input v-model:value="userFormState.account" placeholder="请输入登录账号" :disabled="isEditUser" />
        </a-form-item>
        <a-form-item label="密码" name="password" :rules="isEditUser ? [] : userRules.password">
          <a-input-password v-model:value="userFormState.password" :placeholder="isEditUser ? '如不修改请留空' : '请输入密码'" />
        </a-form-item>
        <a-form-item label="手机号" name="phone">
          <a-input v-model:value="userFormState.phone" placeholder="请输入手机号 (选填)" />
        </a-form-item>
        <a-form-item label="所属部门" name="dept_id">
          <a-tree-select
            v-model:value="userFormState.dept_id"
            :tree-data="deptTreeForSelect"
            placeholder="请选择所属部门"
            tree-default-expand-all
            :field-names="{ children: 'children', label: 'dept_name', value: 'id' }"
          />
        </a-form-item>
        <a-form-item label="角色" name="roles">
          <a-select v-model:value="userFormState.roles" mode="multiple" placeholder="请选择角色" :loading="loadingRoles">
            <a-select-option v-for="role in roleList" :key="role.role_code" :value="role.role_code" :disabled="role.disabled">
              {{ role.role_name }}
            </a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </CommonModal>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue';
import { message } from 'ant-design-vue';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons-vue';
import CommonModal from '@/components/common/CommonModal.vue';
import { showConfirm } from '@/utils/modal';
import {
  getDeptList, createDept, updateDept, deleteDept,
  getUserList, getUserDetail, createUser, updateUser, deleteUser,
  getRoleList
} from '@/api/system';

// ==================== 部门树相关 ====================
const deptTree = ref([]);
const deptTreeLoading = ref(false);
const deptSearchText = ref('');
const selectedDeptId = ref(null);
const selectedDeptKeys = ref([]);
const rootId = ref(null);

// 用于下拉选择器的树（展平，保留 children）
const deptTreeForSelect = computed(() => {
  return deptTree.value;
});

const loadDeptTree = async () => {
  deptTreeLoading.value = true;
  try {
    const res = await getDeptList({ q: deptSearchText.value });
    if (res.code === 0) {
      deptTree.value = res.data || [];
      // 自动查找 ROOT ID
      const findRoot = (nodes) => {
        for (const node of nodes) {
          if (!node.parent_id) {
            return node.id;
          }
          if (node.children) {
            const found = findRoot(node.children);
            if (found) return found;
          }
        }
        return null;
      };
      if (!rootId.value && deptTree.value.length > 0) {
        rootId.value = findRoot(deptTree.value);
      }
      // 默认选中第一个子节点或 ROOT
      if (!selectedDeptId.value && deptTree.value.length > 0) {
        const first = deptTree.value[0];
        selectedDeptId.value = first.id;
        selectedDeptKeys.value = [first.id];
        loadUserList();
      }
    } else {
      message.error(res.message || '加载部门列表失败');
    }
  } catch (err) {
    message.error('系统错误');
  } finally {
    deptTreeLoading.value = false;
  }
};

const onDeptSelect = (keys, { node }) => {
  if (keys.length > 0) {
    selectedDeptId.value = keys[0];
    selectedDeptKeys.value = keys;
    loadUserList();
  }
};

// ==================== 部门弹窗相关 ====================
const deptModalVisible = ref(false);
const deptSubmitting = ref(false);
const isEditDept = ref(false);
const deptFormRef = ref(null);

const deptFormState = reactive({
  id: '',
  dept_name: '',
  parent_id: null,
  sort_order: 0
});

const deptRules = {
  dept_name: [{ required: true, message: '请输入部门名称', trigger: 'blur' }],
  sort_order: [{ required: true, message: '请输入排序号', trigger: 'blur', type: 'number' }]
};

const handleAddDept = () => {
  isEditDept.value = false;
  deptFormState.id = '';
  deptFormState.dept_name = '';
  deptFormState.parent_id = selectedDeptId.value || rootId.value || null;
  deptFormState.sort_order = 0;
  deptModalVisible.value = true;
};

const handleEditDept = async () => {
  if (!selectedDeptId.value) return;
  isEditDept.value = true;
  deptModalVisible.value = true;
  try {
    const res = await getDeptDetail(selectedDeptId.value);
    if (res.code === 0) {
      const data = res.data;
      deptFormState.id = data.id;
      deptFormState.dept_name = data.dept_name;
      deptFormState.parent_id = data.parent_id;
      deptFormState.sort_order = data.sort_order;
    }
  } catch (e) {
    message.error('获取部门详情失败');
  }
};

const handleDeleteDept = () => {
  if (!selectedDeptId.value) return;
  showConfirm({
    title: '确认删除',
    content: '确定要删除该部门吗？此操作不可恢复。',
    onOk: async () => {
      try {
        const res = await deleteDept(selectedDeptId.value);
        if (res.code === 0) {
          message.success('删除成功');
          selectedDeptId.value = null;
          selectedDeptKeys.value = [];
          loadDeptTree();
        } else {
          message.error(res.message || '删除失败');
        }
      } catch (e) {
        message.error('系统错误');
      }
    }
  });
};

const handleDeptSubmit = async () => {
  try {
    await deptFormRef.value.validate();
    deptSubmitting.value = true;

    const payload = {
      dept_name: deptFormState.dept_name,
      parent_id: deptFormState.parent_id,
      sort_order: deptFormState.sort_order
    };

    let res;
    if (isEditDept.value) {
      res = await updateDept(deptFormState.id, payload);
    } else {
      res = await createDept(payload);
    }

    if (res.code === 0) {
      message.success(isEditDept.value ? '更新成功' : '创建成功');
      deptModalVisible.value = false;
      loadDeptTree();
    } else {
      message.error(res.message || '操作失败');
    }
  } catch (e) {
    // 验证失败
  } finally {
    deptSubmitting.value = false;
  }
};

// ==================== 用户列表相关 ====================
const userList = ref([]);
const userLoading = ref(false);
const userSearchText = ref('');

const columns = [
  { title: '账号', dataIndex: 'account', key: 'account' },
  { title: '用户名', dataIndex: 'nickname', key: 'nickname' },
  { title: '手机号', dataIndex: 'phone', key: 'phone' },
  { title: '所属部门', key: 'department' },
  { title: '角色', key: 'roles' },
  { title: '创建时间', dataIndex: 'create_time', key: 'create_time' },
  { title: '操作', key: 'action', width: 150, align: 'center' }
];

const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
  showTotal: (total) => `共 ${total} 条`
});

const loadUserList = async () => {
  userLoading.value = true;
  try {
    const res = await getUserList({
      q: userSearchText.value,
      dept_id: selectedDeptId.value,
      page: pagination.current,
      pageSize: pagination.pageSize
    });
    if (res.code === 0) {
      userList.value = res.data || [];
      // 若后端返回分页信息则更新
      if (res.total !== undefined) {
        pagination.total = res.total;
      } else {
        pagination.total = userList.value.length;
      }
    } else {
      message.error(res.message || '加载用户列表失败');
    }
  } catch (err) {
    message.error('系统错误');
  } finally {
    userLoading.value = false;
  }
};

const handleTableChange = (pag) => {
  pagination.current = pag.current;
  pagination.pageSize = pag.pageSize;
  loadUserList();
};

// ==================== 用户弹窗相关 ====================
const userModalVisible = ref(false);
const userSubmitting = ref(false);
const isEditUser = ref(false);
const userFormRef = ref(null);
const loadingRoles = ref(false);
const roleList = ref([]);

const userFormState = reactive({
  id: '',
  account: '',
  nickname: '',
  password: '',
  phone: '',
  dept_id: null,
  roles: []
});

const userRules = {
  nickname: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  account: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  dept_id: [{ required: true, message: '请选择所属部门', trigger: 'change' }],
  roles: [{ required: true, message: '请选择角色', trigger: 'change', type: 'array' }]
};

const loadRoles = async () => {
  if (roleList.value.length > 0) return;
  loadingRoles.value = true;
  try {
    const res = await getRoleList();
    if (res.code === 0) {
      let allRoles = res.data || [];
      const currentRoles = JSON.parse(localStorage.getItem('roles') || '[]');
      const isDeveloperAdmin = currentRoles.includes('developer_admin');
      if (!isDeveloperAdmin) {
        allRoles = allRoles.map(r => {
          if (r.role_code === 'developer_admin') {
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

const handleAddUser = () => {
  isEditUser.value = false;
  userFormState.id = '';
  userFormState.account = '';
  userFormState.nickname = '';
  userFormState.password = '';
  userFormState.phone = '';
  userFormState.dept_id = selectedDeptId.value;
  userFormState.roles = [];
  userModalVisible.value = true;
  loadRoles();
};

const handleEditUser = async (record) => {
  isEditUser.value = true;
  userModalVisible.value = true;
  loadRoles();

  userFormState.id = record.id;
  userFormState.account = record.account;
  userFormState.nickname = record.nickname;
  userFormState.password = '';
  userFormState.phone = record.phone;
  userFormState.dept_id = record.dept_id || selectedDeptId.value;
  userFormState.roles = [];

  try {
    const res = await getUserDetail(record.id);
    if (res.code === 0) {
      const data = res.data;
      userFormState.account = data.account;
      userFormState.nickname = data.nickname;
      userFormState.phone = data.phone;
      userFormState.dept_id = data.dept_id || selectedDeptId.value;
      userFormState.roles = data.roles || [];
    }
  } catch (e) {
    message.error('获取详情失败');
  }
};

const handleDeleteUser = (record) => {
  showConfirm({
    title: '确认删除',
    content: `确定要删除用户 "${record.nickname || record.account}" 吗？此操作不可恢复。`,
    onOk: async () => {
      try {
        const res = await deleteUser(record.id);
        if (res.code === 0) {
          message.success('删除成功');
          loadUserList();
        } else {
          message.error(res.message || '删除失败');
        }
      } catch (e) {
        message.error('系统错误');
      }
    }
  });
};

const handleUserSubmit = async () => {
  try {
    await userFormRef.value.validate();
    userSubmitting.value = true;

    const payload = { ...userFormState };
    if (isEditUser.value && !payload.password) {
      delete payload.password;
    }

    let res;
    if (isEditUser.value) {
      res = await updateUser(userFormState.id, payload);
    } else {
      res = await createUser(payload);
    }

    if (res.code === 0) {
      message.success(isEditUser.value ? '更新成功' : '创建成功');
      userModalVisible.value = false;
      loadUserList();
    } else {
      message.error(res.message || '操作失败');
    }
  } catch (e) {
    // 验证失败
  } finally {
    userSubmitting.value = false;
  }
};

// ==================== 生命周期 ====================
onMounted(() => {
  loadDeptTree();
});
</script>

<style scoped>
.dept-management {
  height: 100%;
}
.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
</style>
