<template>
  <header class="navbar">
    <div class="navbar-inner">
      <button class="navbar-back" v-if="showBack" @click="goBack">
        <span class="icon">‹</span>
      </button>
      <div class="navbar-title">
        <span class="logo">🐾 毛伴相遇</span>
      </div>
      <div class="navbar-actions">
        <button class="navbar-btn" @click="goMember" v-if="!userStore.isMember">
          <span class="badge badge-hot">VIP</span>
        </button>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const BACK_PATHS = ['/profile', '/messages', '/messages/:matchId', '/chat', '/admin']
const showBack = computed(() => {
  // 查看他人主页时显示返回
  return route.path.startsWith('/profile/') && route.path !== '/profile'
})

function goBack() {
  router.back()
}

function goMember() {
  router.push('/membership')
}
</script>

<style scoped>
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: var(--color-bg);
  border-bottom: 1px solid var(--color-border);
  max-width: 480px;
  margin: 0 auto;
}

.navbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--nav-height);
  padding: 0 16px;
}

.navbar-title {
  display: flex;
  align-items: center;
}

.logo {
  font-size: 18px;
  font-weight: 800;
  color: var(--color-primary-dark);
}

.navbar-back {
  font-size: 28px;
  color: var(--color-text);
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.navbar-btn {
  padding: 4px 8px;
}
</style>
