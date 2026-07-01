<template>
  <div class="swipe-page">
    <div class="page-header">
      <h1>💕 心动匹配</h1>
      <div class="header-right">
        <span v-if="!userStore.isMember" class="swipe-limit">今日 {{ swipeCount }}/{{ FREE_SWIPE_LIMIT }}</span>
        <span v-else class="member-badge">✨ 会员无限</span>
      </div>
    </div>

    <!-- 加载中 -->
    <div v-if="loading" class="loading-spinner">
      <div class="spinner"></div>
    </div>

    <!-- 卡片区域 -->
    <div v-else class="swipe-area">
      <!-- 今日额度用完提示 -->
      <div v-if="!userStore.isMember && swipeCount >= FREE_SWIPE_LIMIT" class="empty-state">
        <div class="icon">⏰</div>
        <h3>今日额度已用完</h3>
        <p>开通会员可无限次滑动匹配</p>
        <button class="btn btn-primary" @click="showMemberModal = true">
          开通会员无限滑 →
        </button>
      </div>

      <!-- 没有更多推荐 -->
      <div v-else-if="!currentUser" class="empty-state">
        <div class="icon">🐾</div>
        <h3>暂无更多推荐</h3>
        <p>完善你的资料和宠物档案，我们会推荐更多合适的宠友给你</p>
        <button class="btn btn-outline" @click="loadRecommendations">
          刷新推荐
        </button>
      </div>

      <!-- 滑动卡片 -->
      <template v-else>
        <div class="card-wrapper" :key="currentUser.id">
          <SwipeCard
            :user="currentUser"
            :pet="currentPet"
            :blurred="!userStore.isMember"
            @like="handleLike"
            @pass="handlePass"
            @viewProfile="viewProfile"
          />
        </div>
      </template>
    </div>

    <!-- 匹配成功弹窗 -->
    <div v-if="showMatchModal" class="modal-overlay" @click.self="showMatchModal = false">
      <div class="modal-content match-modal">
        <div class="match-icon">💞</div>
        <h2 class="match-title">匹配成功！</h2>
        <p class="match-desc">你已和对方互相心动，快去打个招呼吧！</p>
        <button class="btn btn-primary btn-block" @click="goChat">
          发消息给 TA
        </button>
        <button class="btn-later" @click="showMatchModal = false">
          继续滑动
        </button>
      </div>
    </div>

    <!-- 会员引导弹窗 -->
    <MemberUpgradeModal
      :show="showMemberModal"
      type="swipe"
      @close="showMemberModal = false"
      @selectPlan="selectPlan"
      @viewAllPlans="goMembership"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import {
  getRecommendUsers, recordSwipe, checkMutualMatch,
  createMatch, getTodaySwipeCount, recordVisit
} from '@/lib/supabase'
import { FREE_SWIPE_LIMIT } from '@/utils/permissions'
import SwipeCard from '@/components/SwipeCard.vue'
import MemberUpgradeModal from '@/components/MemberUpgradeModal.vue'

const router = useRouter()
const userStore = useUserStore()

const loading = ref(true)
const users = ref([])
const currentIndex = ref(0)
const swipeCount = ref(0)
const showMatchModal = ref(false)
const showMemberModal = ref(false)
const lastMatchedUserId = ref(null)

const currentUser = computed(() => users.value[currentIndex.value] || null)
const currentPet = computed(() => {
  if (!currentUser.value?.pet_profiles?.length) return null
  return currentUser.value.pet_profiles[0]
})

onMounted(async () => {
  await loadRecommendations()
  await loadSwipeCount()
})

async function loadRecommendations() {
  loading.value = true
  try {
    const { data } = await getRecommendUsers(userStore.profileId)
    users.value = data || []
    currentIndex.value = 0
  } catch (e) {
    console.error('获取推荐失败:', e)
  } finally {
    loading.value = false
  }
}

async function loadSwipeCount() {
  if (userStore.isMember) return
  const { count } = await getTodaySwipeCount(userStore.profileId)
  swipeCount.value = count || 0
}

async function handleLike(userId) {
  if (!userId) return

  // 先记录访客（右滑 = 访问对方主页）
  await recordVisit(userId, userStore.profileId)

  // 记录滑动
  const { error } = await recordSwipe(userStore.profileId, userId, 'like')
  if (error) {
    console.error('记录滑动失败:', error)
    return
  }

  swipeCount.value++

  // 检查是否双向匹配
  const { isMutual } = await checkMutualMatch(userStore.profileId, userId)
  if (isMutual) {
    await createMatch(userStore.profileId, userId)
    lastMatchedUserId.value = userId
    showMatchModal.value = true
  }

  nextCard()
}

async function handlePass(userId) {
  if (!userId) return
  await recordSwipe(userStore.profileId, userId, 'pass')
  swipeCount.value++
  nextCard()
}

function nextCard() {
  if (currentIndex.value < users.value.length - 1) {
    currentIndex.value++
  } else {
    users.value = []
    currentIndex.value = 0
    loadRecommendations()
  }
}

function viewProfile(userId) {
  if (userId) {
    recordVisit(userId, userStore.profileId)
    router.push(`/profile/${userId}`)
  }
}

function goChat() {
  showMatchModal.value = false
  router.push('/messages')
}

function selectPlan(planId) {
  router.push(`/membership?plan=${planId}`)
}

function goMembership() {
  showMemberModal.value = false
  router.push('/membership')
}
</script>

<style scoped>
.swipe-page {
  padding-bottom: 16px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
}

.page-header h1 {
  font-size: 22px;
  font-weight: 700;
}

.header-right {
  display: flex;
  align-items: center;
}

.swipe-limit {
  font-size: 13px;
  color: var(--color-text-lighter);
  background: var(--color-bg-card);
  padding: 4px 12px;
  border-radius: var(--radius-sm);
}

.swipe-area {
  padding: 0 16px;
  min-height: 500px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.card-wrapper {
  width: 100%;
  animation: fadeIn 0.3s ease;
}

/* 匹配成功弹窗 */
.match-modal {
  text-align: center;
  padding: 40px 24px;
}

.match-icon {
  font-size: 72px;
  margin-bottom: 16px;
  animation: likeBurst 0.5s ease;
}

.match-title {
  font-size: 24px;
  font-weight: 800;
  color: var(--color-like);
  margin-bottom: 8px;
}

.match-desc {
  font-size: 14px;
  color: var(--color-text-light);
  margin-bottom: 24px;
}

.btn-later {
  margin-top: 12px;
  font-size: 14px;
  color: var(--color-text-lighter);
  padding: 8px 16px;
}
</style>
