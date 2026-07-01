<template>
  <div class="visitor-panel">
    <!-- 标题区域 -->
    <div class="vp-header">
      <h3>👀 谁看过我</h3>
      <span class="vp-badge" v-if="!isMember">免费</span>
    </div>

    <!-- 加载中 -->
    <div v-if="loading" class="loading-spinner">
      <div class="spinner"></div>
    </div>

    <!-- ===== 免费用户视图：仅显示数字统计 ===== -->
    <div v-else-if="!isMember" class="vp-free">
      <div class="vp-stats-grid">
        <div class="vp-stat-card">
          <span class="stat-number">{{ summary?.today_count || 0 }}</span>
          <span class="stat-label">今日访客</span>
        </div>
        <div class="vp-stat-card">
          <span class="stat-number">{{ summary?.total_visits || 0 }}</span>
          <span class="stat-label">累计访问</span>
        </div>
        <div class="vp-stat-card">
          <span class="stat-number">{{ summary?.total_unique || 0 }}</span>
          <span class="stat-label">不同访客</span>
        </div>
        <div class="vp-stat-card">
          <span class="stat-number">{{ summary?.male_count || 0 }}</span>
          <span class="stat-label">异性访客</span>
        </div>
      </div>

      <!-- 模糊提示吊胃口 -->
      <div class="vp-hints">
        <div class="vp-hint-item" v-if="summary?.opposite_hint">
          <span class="hint-icon">💕</span>
          <span>有 {{ (summary?.male_count || 0) + (summary?.female_count || 0) }} 位异性近期浏览过你的主页</span>
        </div>
        <div class="vp-hint-item" v-if="(summary?.total_unique || 0) >= 3">
          <span class="hint-icon">🔥</span>
          <span>你的主页最近很受欢迎，已有 {{ summary?.total_unique }} 人来看过</span>
        </div>
        <div class="vp-hint-item" v-if="(summary?.today_count || 0) > 0">
          <span class="hint-icon">⭐</span>
          <span>今天有 {{ summary?.today_count }} 次访问，猜猜是谁？</span>
        </div>
      </div>

      <!-- 引导开通会员弹窗 -->
      <div class="vp-upsell">
        <p class="upsell-text">🔒 开通会员，立即查看全部访客详情</p>
        <button class="btn btn-primary btn-block" @click="$emit('openMember')">
          查看谁看过我 →
        </button>
      </div>
    </div>

    <!-- ===== 会员视图：完整访客列表 ===== -->
    <div v-else class="vp-member">
      <div class="vp-stats-row">
        <span>共计 <strong>{{ visitors.length }}</strong> 位访客，<strong>{{ totalVisits }}</strong> 次访问</span>
      </div>

      <!-- 高频访客（置顶标红） -->
      <div v-if="frequentVisitors.length" class="vp-section">
        <h4 class="vp-section-title">🔥 高频访客 <span class="badge badge-hot">多次访问</span></h4>
        <div class="vp-list">
          <div
            v-for="v in frequentVisitors"
            :key="v.id"
            class="vp-visitor-card frequent"
            @click="$emit('viewProfile', v.visitor?.id)"
          >
            <div class="visitor-avatar">
              <img :src="v.visitor?.avatar_url || '/default-avatar.svg'" :alt="v.visitor?.nickname" />
              <span class="visit-count">{{ v.visit_count }}次</span>
            </div>
            <div class="visitor-info">
              <span class="visitor-name">{{ v.visitor?.nickname || '匿名' }}</span>
              <span class="visitor-detail">{{ v.visitor?.city || '' }} · {{ v.visitor?.gender === 'male' ? '♂' : v.visitor?.gender === 'female' ? '♀' : '' }}</span>
              <span class="visitor-time" v-if="v.last_visit">上次访问：{{ formatTime(v.last_visit) }}</span>
            </div>
            <div class="visitor-pet" v-if="v.visitor?.pet_profiles?.length">
              <span class="pet-icon">{{ v.visitor.pet_profiles[0]?.species === 'dog' ? '🐕' : '🐱' }}</span>
              <span>{{ v.visitor.pet_profiles[0]?.breed }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 全部访客 -->
      <div class="vp-section">
        <h4 class="vp-section-title">全部访客</h4>
        <div class="vp-list">
          <div
            v-for="v in normalVisitors"
            :key="v.id"
            class="vp-visitor-card"
            @click="$emit('viewProfile', v.visitor?.id)"
          >
            <div class="visitor-avatar">
              <img :src="v.visitor?.avatar_url || '/default-avatar.svg'" :alt="v.visitor?.nickname" />
              <span class="visit-count">{{ v.visit_count }}次</span>
            </div>
            <div class="visitor-info">
              <span class="visitor-name">{{ v.visitor?.nickname || '匿名' }}</span>
              <span class="visitor-detail">{{ v.visitor?.city || '' }} · {{ v.visitor?.gender === 'male' ? '♂' : v.visitor?.gender === 'female' ? '♀' : '' }}</span>
              <span class="visitor-time" v-if="v.last_visit">来访：{{ formatTime(v.last_visit) }}</span>
            </div>
            <div class="visitor-pet" v-if="v.visitor?.pet_profiles?.length">
              <span class="pet-icon">{{ v.visitor.pet_profiles[0]?.species === 'dog' ? '🐕' : '🐱' }}</span>
              <span>{{ v.visitor.pet_profiles[0]?.breed }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 无访客 -->
      <div v-if="!visitors.length" class="empty-state">
        <div class="icon">🔍</div>
        <h3>暂无访客记录</h3>
        <p>完善你的资料和宠物档案，吸引更多人来看你的主页吧！</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useUserStore } from '@/store/user'
import { getVisitorSummary, getVisitorDetails } from '@/lib/supabase'
import { canViewVisitors } from '@/utils/permissions'

const props = defineProps({
  userId: { type: String, required: true }
})

defineEmits(['openMember', 'viewProfile'])

const userStore = useUserStore()
const loading = ref(false)
const summary = ref(null)
const visitors = ref([])

const isMember = computed(() => userStore.isMember)
const totalVisits = computed(() => visitors.value.reduce((s, v) => s + v.visit_count, 0))

// 高频访客（≥3次）
const frequentVisitors = computed(() =>
  visitors.value.filter(v => v.visit_count >= 3)
)

// 普通访客
const normalVisitors = computed(() =>
  visitors.value.filter(v => v.visit_count < 3)
)

onMounted(async () => {
  loading.value = true
  try {
    const { summary: s } = await getVisitorSummary(props.userId)
    summary.value = s

    const perm = canViewVisitors(userStore)
    if (perm.detail) {
      const { data } = await getVisitorDetails(props.userId)
      if (data) visitors.value = data
    }
  } catch (e) {
    console.error('加载访客数据失败:', e)
  } finally {
    loading.value = false
  }
})

function formatTime(iso) {
  const d = new Date(iso)
  const now = new Date()
  const diff = now - d
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}
</script>

<style scoped>
.visitor-panel {
  padding: 0 16px;
}

.vp-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}

.vp-header h3 {
  font-size: 18px;
}

.vp-badge {
  background: var(--color-primary-light);
  color: var(--color-primary-dark);
  padding: 2px 8px;
  border-radius: var(--radius-sm);
  font-size: 11px;
  font-weight: 600;
}

/* 统计网格 */
.vp-stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 20px;
}

.vp-stat-card {
  background: var(--color-bg-warm);
  border-radius: var(--radius-md);
  padding: 16px;
  text-align: center;
}

.stat-number {
  display: block;
  font-size: 28px;
  font-weight: 800;
  color: var(--color-primary-dark);
}

.stat-label {
  font-size: 13px;
  color: var(--color-text-lighter);
}

/* 模糊提示 */
.vp-hints {
  margin-bottom: 20px;
}

.vp-hint-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: #FFF8E1;
  border-radius: var(--radius-sm);
  margin-bottom: 8px;
  font-size: 13px;
  color: var(--color-text-light);
}

.hint-icon {
  font-size: 18px;
}

/* 引导弹窗 */
.vp-upsell {
  background: linear-gradient(135deg, #FFF5E6, #FFE0B2);
  border-radius: var(--radius-md);
  padding: 20px;
  text-align: center;
  border: 2px dashed var(--color-primary);
}

.upsell-text {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-primary-dark);
  margin-bottom: 12px;
}

/* 会员视图 */
.vp-stats-row {
  font-size: 14px;
  color: var(--color-text-light);
  margin-bottom: 16px;
}

.vp-section {
  margin-bottom: 20px;
}

.vp-section-title {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.vp-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.vp-visitor-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--color-bg-card);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: all 0.2s;
}

.vp-visitor-card:active {
  transform: scale(0.98);
}

.vp-visitor-card.frequent {
  background: #FFF0F0;
  border: 1px solid #FFCDD2;
}

.visitor-avatar {
  position: relative;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
}

.visitor-avatar img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  background: var(--color-bg-warm);
}

.visit-count {
  position: absolute;
  bottom: -4px;
  right: -4px;
  background: var(--color-primary);
  color: white;
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 10px;
  border: 2px solid white;
}

.visitor-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.visitor-name {
  font-size: 15px;
  font-weight: 600;
}

.visitor-detail {
  font-size: 12px;
  color: var(--color-text-lighter);
}

.visitor-time {
  font-size: 11px;
  color: var(--color-text-lighter);
}

.visitor-pet {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--color-text-light);
  background: var(--color-bg-warm);
  padding: 4px 10px;
  border-radius: var(--radius-sm);
}

.pet-icon {
  font-size: 16px;
}
</style>
