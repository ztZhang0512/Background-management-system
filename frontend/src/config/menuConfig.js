//  静态菜单配置
export const menuConfig = [
  {
    id: 'dashboard',
    menu_name: '仪表盘',
    menu_icon: 'PieChartOutlined',
    route_path: '/admin/dashboard',
    roles: ['developer_admin', 'biz_admin']
  },
  {
    id: 'system',
    menu_name: '系统管理',
    menu_icon: 'DesktopOutlined',
    roles: ['developer_admin'],
    children: [
      {
        id: 'sys_entity',
        menu_name: '实体管理',
        route_path: '/admin/system/entity',
        roles: ['developer_admin']
      },
      {
        id: 'sys_option',
        menu_name: '选项集管理',
        route_path: '/admin/system/option',
        roles: ['developer_admin']
      },
      {
        id: 'sys_role',
        menu_name: '角色管理',
        route_path: '/admin/system/role',
        roles: ['developer_admin']
      },
       {
         id: 'sys_dept',
         menu_name: '部门管理',
         route_path: '/admin/system/dept',
         roles: ['developer_admin', 'biz_admin']
       },
       {
         id: 'sys_user',
         menu_name: '用户管理',
         route_path: '/admin/system/user',
         roles: ['developer_admin', 'biz_admin']
       },
      {
        id: 'sys_menu_manage',
        menu_name: '菜单管理',
        route_path: '/admin/system/menu',
        roles: ['developer_admin']
      }
    ]
  }
];
