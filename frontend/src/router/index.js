// 应用路由定义

import { createRouter, createWebHistory } from 'vue-router';
import AdminLogin from '../views/admin/auth/login.vue';
import AdminLayout from '../views/admin/AdminLayout.vue';
import AdminEntity from '../views/admin/system/entity/index.vue';
import AdminConfig from '../views/admin/system/config/index.vue';

const routes = [
  {
    path: '/',
    redirect: '/admin/auth/login'
  },
  {
    path: '/admin/auth/login',
    name: 'AdminLogin',
    component: AdminLogin,
    meta: { title: '登录 - 管理后台' }
  },
  {
    path: '/admin',
    component: AdminLayout,
    redirect: '/admin/system/user',
    children: [
      {
        path: 'system/entity',
        name: 'AdminEntity',
        component: AdminEntity,
        meta: { title: '实体管理 - 管理后台' }
      },
      {
        path: 'system/entity/:id',
        name: 'AdminEntityDetail',
        component: () => import('../views/admin/system/entity/detail.vue'),
        meta: { title: '实体详情 - 管理后台' }
      },
      {
        path: 'system/menu',
        name: 'AdminMenuManage',
        component: () => import('../views/admin/system/menu/index.vue'),
        meta: { title: '菜单管理 - 管理后台' }
      },
      {
        path: 'system/option',
        name: 'AdminOptionSet',
        component: () => import('../views/admin/system/option/index.vue'),
        meta: { title: '选项集管理 - 管理后台' }
      },
      {
        path: 'system/option/detail',
        name: 'AdminOptionSetDetail',
        component: () => import('../views/admin/system/option/detail.vue'),
        meta: { title: '选项集详情 - 管理后台' }
      },
      {
        path: 'system/role',
        name: 'AdminRole',
        component: () => import('../views/admin/system/role/index.vue'),
        meta: { title: '角色管理 - 管理后台' }
      },
      {
        path: 'system/role/:id',
        name: 'AdminRoleDetail',
        component: () => import('../views/admin/system/role/detail.vue'),
        meta: { title: '角色详情 - 管理后台' }
      },
      {
        path: 'system/dept',
        name: 'AdminDept',
        component: () => import('../views/admin/system/dept/index.vue'),
        meta: { title: '部门管理 - 管理后台' }
      },
      {
        path: 'system/user',
        name: 'AdminUser',
        component: () => import('../views/admin/system/user/index.vue'),
        meta: { title: '用户管理 - 管理后台' }
      },
      {
        path: 'system/config',
        name: 'AdminConfig',
        component: AdminConfig,
        meta: { title: '系统配置 - 管理后台' }
      },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, from, next) => {
  if (to.path.startsWith('/admin')) {
    document.title = '管理后台';
  } else if (to.meta.title) {
    document.title = to.meta.title;
  } else {
    document.title = '管理后台';
  }
  next();
});

export default router;
