import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  supabase, getSession,
  signIn, signUp, signOut,
  getUserProfileByAuth, createUserProfile,
  checkMemberStatus
} from '@/lib/supabase'

export const useUserStore = defineStore('user', () => {
  // ─── 状态 ───
  const user = ref(null)           // auth 用户
  const profile = ref(null)        // user_profiles 记录
  const memberStatus = ref(null)   // 会员状态
  const initialized = ref(false)
  const loading = ref(false)

  // ─── 计算属性 ───
  const isLoggedIn = computed(() => !!user.value)
  const isAdmin = computed(() => profile.value?.is_admin === true)
  const isMember = computed(() => {
    if (!memberStatus.value) return false
    if (!memberStatus.value.isMember) return false
    // lifetime 永久有效
    if (memberStatus.value.plan?.plan_type === 'lifetime') return true
    // 检查有效期
    const until = memberStatus.value.plan?.valid_until
    if (!until) return false
    return new Date(until) > new Date()
  })
  const profileId = computed(() => profile.value?.id || null)

  // ─── 初始化 ───
  async function init() {
    if (initialized.value) return
    loading.value = true
    try {
      const session = await getSession()
      if (session?.user) {
        user.value = session.user
        localStorage.setItem('maoban_logged_in', '1')
        const { data: prof } = await getUserProfileByAuth(session.user.id)
        if (prof) {
          profile.value = prof
          // 检查会员状态
          const member = await checkMemberStatus(prof.id)
          memberStatus.value = member
        }
      }
    } catch (e) {
      console.error('初始化用户状态失败:', e)
    } finally {
      initialized.value = true
      loading.value = false
    }
  }

  // ─── 登录 ───
  async function login(email, password) {
    loading.value = true
    try {
      const { data, error } = await signIn(email, password)
      if (error) return { success: false, error: error.message }

      user.value = data.user
      const { data: prof } = await getUserProfileByAuth(data.user.id)
      if (prof) {
        profile.value = prof
        const member = await checkMemberStatus(prof.id)
        memberStatus.value = member
      }
      localStorage.setItem('maoban_logged_in', '1')
      return { success: true, error: null }
    } catch (e) {
      return { success: false, error: e.message }
    } finally {
      loading.value = false
    }
  }

  // ─── 注册 ───
  async function register(email, password, nickname) {
    loading.value = true
    try {
      // 第1步：注册（自动登录，因为确认邮箱已关闭）
      const { data, error } = await signUp(email, password)
      if (error) return { success: false, error: error.message }

      // 第2步：等待会话建立
      let session = await getSession()
      if (!session) {
        // 如果 signUp 没自动登录，手动登录
        const { error: signInErr } = await signIn(email, password)
        if (signInErr) return { success: false, error: signInErr.message }
        session = await getSession()
      }

      if (!session) return { success: false, error: '登录失败，请重试' }

      // 第3步：用 session 中的 user id 创建档案
      const authId = session.user.id
      const { error: profError } = await createUserProfile(
        authId, email, nickname
      )
      if (profError) return { success: false, error: profError.message }

      user.value = session.user
      const { data: prof } = await getUserProfileByAuth(authId)
      if (prof) profile.value = prof
      localStorage.setItem('maoban_logged_in', '1')
      return { success: true, error: null }
    } catch (e) {
      return { success: false, error: e.message }
    } finally {
      loading.value = false
    }
  }

  // ─── 退出 ───
  async function logout() {
    await signOut()
    user.value = null
    profile.value = null
    memberStatus.value = null
    localStorage.removeItem('maoban_logged_in')
  }

  // ─── 更新本地档案 ───
  function updateProfile(data) {
    profile.value = { ...profile.value, ...data }
  }

  // ─── 刷新会员状态 ───
  async function refreshMember() {
    if (!profile.value?.id) return
    const member = await checkMemberStatus(profile.value.id)
    memberStatus.value = member
  }

  return {
    user, profile, memberStatus, initialized, loading,
    isLoggedIn, isAdmin, isMember, profileId,
    init, login, register, logout, updateProfile, refreshMember
  }
})
