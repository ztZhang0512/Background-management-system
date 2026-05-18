import request from './axios';

// 选项集相关接口
export const getOptionSetList = async (data) => {
  const res = await request({
    url: '/admin/system/option-set/getListData',
    method: 'post',
    data 
  });
  return res && res.data ? res.data : res;
};
// 获取选项集详情接口
export const getOptionSetDetail = async (id) => {
  const res = await request({
    url: '/admin/system/option-set/getDetail',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};
// 创建、更新、删除选项集接口
export const createOptionSet = async (data) => {
  const res = await request({
    url: '/admin/system/option-set/createData',
    method: 'post',
    data
  });
  return res && res.data ? res.data : res;
};

export const updateOptionSet = async (id, data) => {
  const res = await request({
    url: '/admin/system/option-set/updateData',
    method: 'post',
    data: { id, ...data }
  });
  return res && res.data ? res.data : res;
};

export const deleteOptionSet = async (id) => {
  const res = await request({
    url: '/admin/system/option-set/deleteData',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

// 菜单管理接口
export const getUserMenus = async () => {
  const res = await request({
    url: '/admin/system/menu/getUserMenus',
    method: 'post'
  });
  return res && res.data ? res.data : res;
};

// 公共接口：根据Code获取选项集
export const getOptionSetByCode = async (code) => {
  const res = await request({
    url: '/common/option-set/getOptionSetByCode',
    method: 'post',
    data: { code }
  });
  return res && res.data ? res.data : res;
};

// 菜单管理接口
export const getMenuList = async () => {
  const res = await request({
    url: '/admin/system/menu/getListData',
    method: 'post'
  });
  return res && res.data ? res.data : res;
};
export const createMenu = async (data) => {
  const res = await request({
    url: '/admin/system/menu/createData',
    method: 'post',
    data
  });
  return res && res.data ? res.data : res;
};

export const updateMenu = async (id, data) => {
  const res = await request({
    url: '/admin/system/menu/updateData',
    method: 'post',
    data: { id, ...data }
  });
  return res && res.data ? res.data : res;
};

export const deleteMenu = async (id) => {
  const res = await request({
    url: '/admin/system/menu/deleteData',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

// 角色管理接口 
export const getRoleList = async (data) => {
  const res = await request({
    url: '/admin/system/role/getListData',
    method: 'post',
    data
  });
  return res && res.data ? res.data : res;
};

export const getRoleDetail = async (id) => {
  const res = await request({
    url: '/admin/system/role/getDetail',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

export const createRole = async (data) => {
  const res = await request({
    url: '/admin/system/role/createData',
    method: 'post',
    data
  });
  return res && res.data ? res.data : res;
};

export const updateRole = async (id, data) => {
  const res = await request({
    url: '/admin/system/role/updateData',
    method: 'post',
    data: { id, ...data }
  });
  return res && res.data ? res.data : res;
};

export const deleteRole = async (id) => {
  const res = await request({
    url: '/admin/system/role/deleteData',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

export const getRoleMenus = async (id) => {
  const res = await request({
    url: '/admin/system/role/getRoleMenus',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

export const updateRoleMenus = async (id, menuIds) => {
  const res = await request({
    url: '/admin/system/role/updateRoleMenus',
    method: 'post',
    data: { id, menuIds }
  });
  return res && res.data ? res.data : res;
};

export const getRoleUsers = async (id) => {
  const res = await request({
    url: '/admin/system/role/getRoleUsers',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

export const addRoleUser = async (id, data) => {
  const payload = (typeof data === 'string') ? { userId: data } : data;
  const res = await request({
    url: '/admin/system/role/addRoleUser',
    method: 'post',
    data: { id, ...payload }
  });
  return res && res.data ? res.data : res;
};

export const removeRoleUser = async (id, userId) => {
  const res = await request({
    url: '/admin/system/role/removeRoleUser',
    method: 'post',
    data: { id, userId }
  });
  return res && res.data ? res.data : res;
};

// 部门管理接口
export const getDeptList = async (data) => {
  const res = await request({
    url: '/admin/system/dept/getListData',
    method: 'post',
    data
  });
  return res && res.data ? res.data : res;
};

export const getDeptDetail = async (id) => {
  const res = await request({
    url: '/admin/system/dept/getDetail',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

export const createDept = async (data) => {
  const res = await request({
    url: '/admin/system/dept/createData',
    method: 'post',
    data
  });
  return res && res.data ? res.data : res;
};

export const updateDept = async (id, data) => {
  const res = await request({
    url: '/admin/system/dept/updateData',
    method: 'post',
    data: { id, ...data }
  });
  return res && res.data ? res.data : res;
};

export const deleteDept = async (id) => {
  const res = await request({
    url: '/admin/system/dept/deleteData',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

// 用户管理接口
export const getUserList = async (data) => {
  const res = await request({
    url: '/admin/system/user/getListData',
    method: 'post',
    data // q in body
  });
  return res && res.data ? res.data : res;
};

export const getUserDetail = async (id) => {
  const res = await request({
    url: '/admin/system/user/getDetail',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

export const createUser = async (data) => {
  const res = await request({
    url: '/admin/system/user/createData',
    method: 'post',
    data
  });
  return res && res.data ? res.data : res;
};

export const updateUser = async (id, data) => {
  const res = await request({
    url: '/admin/system/user/updateData',
    method: 'post',
    data: { id, ...data }
  });
  return res && res.data ? res.data : res;
};

export const deleteUser = async (id) => {
  const res = await request({
    url: '/admin/system/user/deleteData',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

// 实体管理接口
export const getEntityList = async (data) => {
  const res = await request({
    url: '/admin/system/entity/getListData',
    method: 'post',
    data
  });
  return res && res.data ? res.data : res;
};

export const getEntityDetail = async (id) => {
  const res = await request({
    url: '/admin/system/entity/getDetail',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

export const createEntity = async (data) => {
  const res = await request({
    url: '/admin/system/entity/createData',
    method: 'post',
    data
  });
  return res && res.data ? res.data : res;
};

export const updateEntity = async (id, data) => {
  const res = await request({
    url: '/admin/system/entity/updateData',
    method: 'post',
    data: { id, ...data }
  });
  return res && res.data ? res.data : res;
};

export const deleteEntity = async (id) => {
  const res = await request({
    url: '/admin/system/entity/deleteData',
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

export const syncEntityStructure = async (id) => {
  const res = await request({
    url: '/admin/system/entity/syncEntity', 
    method: 'post',
    data: { id }
  });
  return res && res.data ? res.data : res;
};

export const syncAllEntities = async () => {
    const res = await request({
        url: '/admin/system/entity/syncAllEntities',
        method: 'post'
    });
    return res && res.data ? res.data : res;
};

// 系统配置接口
export const getSysConfigList = async () => {
  const res = await request({
    url: '/admin/system/sys-config/getListData',
    method: 'post'
  });
  return res && res.data ? res.data : res;
};

export const getSysConfig = async () => {
  const res = await request({
    url: '/admin/system/sys-config/getConfig',
    method: 'post'
  });
  return res && res.data ? res.data : res;
};

export const updateSysConfig = async (data) => {
  const res = await request({
    url: '/admin/system/sys-config/updateData',
    method: 'post',
    data
  });
  return res && res.data ? res.data : res;
};

export const uploadFile = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await request({
    url: '/admin/system/upload',
    method: 'post',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return res && res.data ? res.data : res;
};