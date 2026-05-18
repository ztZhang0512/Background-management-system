<script setup>
import { ref, reactive, onBeforeUnmount, onMounted } from 'vue';
import * as authApi from '@/api/auth';
import { useSysConfigStore } from '@/stores/sysConfig';
import { message } from 'ant-design-vue';

const sysConfigStore = useSysConfigStore();

onMounted(() => {
  if (!sysConfigStore.config.brand_name || sysConfigStore.config.brand_name === '管理后台') {
    sysConfigStore.fetchConfig();
  }
});

const mode = ref('password'); // 'password' | 'sms'
const account = ref('');
const password = ref('');
const phone = ref('');
const code = ref('');
const sending = ref(false);
const countdown = ref(0);
const timer = ref(null);

// 倒计时逻辑
const startCountdown = () => {
  countdown.value = 60;
  clearInterval(timer.value);
  timer.value = setInterval(() => {
    if (countdown.value > 0) {
      countdown.value--;
    } else {
      clearInterval(timer.value);
    }
  }, 1000);
};

async function sendCode() {
  if (!phone.value) {
    message.warning('请输入手机号');
    return;
  }
  
  if (!/^1[3-9]\d{9}$/.test(phone.value)) {
    message.warning('手机号格式不正确');
    return;
  }

  sending.value = true;
  try {
    const resp = await authApi.sendVerifyCode({
      phone: phone.value,
      purpose: 'admin_login',
    });
    
    const body = resp?.data ?? resp;
    console.debug('Admin login response:', { resp, body });
    if (body && Number(body.code) === 0) {
      startCountdown();
      const returnedCode = body?.data?.code;
      if (returnedCode) {
        console.log(`${phone.value} 的验证码:`, returnedCode);
        message.info(`验证码已发送`);
      } else {
        message.info('验证码已发送');
      }
    } else {
      message.error((body && body.message) || '发送失败');
    }
  } catch (err) {
  message.error(err?.message || '发送失败');
  } finally {
    sending.value = false;
  }
}

// 忘记密码相关
const forgetForm = reactive({ account: '', phone: '', code: '', newPassword: '', confirmPassword: '' });
const forgetSending = ref(false);
const forgetCountdown = ref(0);
const forgetTimer = ref(null);
const forgetLoading = ref(false);

const startForgetCountdown = () => {
  forgetCountdown.value = 60;
  clearInterval(forgetTimer.value);
  forgetTimer.value = setInterval(() => {
    if (forgetCountdown.value > 0) {
      forgetCountdown.value--;
    } else {
      clearInterval(forgetTimer.value);
    }
  }, 1000);
};

async function sendForgetCode() {
  if (!forgetForm.account) return message.warning('请输入账号');
  if (!forgetForm.phone) return message.warning('请输入手机号');
  if (!/^1[3-9]\d{9}$/.test(forgetForm.phone)) return message.warning('手机号格式不正确');

  forgetSending.value = true;
  try {
    const resp = await authApi.sendVerifyCode({
      account: forgetForm.account,
      phone: forgetForm.phone,
      purpose: 'reset_password',
    });
    
    const body = resp?.data ?? resp;
    if (body && body.code === 0) {
      startForgetCountdown();
      const returnedCode = body?.data?.code;
      if (returnedCode) {
        console.log(`${forgetForm.phone} 的重置验证码:`, returnedCode);
        message.info(`验证码已发送`);
      } else {
        message.info('验证码已发送');
      }
    } else {
      message.error((body && body.message) || '发送失败');
    }
  } catch (err) {
    message.error(err.message || '发送失败');
  } finally {
    forgetSending.value = false;
  }
}

async function handleResetPassword() {
  if (!forgetForm.account || !forgetForm.phone || !forgetForm.code) return message.warning('账号、手机号和验证码必填');
  if (!forgetForm.newPassword) return message.warning('请输入新密码');
  if (forgetForm.newPassword !== forgetForm.confirmPassword) return message.warning('两次密码不一致');
  
  try {
    forgetLoading.value = true;
    const res = await authApi.adminResetPassword({
      account: forgetForm.account,
      phone: forgetForm.phone,
      code: forgetForm.code,
      newPassword: forgetForm.newPassword
    });
    const body = res?.data ?? res;
    if (body && body.code === 0) {
      message.success('密码重置成功，请使用新密码登录');
      mode.value = 'password';
      forgetForm.account = '';
      forgetForm.phone = '';
      forgetForm.code = '';
      forgetForm.newPassword = '';
      forgetForm.confirmPassword = '';
    } else {
      message.error((body && body.message) || '重置失败');
    }
  } catch (e) {
    message.error(e.message || '服务器错误');
  } finally {
    forgetLoading.value = false;
  }
}

async function submitPassword() {
  if (!account.value || !password.value) {
    message.warning('请输入账号和密码');
    return;
  }

  try {
    const resp = await authApi.adminLogin({
      account: account.value,
      password: password.value, 
    });

    const body = resp?.data ?? resp;
    if (!body || Number(body.code) !== 0) {
      message.error((body && body.message) || '登录失败');
      return;
    }

    const token = body.data?.token;
    if (token) {
      localStorage.setItem('admin_token', token); 
      const uname = body.data?.user?.nickname || body.data?.user?.account || '';
      if (uname) localStorage.setItem('admin_username', uname);
      const roles = body.data?.user?.roles || [];
      localStorage.setItem('admin_roles', JSON.stringify(roles));
    }

    message.success('登录成功');
    window.location.href = '/admin/system/user';
  } catch (err) {
  message.error(err?.message || '登录失败');
  }
}

async function submitSms() {
  if (!phone.value || !code.value) {
    message.warning('手机号与验证码均为必填');
    return;
  }

  if (!/^\d{6}$/.test(code.value)) {
    message.warning('验证码应为6位数字');
    return;
  }

  try {
    const resp = await authApi.loginByCode({
      phone: phone.value,
      code: code.value,
      purpose: 'admin_login',
    });
    const body = resp?.data ?? resp;
    if (!body || Number(body.code) !== 0) {
      message.error((body && body.message) || '登录失败');
      return;
    }

    const token = body.data?.token;
    if (token) {
      localStorage.setItem('admin_token', token); 
      const uname = body.data?.user?.nickname || body.data?.user?.account || '';
      if (uname) localStorage.setItem('admin_username', uname);
      const roles = body.data?.user?.roles || [];
      localStorage.setItem('admin_roles', JSON.stringify(roles));
    }

    message.success('登录成功');
    window.location.href = '/admin/system/user';
  } catch (err) {
    message.error(err?.message || '登录失败');
  }
}

onBeforeUnmount(() => {
  clearInterval(timer.value);
});
</script>

<template>
  <div class="login-container">
    <div class="login-card">
      <div class="logo-container">
        <img :src="sysConfigStore.config.logo_path || '/images/logo.png'" alt="系统Logo" class="logo">
        <h1 class="system-title">{{ sysConfigStore.config.login_title || sysConfigStore.config.brand_name || '管理后台' }}</h1>
      </div>

      <!-- 标准线条式页签 -->
      <div class="tabs" v-if="mode !== 'forget'">
        <div 
          class="tab-item" 
          :class="{ active: mode === 'password' }"
          @click="mode='password'"
        >
          账号登录
        </div>
        <div 
          class="tab-item" 
          :class="{ active: mode === 'sms' }"
          @click="mode='sms'"
        >
          手机号登录
        </div>
        <div class="tab-indicator" :class="{ password: mode === 'password', sms: mode === 'sms' }"></div>
      </div>

      <div v-if="mode === 'forget'" style="margin-bottom: 24px;">
        <h2 style="text-align:center; color:#1a365d; margin-bottom: 20px;">重置密码</h2>
        <div class="input-group">
          <input 
            v-model="forgetForm.account" 
            placeholder="请输入账号" 
            autocomplete="off"
          >
        </div>
        <div class="input-group">
          <input 
            v-model="forgetForm.phone" 
            placeholder="请输入手机号" 
            maxlength="11"
          >
        </div>
        <div class="input-group verify-group">
          <div class="verify-container">
            <input 
              v-model="forgetForm.code" 
              placeholder="验证码" 
              maxlength="6"
              class="code-input"
            >
            <button 
              @click="sendForgetCode" 
              :disabled="forgetSending || forgetCountdown > 0"
              class="verify-btn"
            >
              {{ forgetCountdown > 0 ? `${forgetCountdown}s` : '获取验证码' }}
            </button>
          </div>
        </div>
        <div class="input-group">
            <input 
              v-model="forgetForm.newPassword" 
              type="password"
              placeholder="新密码" 
            >
        </div>
        <div class="input-group">
            <input 
              v-model="forgetForm.confirmPassword" 
              type="password"
              placeholder="确认新密码" 
            >
        </div>
        <button @click="handleResetPassword" class="submit-btn" :disabled="forgetLoading">
            {{ forgetLoading ? '重置中...' : '提交重置' }}
        </button>
        <div style="text-align: center; margin-top: 16px;">
             <a @click.prevent="mode = 'password'" style="color: #64748b; cursor: pointer;">返回登录</a>
        </div>
      </div>

      <div v-if="mode === 'password'" class="form-content">
        <div class="input-group">
          <input 
            v-model="account" 
            placeholder="请输入账号" 
            autocomplete="username"
          >
        </div>
        <div class="input-group">
          <input
            v-model="password"
            type="password"
            placeholder="请输入密码"
            autocomplete="current-password"
            @keydown.enter="submitPassword"
          >
        </div>
        <div style="text-align: right; margin-bottom: 16px;">
          <a @click.prevent="mode = 'forget'" style="color: #3182ce; cursor: pointer; font-size: 14px;">忘记密码?</a>
        </div>
        <button @click="submitPassword" class="submit-btn">
          登 录
        </button>
      </div>

      <div v-if="mode === 'sms'" class="form-content">
        <div class="input-group">
          <input 
            v-model="phone" 
            placeholder="请输入手机号" 
            maxlength="11"
          >
        </div>
        <div class="input-group verify-group">
          <div class="verify-container">
            <!-- 优化宽度比例 -->
            <input 
              v-model="code" 
              placeholder="请输入验证码" 
              maxlength="6"
              class="code-input"
            >
            <button 
              @click="sendCode" 
              :disabled="sending || countdown > 0"
              class="verify-btn"
            >
              {{ countdown > 0 ? `${countdown}s` : '获取验证码' }}
            </button>
          </div>
        </div>
        <button @click="submitSms" class="submit-btn">
          登 录
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: url('/images/bj.png') center/cover no-repeat;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.login-card {
  width: 480px;
  padding: 40px;
  background: rgba(255, 255, 255, 0.92);
  border-radius: 16px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
  backdrop-filter: blur(5px);
}

.logo {
  display: block;
  width: 120px;
  height: auto;
  margin: 0 auto 16px;
}

.system-title {
  text-align: center;
  font-size: 24px;
  font-weight: 700;
  color: #1a365d;
  margin-bottom: 24px;
}

.tabs {
  display: flex;
  position: relative;
  margin-bottom: 32px;
  height: 44px;
}

.tab-item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 600;
  color: #64748b;
  cursor: pointer;
  transition: color 0.3s;
  position: relative;
  z-index: 2;
}

.tab-item.active {
  color: #3182ce;
}

.tab-indicator {
  position: absolute;
  bottom: 0;
  height: 3px;
  background: #3182ce;
  border-radius: 3px 3px 0 0;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.tab-indicator.password {
  left: 0;
  width: 50%;
}

.tab-indicator.sms {
  left: 50%;
  width: 50%;
}

.input-group {
  margin-bottom: 18px;
}

.input-group input {
  width: 100%;
  padding: 14px;
  border: 1px solid #cbd5e0;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 0.3s;
}

.input-group input:focus {
  outline: none;
  border-color: #3182ce;
  box-shadow: 0 0 0 3px rgba(49, 130, 206, 0.2);
}

.verify-container {
  display: flex;
  gap: 12px;
}

.code-input {
  flex: 3; 
}

.verify-btn {
  flex: 2; 
  padding: 14px;
  background: #e2e8f0;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  color: #4a5568;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  min-width: 110px;
}

.verify-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.submit-btn {
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #3182ce, #2b6cb0);
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 12px rgba(49, 130, 206, 0.3);
  margin-top: 8px;
}

.submit-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(49, 130, 206, 0.4);
}

.footer-note {
  text-align: center;
  margin-top: 24px;
  color: #718096;
  font-size: 14px;
  padding-top: 16px;
  border-top: 1px solid #edf2f7;
}
</style>