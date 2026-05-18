<template>
  <a-card :bordered="false" class="role-detail-card">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px">
      <div style="font-size: 20px; font-weight: 500">
        {{ form.role_name || '角色详情' }}
      </div>
      <a-button @click="goBack">返回</a-button>
    </div>

    <a-tabs v-model:activeKey="activeTab" destroyInactiveTabPane>
        
        <!-- 基本信息 -->
        <a-tab-pane key="1" tab="基本信息">
          <a-spin :spinning="loadingDetail">
            <a-form :model="form" :label-col="{ span: 4 }" :wrapper-col="{ span: 12 }">
              <a-form-item label="角色名" required>
                <a-input v-model:value="form.role_name" placeholder="请输入角色名" />
              </a-form-item>
              <a-form-item label="编码" required>
                <a-input v-model:value="form.role_code" disabled placeholder="角色编码不可修改" />
              </a-form-item>
              <a-form-item label="描述">
                <a-textarea v-model:value="form.description" :rows="4" placeholder="角色描述" />
              </a-form-item>
              <a-form-item :wrapper-col="{ offset: 4 }">
                <a-button type="primary" :loading="savingDetail" @click="saveDetail">保存</a-button>
              </a-form-item>
            </a-form>
          </a-spin>
        </a-tab-pane>

        <!-- 站点图配置 -->
        <a-tab-pane key="2" tab="站点图配置">
          <a-spin :spinning="loadingMenu">
            <div style="margin-bottom: 16px">
              <a-alert message="勾选配置该角色可见的菜单项，设置后即时生效。" type="info" show-icon />
            </div>
            
            <div class="menu-tree-container">
              <a-tree
                v-if="menuTree.length"
                v-model:checkedKeys="checkedMenuKeys"
                :tree-data="menuTree"
                :field-names="{ title: 'menu_name', key: 'id', children: 'children' }"
                checkable
                defaultExpandAll
                :height="500"
              />
            </div>
            
            <div style="margin-top: 24px">
              <a-button type="primary" :loading="savingMenu" @click="saveMenuPerms">保存</a-button>
            </div>
          </a-spin>
        </a-tab-pane>

        <!-- 相关用户 -->
        <a-tab-pane key="3" tab="相关用户">
          <CommonPageList
            :columns="userColumns"
            :data-source="roleUsers"
            :loading="loadingUsers"
            :pagination="false"
            row-key="id"
          >
            <template #header-left>
              <a-button type="primary" @click="openAddUserModal">
                <template #icon><PlusOutlined /></template>
                添加用户
              </a-button>
            </template>
            
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'action'">
                <a-button type="link" danger @click="handleRemoveUser(record)">移除</a-button>
              </template>
              <template v-else-if="column.dataIndex === 'create_time'">
                {{ formatTime(record.create_time) }}
              </template>
            </template>
          </CommonPageList>
        </a-tab-pane>

      </a-tabs>
  </a-card>

    <!-- 添加用户弹窗 -->
    <CommonModal
      v-model:visible="showUserModal"
      title="添加用户到角色"
      @ok="submitAddUser"
      :loading="addingUser"
      :width="700"
    >
      <div style="margin-bottom: 16px; display: flex; justify-content: flex-end;">
        <a-input-search
          v-model:value="userSearchText"
          placeholder="搜索用户名/账号/手机"
          style="width: 300px"
          @search="searchUsers"
          @pressEnter="searchUsers"
        />
      </div>
      <a-table
        :columns="searchUserColumns"
        :data-source="userSearchResult"
        :loading="searchingUser"
        row-key="id"
        :pagination="{ pageSize: 5 }"
        :row-selection="{ selectedRowKeys: selectedUserKeys, onChange: onSelectUserChange, type: 'checkbox' }"
        size="small"
      >
        <template #bodyCell="{ column, record }">
           <template v-if="column.dataIndex === 'create_time'">
              {{ formatTime(record.create_time) }}
           </template>
        </template>
      </a-table>
    </CommonModal>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import { PlusOutlined } from '@ant-design/icons-vue';
import { 
  getRoleDetail, updateRole, 
  getMenuList, getRoleMenus, updateRoleMenus,
  getRoleUsers, removeRoleUser, 
  getUserList, addRoleUser
} from '@/api/system';
import CommonPageList from '@/components/common/CommonPageList.vue';
import CommonModal from '@/components/common/CommonModal.vue';
import { showConfirm } from '@/utils/modal';

const route = useRoute();
const router = useRouter();
const roleId = route.params.id;

const activeTab = ref('1');

const loadingDetail = ref(false);
const savingDetail = ref(false);
const form = ref({ role_name: '', role_code: '', description: '' });

const loadingMenu = ref(false);
const savingMenu = ref(false);
const menuTree = ref([]);
const checkedMenuKeys = ref([]);

const loadingUsers = ref(false);
const roleUsers = ref([]);
const userColumns = [
  { title: '用户名', dataIndex: 'nickname', key: 'nickname' },
  { title: '账号', dataIndex: 'account', key: 'account' },
  { title: '手机号', dataIndex: 'phone', key: 'phone' },
  { title: '创建时间', dataIndex: 'create_time', key: 'create_time' },
  { title: '操作', key: 'action', width: 100, align: 'center' }
];

// 添加用户
const showUserModal = ref(false);
const addingUser = ref(false);
const searchingUser = ref(false);
const userSearchText = ref('');
const userSearchResult = ref([]);
const selectedUserKeys = ref([]);
const searchUserColumns = [
  { title: '用户名', dataIndex: 'nickname' },
  { title: '账号', dataIndex: 'account' },
  { title: '手机号', dataIndex: 'phone' },
  { title: '创建时间', dataIndex: 'create_time' }
];


const formatTime = (time) => {
  if (!time) return '-';
  return new Date(time).toLocaleString();
};

const goBack = () => {
  router.back();
};

const fetchDetail = async () => {
  loadingDetail.value = true;
  try {
    const res = await getRoleDetail(roleId);
    if (res.code === 0 && res.data) {
      form.value = res.data;
    } else {
      message.error(res.message || '获取详情失败');
    }
  } finally {
    loadingDetail.value = false;
  }
};

const saveDetail = async () => {
  if (!form.value.role_name) {
    message.warning('请输入角色名');
    return;
  }
  savingDetail.value = true;
  try {
    const res = await updateRole(roleId, form.value);
    if (res.code === 0) {
      message.success('保存成功');
    } else {
      message.error(res.message || '保存失败');
    }
  } finally {
    savingDetail.value = false;
  }
};

const fetchMenuData = async () => {
  loadingMenu.value = true;
  try {
    const [treeRes, roleRes] = await Promise.all([
      getMenuList(),
      getRoleMenus(roleId)
    ]);
    
    if (treeRes.code === 0) {
      menuTree.value = treeRes.data;
    }
    if (roleRes.code === 0) {
      checkedMenuKeys.value = roleRes.data;
    }
  } catch (e) {
    message.error('加载权限数据失败');
  } finally {
    loadingMenu.value = false;
  }
};

const saveMenuPerms = async () => {
  savingMenu.value = true;
  try {
    const res = await updateRoleMenus(roleId, checkedMenuKeys.value);
    if (res.code === 0) {
      message.success('权限更新成功');
    } else {
      message.error(res.message || '更新失败');
    }
  } finally {
    savingMenu.value = false;
  }
};

const fetchRoleUsers = async () => {
  loadingUsers.value = true;
  try {
    const res = await getRoleUsers(roleId);
    if (res.code === 0) {
      roleUsers.value = res.data;
    }
  } finally {
    loadingUsers.value = false;
  }
};

const handleRemoveUser = async (record) => {
  showConfirm({
    title: '确认移除',
    content: `确定要从该角色中移除用户 "${record.nickname || record.account}" 吗？`,
    onOk: async () => {
      try {
        const res = await removeRoleUser(roleId, record.id);
        if (res.code === 0) {
          message.success('移除成功');
          fetchRoleUsers();
        } else {
          message.error(res.message || '移除失败');
        }
      } catch (e) {
        message.error('系统错误');
      }
    }
  });
};

const openAddUserModal = () => {
  userSearchText.value = '';
  selectedUserKeys.value = [];
  userSearchResult.value = [];
  showUserModal.value = true;
  searchUsers(); 
};

const searchUsers = async () => {
  searchingUser.value = true;
  try {
    const res = await getUserList({ q: userSearchText.value });
    if (res.code === 0) {
      userSearchResult.value = res.data;
    }
  } finally {
    searchingUser.value = false;
  }
};

const onSelectUserChange = (keys) => {
  selectedUserKeys.value = keys;
};

const submitAddUser = async () => {
  if (selectedUserKeys.value.length === 0) {
    message.warning('请至少选择一个用户');
    return;
  }
  
  addingUser.value = true;
  try {
    const res = await addRoleUser(roleId, { userIds: selectedUserKeys.value });
    if (res.code === 0) {
      message.success('添加成功');
      showUserModal.value = false;
      fetchRoleUsers();
      selectedUserKeys.value = [];
    } else {
      message.error(res.message || '添加失败');
    }
  } finally {
    addingUser.value = false;
  }
};

watch(activeTab, (val) => {
  if (val === '2' && menuTree.value.length === 0) { 
    fetchMenuData(); 
  }
  if (val === '3') {
    fetchRoleUsers();
  }
});

onMounted(() => {
  fetchDetail();
});
</script>

<style scoped>
.role-detail-card {
  box-shadow: none;
}
.role-detail-card :deep(.ant-tabs-nav) {
  margin-bottom: 24px;
}
</style>
