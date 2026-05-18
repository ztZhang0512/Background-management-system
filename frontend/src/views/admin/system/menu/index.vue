<template>
  <div class="menu-manage">
    <a-row :gutter="24">
      <!-- 左侧树形菜单 -->
      <a-col :span="6">
        <a-card class="tree-card" :bordered="false">
          <template #title>
             <span>菜单结构</span>
          </template>
          <template #extra>
             <a-space>
               <a-button type="primary" size="small" @click="handleAddRoot">新增一级</a-button>
               <a-button size="small" @click="handleAddSub" :disabled="!selectedKey">新增子级</a-button>
             </a-space>
          </template>
          
          <div v-if="loading" class="text-center">
            <a-spin />
          </div>
          <div v-else class="tree-wrapper">
             <a-tree
              class="draggable-tree"
              draggable
              block-node
              :tree-data="menuTree"
              :field-names="{ children: 'children', title: 'menu_name', key: 'id' }"
              v-model:selectedKeys="selectedKeys"
              v-model:expandedKeys="expandedKeys"
              @select="onSelect"
              @drop="onDrop"
            >
              <template #title="{ dataRef }">
                <span>
                   <component :is="iconMap[dataRef.menu_icon] || 'FileOutlined'" v-if="dataRef.menu_icon" style="margin-right:5px"/>
                   {{ dataRef.menu_name }}
                </span>
              </template>
            </a-tree>
          </div>
        </a-card>
      </a-col>

      <!-- 右侧编辑表单-->
      <a-col :span="18">
        <a-card :title="formTitle" :bordered="false" class="edit-card">
          <a-empty v-if="!formState.id && !isAdding" description="请选择左侧菜单或点击新增" />
          
          <a-form
            v-else
            layout="vertical"
            :model="formState"
            @finish="handleSave"
          >
            <a-form-item label="ID" name="id" v-if="!isAdding">
               <!-- 仅在编辑模式下显示ID，且不可修改 -->
               <a-input v-model:value="formState.id" disabled />
            </a-form-item>

            <a-form-item label="菜单名称" name="menu_name" :rules="[{ required: true, message: '请输入菜单名称' }]">
              <a-input v-model:value="formState.menu_name" placeholder="请输入菜单名称" />
            </a-form-item>

            <a-form-item label="父级菜单" name="parent_id">
              <a-tree-select
                v-model:value="formState.parent_id"
                style="width: 100%"
                :dropdown-style="{ maxHeight: '400px', overflow: 'auto' }"
                :tree-data="menuTree"
                placeholder="作为一级菜单"
                allow-clear
                tree-default-expand-all
                :field-names="{ children: 'children', label: 'menu_name', value: 'id' }"
              >
              </a-tree-select>
            </a-form-item>

            <a-row :gutter="16">
              <a-col :span="12">
                 <a-form-item label="图标" name="menu_icon">
                    <IconSelector v-model:modelValue="formState.menu_icon" />
                 </a-form-item>
              </a-col>
              <a-col :span="12">
                 <a-form-item label="路由路径" name="route_path">
                    <a-input v-model:value="formState.route_path"  />
                 </a-form-item>
              </a-col>
            </a-row>
            
            <template v-if="hasChildren">
              <a-alert 
                type="info" 
                show-icon 
                message="权限说明"
                description="当前菜单包含子菜单，无需配置可见角色。只要用户拥有任一子菜单的权限，该父级菜单将自动可见。" 
                style="margin-bottom: 24px" 
              />
            </template>

            <a-form-item v-else label="可见角色" name="roles">
               <a-select mode="multiple" v-model:value="formState.roles" placeholder="请选择角色..." style="width: 100%">
                 <a-select-option v-for="role in roleList" :key="role.role_code" :value="role.role_code">
                   {{ role.role_name }}
                 </a-select-option>
               </a-select>
            </a-form-item>
            
            <a-row :gutter="16">
              <a-col :span="12">
                 <a-form-item label="是否在新窗口打开" name="is_link">
                    <a-switch v-model:checked="formState.is_link" checked-children="是" un-checked-children="否" />
                 </a-form-item>
              </a-col>
            </a-row>

            <a-divider />
            
            <a-space>
              <a-button type="primary" html-type="submit" :loading="saving">保存</a-button>
              <a-button v-if="!isAdding" danger @click="handleDelete">删除</a-button>
              <!-- <a-button @click="resetFormState">重置</a-button>-->
            </a-space>
          </a-form>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed, watch } from 'vue';
import { message } from 'ant-design-vue';
// import api from '@/api/axios';
import { getMenuList, createMenu, updateMenu, deleteMenu, getRoleList } from '@/api/system';
import IconSelector from '@/components/common/IconSelector.vue';
import * as Icons from '@ant-design/icons-vue';
import { FileOutlined } from '@ant-design/icons-vue';
import { showConfirm } from '@/utils/modal';

// 图标映射
const iconMap = {};
Object.keys(Icons).forEach(key => {
  if (key.endsWith('Outlined')) {
    iconMap[key] = Icons[key];
  }
});

// 数据状态
const loading = ref(false);
const saving = ref(false);
const menuTree = ref([]);
const roleList = ref([]);
const selectedKeys = ref([]);
const expandedKeys = ref([]);
const isAdding = ref(false);
const hasChildren = ref(false);

const selectedKey = computed(() => selectedKeys.value[0]);
const formTitle = computed(() => isAdding.value ? '新增菜单' : '编辑菜单');

// 表单数据
const formState = reactive({
  id: '',
  parent_id: null,
  menu_name: '',
  menu_icon: '',
  route_path: '',
  // component: '',
  roles: [],
  visible: true,
  is_link: false, 
  sort_order: 0
});

onMounted(() => {
  loadData();
  loadRoles();
});

async function loadData() {
  loading.value = true;
  try {
    const res = await getMenuList();
    if (res.code === 0) {
      menuTree.value = res.data || [];
      // 默认展开一级
      expandedKeys.value = menuTree.value.map(item => item.id);
    }
  } catch (e) {
    message.error('加载菜单失败');
  } finally {
    loading.value = false;
  }
}

async function loadRoles() {
  try {
    const res = await getRoleList(); 
    if (res.code === 0) {
      roleList.value = res.data || [];
    }
  } catch (e) {
    console.error(e);
  }
}

// 选中节点
function onSelect(keys, { node }) {
  if (keys.length > 0) {
    isAdding.value = false;
    const data = node.dataRef; // 获取原始数据
    // 判断是否有子节点
    hasChildren.value = data.children && data.children.length > 0;
    
    // 回显
    formState.id = data.id;
    formState.parent_id = data.parent_id;
    formState.menu_name = data.menu_name;
    formState.menu_icon = data.menu_icon;
    formState.route_path = data.route_path;
    // formState.component = data.component; 
    formState.roles = data.roles || [];
    // formState.visible = data.visible !== false; 
    formState.is_link = !!data.is_link;
    formState.sort_order = data.sort_order;
  } else {
  hasChildren.value = false;
    // 取消选中时不一定是新增，只是清空表单
    resetFormState();
    isAdding.value = false;
  }
}

// 新增一级菜单
function handleAddRoot() {
  selectedKeys.value = [];
  isAdding.value = true;
  resetFormState();
  formState.parent_id = null;
  // 计算排序：取最大+10
  const max = menuTree.value.length > 0 ? Math.max(...menuTree.value.map(m => m.sort_order || 0)) : 0;
  formState.sort_order = max + 10;
}

// 新增子菜单
function handleAddSub() {
  if (!selectedKey.value) return;
  const parentId = selectedKey.value;
  
  // 查找父节点对象来计算子节点排序
  let parentNode = null;
  const findObj = (list) => {
    for (const item of list) {
        if (item.id === parentId) return item;
        if (item.children) {
  hasChildren.value = false;
            const res = findObj(item.children);
            if (res) return res;
        }
    }
    return null;
  };
  parentNode = findObj(menuTree.value);
  
  // 切换为新增模式
  selectedKeys.value = [];
  isAdding.value = true;
  resetFormState();
  
  formState.parent_id = parentId;
  let max = 0;
  if (parentNode && parentNode.children && parentNode.children.length > 0) {
      max = Math.max(...parentNode.children.map(m => m.sort_order || 0));
  }
  formState.sort_order = max + 10;
}

function resetFormState() {
  formState.id = '';
  formState.menu_name = '';
  formState.menu_icon = '';
  formState.route_path = '';
  // formState.component = ''; 
  formState.roles = [];
  formState.visible = true;
  formState.is_link = false;
  formState.sort_order = 0;
  // parent_id 不自动重置，保留上下文
}

// 保存
async function handleSave() {
  saving.value = true;
  try {
    const data = { ...formState };
    // parent_id 为空则是 null
    if (!data.parent_id) data.parent_id = null;
    
    let res;
    if (isAdding.value) {
      res = await createMenu(data);
    } else {
      res = await updateMenu(data.id, data);
    }

    if (res.code === 0) {
      message.success('保存成功');
      loadData(); // 刷新树
      // 如果是新增，尝试选中
      if (isAdding.value) {
        isAdding.value = false;
      }
    } else {
      message.error(res.message || '保存失败');
    }
  } catch (e) {
    message.error('保存异常');
  } finally {
    saving.value = false;
  }
}

// 删除
function handleDelete() {
  if (!formState.id) return;
  showConfirm({
    title: '确认删除',
    content: `确定删除菜单 "${formState.menu_name}" 吗？`,
    onOk: async () => {
      try {
        const res = await deleteMenu(formState.id);
        if (res.code === 0) {
          message.success('删除成功');
          resetFormState();
          loadData();
        } else {
          message.error(res.message || '删除失败');
        }
      } catch (e) {
        message.error('删除异常');
      }
    }
  });
}

// 拖拽排序逻辑
const onDrop = async (info) => {
  const dropKey = info.node.key; // 目标节点ID
  const dragKey = info.dragNode.key; // 被拖拽节点ID
  const dropPos = info.node.pos.split('-');
  const dropPosition = info.dropPosition - Number(dropPos[dropPos.length - 1]);
  
  const loop = (data, key, callback) => {
    data.forEach((item, index) => {
      if (item.id === key) {
        return callback(item, index, data);
      }
      if (item.children) {
        return loop(item.children, key, callback);
      }
    });
  };
  
  const data = [...menuTree.value]; 
  
  let dragObj;
  loop(data, dragKey, (item, index, arr) => {
    arr.splice(index, 1);
    dragObj = item;
  });

  if (!info.dropToGap) {
    loop(data, dropKey, (item) => {
      item.children = item.children || [];
      item.children.unshift(dragObj);
    });
  } else if (
    (info.node.children || []).length > 0 && 
    info.node.expanded && 
    dropPosition === 1 
  ) {
    loop(data, dropKey, (item) => {
      item.children = item.children || [];
      item.children.unshift(dragObj);
    });
  } else {
    let ar = [];
    let i = 0;
    loop(data, dropKey, (_item, index, arr) => {
      ar = arr;
      i = index;
    });
    if (dropPosition === -1) {
      ar.splice(i, 0, dragObj);
    } else {
      ar.splice(i + 1, 0, dragObj);
    }
  }
  
  
  let newParentId = null;
  let newSortOrder = 0;
  
  // 重新寻找 dragObj 的位置
  // 递归查找 parent 和 siblings
  const findNewPos = (list, parentId) => {
     for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.id === dragObj.id) {
           // 找到了
           return {
              found: true,
              parentId: parentId,
              index: i,
              siblings: list
           };
        }
        if (item.children) {
           const res = findNewPos(item.children, item.id);
           if (res && res.found) return res;
        }
     }
     return null;
  };
  
  const result = findNewPos(data, null);
  if (result) {
     newParentId = result.parentId;
     
     const siblings = result.siblings;
     const idx = result.index;
     let prevSort = 0;
     let nextSort = 0;
     
     if (idx > 0) prevSort = siblings[idx - 1].sort_order || 0;
     if (idx < siblings.length - 1) nextSort = siblings[idx + 1].sort_order || 0;
     
     if (siblings.length === 1) {
        newSortOrder = 10; 
     } else if (idx === 0) {
        // 第一个，比后一个小
        newSortOrder = (nextSort > 10) ? nextSort - 10 : nextSort / 2;
     } else if (idx === siblings.length - 1) {
        // 最后一个，比前一个大
        newSortOrder = prevSort + 10;
     } else {
        // 中间
        newSortOrder = (prevSort + nextSort) / 2;
     }
  }
  
  // 如果算出来的 sort_order 不是整数，可能多次拖拽后精度问题
  try {
     const updateData = {
        parent_id: newParentId,
        sort_order: newSortOrder
     };
     await updateMenu(dragObj.id, updateData);
     message.success('移动成功');
     loadData(); // 重新加载以确保数据一致
  } catch (e) {
     message.error('移动失败');
     loadData(); // 失败也要还原
  }
};
</script>

<style scoped>
.menu-manage {
  padding: 24px;
  height: 100%;
}
.tree-card {
  height: calc(100vh - 150px);
  overflow-y: auto;
}
.edit-card {
  height: calc(100vh - 150px);
  overflow-y: auto;
}
.text-center {
  text-align: center;
  padding: 20px;
}
:deep(.ant-tree-node-content-wrapper) {
   width: 100%;
}
</style>
