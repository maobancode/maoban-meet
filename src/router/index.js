import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/swipe'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { guest: true }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/Register.vue'),
    meta: { guest: true }
  },
  {
    path: '/swipe',
    name: 'SwipeMatch',
    component: () => import('@/views/SwipeMatch.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/views/Profile.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/profile/:id',
    name: 'UserProfile',
    component: () => import('@/views/UserProfile.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/pet-posts',
    name: 'PetPosts',
    component: () => import('@/views/PetPosts.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/walks',
    name: 'WalkActivities',
    component: () => import('@/views/WalkActivities.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/membership',
    name: 'Membership',
    component: () => import('@/views/Membership.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/messages',
    name: 'Messages',
    component: () => import('@/views/Messages.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/messages/:matchId',
    name: 'Chat',
    component: () => import('@/views/Chat.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/admin',
    name: 'Admin',
    component: () => import('@/views/Admin.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

// 路由守卫
router.beforeEach(async (to, from, next) => {
  const { useUserStore } = await import('@/store/user')
  const userStore = useUserStore()

  // 初始化用户状态
  if (!userStore.initialized) {
    await userStore.init()
  }

  const isAuth = userStore.isLoggedIn
  const isAdmin = userStore.isAdmin

  // 已登录用户访问登录/注册页 → 跳首页
  if (to.meta.guest && isAuth) {
    return next('/swipe')
  }

  // 需要登录的页面 → 未登录跳登录
  if (to.meta.requiresAuth && !isAuth) {
    return next({ path: '/login', query: { redirect: to.fullPath } })
  }

  // 需要管理员 → 非管理员跳首页
  if (to.meta.requiresAdmin && !isAdmin) {
    return next('/swipe')
  }

  next()
})

export default router
