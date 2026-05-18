<template>
  <div style="padding:24px;">
    <h2>管理后台测试界面</h2>
    <p>test</p>
    <div style="margin-top:12px;">
      <button @click="checkProtected" style="padding:8px 12px;border-radius:4px;background:#409eff;color:#fff;border:none;">test</button>
      <pre v-if="result" style="background:#f5f5f5;padding:12px;margin-top:8px">{{ result }}</pre>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import axios from '../../api/axios';

const result = ref('');

async function checkProtected() {
  try {
    const resp = await axios.get('/admin/protected');
    result.value = JSON.stringify(resp.data, null, 2);
  } catch (err) {
    result.value = err?.response?.data?.message || String(err);
  }
}

</script>

<style scoped>
</style>

