<template>
  <a-config-provider :theme="theme">
    <a-layout style="min-height: 100vh">
      <a-layout-sider :collapsed="collapsed" collapsible @collapse="(val) => (collapsed = val)">
        <div class="logo">
          <img :src="sysConfigStore.config.logo_path || appConfig.logoPath" alt="logo" />
          <div class="brand" v-if="!collapsed">{{ sysConfigStore.config.brand_name || appConfig.brandName }}</div>
        </div>
    <a-menu :selectedKeys="selectedKeys" :openKeys="openKeys" theme="dark" mode="inline" @select="onSelect" @openChange="onOpenChange">
        <template v-for="item in menuTree">
          <a-sub-menu v-if="item.children && item.children.length" :key="item.id">
            <template #icon>
              <component :is="iconMap[item.menu_icon] || FileOutlined" />
            </template>
            <template #title>{{ item.menu_name }}</template>
            <a-menu-item v-for="child in item.children" :key="child.route_path || child.id" @click.prevent="navigate(child)">
              <template #icon>
                <component :is="iconMap[child.menu_icon] || FileOutlined" />
              </template>
              <span>{{ child.menu_name }}</span>
            </a-menu-item>
          </a-sub-menu>
          <a-menu-item v-else :key="item.route_path || item.id" @click.prevent="navigate(item)">
            <template #icon>
              <component :is="iconMap[item.menu_icon] || FileOutlined" />
            </template>
            <span>{{ item.menu_name }}</span>
          </a-menu-item>
        </template>
      </a-menu>
    </a-layout-sider>
    <a-layout>
  <a-layout-header style="background: #fff; padding: 0 16px; display:flex; align-items:center; justify-content:space-between; box-shadow: none">
        <div style="font-weight:700; font-size:18px">{{ headerTitle || '管理后台' }}</div>
        <div style="display:flex; align-items:center; gap:12px">
          <a-dropdown>
             <div style="cursor: pointer; display:flex; align-items:center; gap:8px">
               <UserOutlined />
               <span>{{ userName }}</span>
               <DownOutlined style="font-size: 10px; color: #999" />
             </div>
             <template #overlay>
               <a-menu>
                 <a-menu-item key="password" @click="showUpdatePwd">
                   <LockOutlined /> 修改密码
                 </a-menu-item>
                 <a-menu-divider />
                 <a-menu-item key="logout" @click="logout">
                   <LogoutOutlined /> 退出登录
                 </a-menu-item>
               </a-menu>
             </template>
          </a-dropdown>
        </div>
      </a-layout-header>
      <a-layout-content style="margin: 12px 16px 24px; background: #fff;">
        <div :style="{ padding: 0, background: 'transparent', minHeight: '360px' }">
          <a-spin v-if="!isReady" tip="正在加载菜单及权限..." style="display: flex; justify-content: center; align-items: center; height: 360px;" />
          <router-view v-else />
        </div>
      </a-layout-content>
    </a-layout>

    <!-- 修改密码弹窗 -->
    <a-modal
      v-model:visible="pwdModalVisible"
      title="修改密码"
      @ok="handleUpdatePwd"
      :confirmLoading="pwdLoading"
      destroyOnClose
    >
      <a-form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="旧密码" required>
          <a-input-password v-model:value="pwdForm.oldPassword" placeholder="请输入旧密码" />
        </a-form-item>
        <a-form-item label="新密码" required>
          <a-input-password v-model:value="pwdForm.newPassword" placeholder="请输入新密码" />
        </a-form-item>
        <a-form-item label="确认密码" required>
          <a-input-password v-model:value="pwdForm.confirmPassword" placeholder="请再次输入新密码" />
        </a-form-item>
      </a-form>
    </a-modal>
    </a-layout>
  </a-config-provider>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue';
import * as Icons from '@ant-design/icons-vue';
import { useRouter, useRoute } from 'vue-router';
import { message } from 'ant-design-vue';
import { blue } from '@ant-design/colors';
import api from '../../api/axios';
import { getUserMenus } from '../../api/system';
import { menuConfig } from '../../config/menuConfig';
import { showConfirm } from '../../utils/modal';
import { appConfig } from '@/config/app.config.js';
import { useSysConfigStore } from '@/stores/sysConfig';

// 配置管理后台专属蓝色主题
const theme = {
  token: {
    colorPrimary: blue.primary,
  },
};

const collapsed = ref(false);
const selectedKeys = ref([]);
const openKeys = ref([]);
const menuTree = ref([]);
const headerTitle = ref('');
const isReady = ref(false);
const router = useRouter();
const route = useRoute();

const sysConfigStore = useSysConfigStore();

const iconMap = {};
for (const key in Icons) {
  iconMap[key] = Icons[key];
}
const FileOutlined = iconMap['FileOutlined'];
const UserOutlined = iconMap['UserOutlined'];
const LogoutOutlined = iconMap['LogoutOutlined'];
const DownOutlined = iconMap['DownOutlined'];
const LockOutlined = iconMap['LockOutlined'];

const userName = ref(localStorage.getItem('admin_username') || '管理员');

// 修改密码
const pwdModalVisible = ref(false);
const pwdLoading = ref(false);
const pwdForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' });

function showUpdatePwd() {
  pwdForm.oldPassword = '';
  pwdForm.newPassword = '';
  pwdForm.confirmPassword = '';
  pwdModalVisible.value = true;
}

async function handleUpdatePwd() {
  if (!pwdForm.oldPassword || !pwdForm.newPassword) {
    return message.warning('请输入旧密码和新密码');
  }
  if (pwdForm.newPassword !== pwdForm.confirmPassword) {
    return message.warning('两次输入的新密码不一致');
  }
  if (pwdForm.newPassword.length < 6) {
    return message.warning('新密码长度不能少于6位');
  }

  try {
    pwdLoading.value = true;
    const res = await api.post('/auth/update-password', {
      oldPassword: pwdForm.oldPassword,
      newPassword: pwdForm.newPassword
    });
    const data = res.data || res;
    if (data.code === 0) {
      message.success('密码修改成功，请重新登录');
      pwdModalVisible.value = false;
      setTimeout(() => {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_username');
        localStorage.removeItem('admin_roles');
        userName.value = '';
        router.replace('/admin/auth/login').catch(()=>{});
      }, 1000);
    } else {
      message.error(data.message || '修改失败');
    }
  } catch (e) {
    console.error(e);
    message.error(e.response?.data?.message || '服务器错误');
  } finally {
    pwdLoading.value = false;
  }
}

function logout() {
  showConfirm({
    title: '确认退出',
    content: '确定要退出登录吗？',
    okText: '退出',
    onOk: () => {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_username');
      localStorage.removeItem('admin_roles');
      userName.value = '';
      router.replace('/admin/auth/login').catch(()=>{});
    }
  });
}

function onSelect({ key }) {
  selectedKeys.value = [key];
}

// 为了支持自动展开父菜单，构建扁平映射
let flatMap = {};

function flattenMenu(tree, parentId = '0') {
  tree.forEach(item => {
    flatMap[item.id] = { ...item, parent_id: parentId };
    if (item.children) {
      flattenMenu(item.children, item.id);
    }
  });
}

function filterMenuByRole(tree, roles) {
  const result = [];
  
  tree.forEach(item => {
    // 浅拷贝，避免修改原始配置
    const newItem = { ...item };
    
    // 递归处理子节点
    if (newItem.children && newItem.children.length > 0) {
      newItem.children = filterMenuByRole(newItem.children, roles);
    }
    
    // 判断自身是否有权限
    // 逻辑：如果roles配置为空，则默认不可见；如果配置了，需包含当前用户角色
    const hasSelfPermission = newItem.roles && newItem.roles.length > 0 && newItem.roles.some(r => roles.includes(r));
    
    // 判断是否有子节点可见 (如果有可见子节点，父节点强制可见)
    const hasVisibleChildren = newItem.children && newItem.children.length > 0;
    
    // 最终可见性：自身有权限 OR 有可见子节点
    if (hasSelfPermission || hasVisibleChildren) {
      result.push(newItem);
    }
  });
  
  return result;
}

function sortMenu(list) {
  list.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  list.forEach(item => {
    if (item.children) sortMenu(item.children);
  });
}

async function loadMenu() {
  try {
    const rolesStr = localStorage.getItem('admin_roles');
    const userRoles = rolesStr ? JSON.parse(rolesStr) : [];

    // 如果已登录但没有角色信息，提示重新登录
    if (localStorage.getItem('admin_token') && userRoles.length === 0) {
      message.warning('权限配置已更新，检测到您当前未包含角色信息，请退出并重新登录！', 5);
    }
    
    // 优先尝试从后端 API 获取菜单配置
    try {
      const res = await getUserMenus();
      if (res && res.code === 0 && res.data) {
        menuTree.value = res.data;
        sortMenu(menuTree.value);
      } else {
        console.warn('获取动态菜单失败，使用静态配置降级');
        const fullMenu = JSON.parse(JSON.stringify(menuConfig));
        menuTree.value = filterMenuByRole(fullMenu, userRoles);
        sortMenu(menuTree.value);
      }
    } catch (e) {
      console.warn('Fetch menu config failed, using static config', e);
      const fullMenu = JSON.parse(JSON.stringify(menuConfig));
      menuTree.value = filterMenuByRole(fullMenu, userRoles);
      sortMenu(menuTree.value);
    }

    if (menuTree.value.length === 0) {
      message.error('您当前没有任何菜单访问权限，请联系管理员分配角色！', 0); // 0 表示不自动关闭
    }
    
    // 构建 flatMap 用于展开
    flatMap = {};
    flattenMenu(menuTree.value);

    // 权限检查，确保当前 URL 在允许的菜单路径范围内
    checkAccess(route.path);

    // 在以下情况自动跳转到第一个带 route_path 的菜单项
    const shouldRedirect = ['/admin', '/admin/', '/admin/dashboard'].includes(route.path);
    if (shouldRedirect) {
      const first = findFirstRoute(menuTree.value);
      if (first && first.route_path) {
        router.replace(first.route_path || '/admin/dashboard');
      }
    }

    // 设置选中项
    updateSelectedByRoute(route.path);
  } catch (err) {
    console.error('load menu failed', err);
  } finally {
    isReady.value = true;
  }
}

function checkAccess(path) {
  // 1. 白名单
  const whitelist = ['/admin', '/admin/', '/admin/dashboard'];
  if (whitelist.includes(path)) return;

  // 2. 收集所有允许的 route_path,从 flatMap 中提取
  const allowedPaths = Object.values(flatMap)
    .map(item => item.route_path)
    .filter(p => p && p.trim() !== '');

  // 3. 检查当前路径是否匹配
  const isAllowed = allowedPaths.some(allowed => path.startsWith(allowed));
  
  if (!isAllowed) {
    message.error('您没有权限访问该页面或页面不存在');
    // 跳转到第一个有效页面
    const first = findFirstRoute(menuTree.value);
    if (first && first.route_path) {
      router.replace(first.route_path).catch(() => {});
    } else {
      // 没有任何权限，无法跳转
    }
  }
}

function findFirstRoute(nodes) {
  for (const n of nodes) {
    if (n.route_path) return n;
    if (n.children && n.children.length) {
      const found = findFirstRoute(n.children);
      if (found) return found;
    }
  }
  return null;
}

function updateSelectedByRoute(path) {
  // 找到与 path 匹配的菜单项并选中
  const flat = [];
  function walk(nodes) {
    for (const n of nodes) {
      flat.push(n);
      if (n.children) walk(n.children);
    }
  }
  walk(menuTree.value);

  // 模糊匹配: 如果菜单路径是当前路径的前缀，也可以选中
  // 优先匹配完全一致的，其次匹配前缀最长的
  const match = flat
    .filter(m => m.route_path && path.startsWith(m.route_path))
    .sort((a, b) => b.route_path.length - a.route_path.length)[0];

  if (match) {
    selectedKeys.value = [match.route_path || match.id];
    headerTitle.value = match.menu_name;
    
    // 自动展开父菜单
    const parents = [];
    let curr = match;
    while (curr) {
      // 这里的 parent 需要在树结构数据中通过 parent_id 去找
      const pid = curr.parent_id;
      if (!pid) break;
      const p = flatMap[pid]; // flatMap 需要是根据 parent_id 方便查找或者直接存了 parent 引用
      if (p) {
        parents.push(p.id);
        curr = p;
      } else {
        break;
      }
    }
    openKeys.value = [...new Set([...openKeys.value, ...parents])];
  } else {
    headerTitle.value = '管理后台';
  }
}

function navigate(item) {
  // 如果是外链，新窗口打开
  if (item.is_link) {
    // 判断是否是完整的 URL
    if (item.route_path.startsWith('http')) {
      window.open(item.route_path, '_blank');
    } else {
      // 内部路由，但要求新窗口打开
      // 使用 router.resolve 生成 href
      const routeData = router.resolve({ path: item.route_path });
      window.open(routeData.href, '_blank');
    }
    return;
  }
  
  if (item.route_path) {
    router.push(item.route_path);
    selectedKeys.value = [item.route_path || item.id];
  }
}

onMounted(() => {
  loadMenu();
  if (!sysConfigStore.config.brand_name || sysConfigStore.config.brand_name === '管理后台') {
    sysConfigStore.fetchConfig();
  }
});

function onOpenChange(keys) {
  // 移除自动折叠逻辑，直接使用用户操作的 keys
  openKeys.value = keys;
}

// 监听路由变化以更新选中/打开状态与 header 标题
watch(() => route.path, (p) => {
  updateSelectedByRoute(p);
  // 如果路由变化且菜单为空，尝试重新加载一次
  if (!menuTree.value || menuTree.value.length === 0) {
    loadMenu();
  }
});

// 监听系统配置变化，动态更新 favicon
watch(() => sysConfigStore.config.favicon_path, (path) => {
  if (path) {
    let link = document.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = path;
  }
}, { immediate: true });
</script>

<style scoped>
#components-layout-demo-side .logo {
  height: 32px;
  margin: 16px;
  background: rgba(255, 255, 255, 0.3);
}

.site-layout .site-layout-background {
  background: #fff;
}

[data-theme='dark'] .site-layout .site-layout-background {
  background: #141414;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
}
.logo img {
  width: 40px;
  height: 40px;
  object-fit: contain;
  border-radius: 4px;
}
.logo .brand {
  color: #fff;
  font-weight: 700;
  font-size: 16px;
}
</style>
