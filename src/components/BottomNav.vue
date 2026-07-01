<template>
  <nav class="bottom-nav">
    <router-link
      v-for="item in navItems"
      :key="item.path"
      :to="item.path"
      class="nav-item"
      :class="{ active: isActive(item.path) }"
    >
      <span class="nav-icon">{{ item.icon }}</span>
      <span class="nav-label">{{ item.label }}</span>
    </router-link>
  </nav>
</template>

<script setup>
import { useRoute } from 'vue-router'

const route = useRoute()

const navItems = [
  { path: '/swipe', icon: '💕', label: '匹配' },
  { path: '/pet-posts', icon: '📋', label: '相亲' },
  { path: '/walks', icon: '🐕', label: '遛宠' },
  { path: '/messages', icon: '💬', label: '消息' },
  { path: '/profile', icon: '👤', label: '我的' }
]

function isActive(path) {
  if (path === '/profile') {
    return route.path === '/profile' || route.path.startsWith('/profile/')
  }
  if (path === '/messages') {
    return route.path === '/messages' || route.path.startsWith('/messages/')
  }
  return route.path === path
}
</script>

<style scoped>
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: white;
  border-top: 1px solid var(--color-border);
  display: flex;
  max-width: 480px;
  margin: 0 auto;
  padding-bottom: var(--safe-bottom);
}

.nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 6px 0;
  color: var(--color-text-lighter);
  text-decoration: none;
  transition: color 0.2s;
  min-height: var(--bottom-nav-height);
}

.nav-item.active {
  color: var(--color-primary);
}

.nav-icon {
  font-size: 22px;
  line-height: 1;
  margin-bottom: 2px;
}

.nav-label {
  font-size: 11px;
  font-weight: 500;
}
</style>
