<template>
  <div class="auth-page-container">
    <div class="auth-brand">
      <span class="auth-logo">🐾</span>
      <h1 class="auth-title">毛伴相遇</h1>
      <p class="auth-subtitle">以宠会友 · 结伴遛宠</p>
    </div>

    <div class="auth-card card">
      <h2 class="auth-form-title">欢迎回来</h2>

      <div class="form-group">
        <label class="form-label">邮箱</label>
        <input
          v-model="email"
          type="email"
          placeholder="请输入邮箱地址"
          autocomplete="email"
          @keyup.enter="handleLogin"
        />
      </div>

      <div class="form-group">
        <label class="form-label">密码</label>
        <input
          v-model="password"
          type="password"
          placeholder="请输入密码"
          autocomplete="current-password"
          @keyup.enter="handleLogin"
        />
      </div>

      <div v-if="errorMsg" class="auth-error">{{ errorMsg }}</div>

      <button
        class="btn btn-primary btn-block"
        :class="{ 'btn-disabled': loading }"
        @click="handleLogin"
      >
        {{ loading ? '登录中...' : '登录' }}
      </button>

      <p class="auth-switch">
        还没有账号？
        <router-link to="/register">立即注册</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/store/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const email = ref('')
const password = ref('')
const errorMsg = ref('')
const loading = ref(false)

async function handleLogin() {
  errorMsg.value = ''

  if (!email.value || !password.value) {
    errorMsg.value = '请填写邮箱和密码'
    return
  }

  loading.value = true
  const result = await userStore.login(email.value, password.value)

  if (result.success) {
    const redirect = route.query.redirect || '/swipe'
    router.push(redirect)
  } else {
    errorMsg.value = result.error || '登录失败，请检查邮箱和密码'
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
  margin-bottom: 32px;
}

.auth-logo {
  font-size: 64px;
  display: block;
  margin-bottom: 8px;
}

.auth-title {
  font-size: 28px;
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
  padding: 28px 24px;
}

.auth-form-title {
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 20px;
  text-align: center;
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
</style>
