<template>
  <div id="maoban-app" class="app-container">
    <!-- 顶部导航栏（除登录/注册外显示） -->
    <NavBar v-if="!isAuthPage" />

    <!-- 主路由内容 -->
    <main :class="{ 'has-nav': !isAuthPage, 'auth-page': isAuthPage }">
      <RouterView />
    </main>

    <!-- 底部导航栏（非登录/注册页显示） -->
    <BottomNav v-if="!isAuthPage" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import NavBar from '@/components/NavBar.vue'
import BottomNav from '@/components/BottomNav.vue'

const route = useRoute()

const AUTH_PATHS = ['/login', '/register']
const isAuthPage = computed(() => AUTH_PATHS.includes(route.path))
</script>
