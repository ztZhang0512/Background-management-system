<template>
  <a-config-provider :locale="zhCN">
    <router-view />
  </a-config-provider>
</template>

<script setup>
import zhCN from 'ant-design-vue/es/locale/zh_CN';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';

dayjs.locale('zh-cn');

</script>

<style>

.hashtag {
  color: #13227a !important; 
  font-weight: 500;
  margin-right: 2px;
  cursor: pointer;
}
.hashtag:hover {
  text-decoration: underline;
}

.tag-capsule {
  display: inline-flex;
  align-items: center;
  background-color: #f4f8ff;
  color: #13227a;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 13px;
  margin-right: 6px;
  margin-bottom: 6px;
  border: 1px solid #e0eaff;
}
</style>
