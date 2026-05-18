<template>
  <div class="config-page">
    <a-card  :bordered="false">
      <a-form
        ref="formRef"
        :model="formState"
        layout="vertical"
      >
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="品牌名称" name="brand_name">
              <a-input v-model:value="formState.brand_name" placeholder="请输入品牌名称，显示在左侧栏顶部" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="Logo 路径" name="logo_path">
              <div style="display: flex; gap: 8px;">
                <a-input v-model:value="formState.logo_path" placeholder="请输入 Logo 路径，如 /images/logo.png" style="flex: 1;" />
                <a-upload
                  :beforeUpload="beforeUpload"
                  accept="image/*"
                  :showUploadList="false"
                >
                  <a-button>上传 Logo</a-button>
                </a-upload>
              </div>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="登录页标题" name="login_title">
              <a-input v-model:value="formState.login_title" placeholder="请输入登录页标题，显示在登录页系统名称下方" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="网站图标路径" name="favicon_path">
              <div style="display: flex; gap: 8px;">
                <a-input v-model:value="formState.favicon_path" placeholder="如 /images/logo.ico" style="flex: 1;" />
                <a-upload
                  :beforeUpload="beforeUploadFavicon"
                  accept="image/*"
                  :showUploadList="false"
                >
                  <a-button>上传图标</a-button>
                </a-upload>
              </div>
            </a-form-item>
          </a-col>
        </a-row>

        <div class="form-actions">
          <a-space>
            <a-button type="primary" :loading="submitting" @click="handleSubmit">保存</a-button>
          </a-space>
        </div>
      </a-form>
    </a-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { message } from 'ant-design-vue';
import { getSysConfigList, updateSysConfig, uploadFile } from '@/api/system';
import { useSysConfigStore } from '@/stores/sysConfig';

const formRef = ref();
const submitting = ref(false);

const sysConfigStore = useSysConfigStore();

const formState = reactive({
  brand_name: '',
  logo_path: '',
  login_title: '',
  favicon_path: '',
});

const fetchList = async () => {
  try {
    const res = await getSysConfigList();
    if (res.code === 0 && res.data) {
      res.data.forEach(item => {
        if (formState[item.config_key] !== undefined) {
          formState[item.config_key] = item.config_value || '';
        }
      });
    } else {
      message.error(res.message || '获取配置失败');
    }
  } catch (error) {
    message.error('系统错误');
  }
};

const beforeUpload = async (file) => {
  try {
    const res = await uploadFile(file);
    if (res.code === 0 && res.data && res.data.url) {
      formState.logo_path = res.data.url;
      message.success('上传成功');
    } else {
      message.error(res.message || '上传失败');
    }
  } catch (e) {
    message.error('上传失败');
  }
  return false;
};

const beforeUploadFavicon = async (file) => {
  try {
    const res = await uploadFile(file);
    if (res.code === 0 && res.data && res.data.url) {
      formState.favicon_path = res.data.url;
      message.success('上传成功');
    } else {
      message.error(res.message || '上传失败');
    }
  } catch (e) {
    message.error('上传失败');
  }
  return false;
};

const handleSubmit = async () => {
  submitting.value = true;
  try {
    const payload = {
      brand_name: formState.brand_name,
      logo_path: formState.logo_path,
      login_title: formState.login_title,
      favicon_path: formState.favicon_path,
    };
    const res = await updateSysConfig(payload);
    if (res.code === 0) {
      message.success('保存成功');
      sysConfigStore.fetchConfig();
    } else {
      message.error(res.message || '保存失败');
    }
  } catch (error) {
    message.error('系统错误');
  } finally {
    submitting.value = false;
  }
};

onMounted(() => {
  fetchList();
});
</script>

<style scoped>
.config-page {
  padding: 24px;
}
.form-actions {
  margin-top: 24px;
}
</style>
