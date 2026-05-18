import { defineStore } from 'pinia';
import { ref } from 'vue';
import { getSysConfig } from '@/api/system';

export const useSysConfigStore = defineStore('sysConfig', () => {
  const config = ref({
    brand_name: '管理后台',
    logo_path: '/images/logo.png',
    login_title: '管理后台',
    favicon_path: '/images/logo.png'
  });

  async function fetchConfig() {
    try {
      const res = await getSysConfig();
      if (res.code === 0 && res.data) {
        config.value = { ...config.value, ...res.data };
      }
    } catch (e) {
      console.error('获取系统配置失败', e);
    }
  }

  return { config, fetchConfig };
});
