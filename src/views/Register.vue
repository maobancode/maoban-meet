<template>
  <div class="auth-page-container">
    <div class="auth-brand">
      <span class="auth-logo">🐾</span>
      <h1 class="auth-title">加入毛伴相遇</h1>
      <p class="auth-subtitle">创建账号，开启以宠会友之旅</p>
    </div>

    <div class="auth-card card">
      <div class="form-group">
        <label class="form-label">昵称</label>
        <input v-model="nickname" placeholder="输入你的昵称" maxlength="20" />
      </div>

      <div class="form-group">
        <label class="form-label">邮箱</label>
        <input
          v-model="email"
          type="email"
          placeholder="输入邮箱地址"
          autocomplete="email"
        />
      </div>

      <div class="form-group">
        <label class="form-label">密码</label>
        <input
          v-model="password"
          type="password"
          placeholder="至少6位密码"
          autocomplete="new-password"
        />
      </div>

      <div class="form-group">
        <label class="form-label">确认密码</label>
        <input
          v-model="confirmPassword"
          type="password"
          placeholder="再次输入密码"
        />
      </div>

      <div v-if="errorMsg" class="auth-error">{{ errorMsg }}</div>

      <button
        class="btn btn-primary btn-block"
        :class="{ 'btn-disabled': loading }"
        @click="handleRegister"
      >
        {{ loading ? '注册中...' : '注册' }}
      </button>

      <p class="auth-switch">
        已有账号？
        <router-link to="/login">立即登录</router-link>
      </p>

      <p class="auth-agreement">
        注册即表示同意《用户协议》和《隐私政策》
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'

const router = useRouter()
const userStore = useUserStore()

const nickname = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const errorMsg = ref('')
const loading = ref(false)

async function handleRegister() {
  errorMsg.value = ''

  if (!nickname.value) { errorMsg.value = '请输入昵称'; return }
  if (!email.value) { errorMsg.value = '请输入邮箱'; return }
  if (!password.value || password.value.length < 6) { errorMsg.value = '密码至少6位'; return }
  if (password.value !== confirmPassword.value) { errorMsg.value = '两次密码不一致'; return }

  loading.value = true
  const result = await userStore.register(email.value, password.value, nickname.value)

  if (result.success) {
    // 注册成功后跳到完善资料页或匹配页
    router.push('/profile')
  } else {
    errorMsg.value = result.error || '注册失败，请重试'
  }
  loading.value = false
}
</script>

<style scoped>
.auth-page-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 40px 24px;
  background: linear-gradient(180deg, #FFF5E6 0%, #FFFBF0 50%, #FFFFFF 100%);
}

.auth-brand {
  text-align: center;
  margin-bottom: 24px;
}

.auth-logo {
  font-size: 56px;
  display: block;
  margin-bottom: 8px;
}

.auth-title {
  font-size: 26px;
  font-weight: 800;
  color: var(--color-primary-dark);
  margin-bottom: 4px;
}

.auth-subtitle {
  font-size: 14px;
  color: var(--color-text-light);
}

.auth-card {
  max-width: 360px;
  margin: 0 auto;
  width: 100%;
  padding: 24px;
}

.auth-error {
  background: #FFF0F0;
  color: var(--color-danger);
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  margin-bottom: 16px;
  text-align: center;
}

.auth-switch {
  text-align: center;
  margin-top: 16px;
  font-size: 14px;
  color: var(--color-text-light);
}

.auth-switch a {
  color: var(--color-primary);
  font-weight: 600;
}

.auth-agreement {
  text-align: center;
  margin-top: 12px;
  font-size: 12px;
  color: var(--color-text-lighter);
}
</style>
