<template>
  <div class="membership-page">
    <div class="page-header">
      <h1>🌟 会员中心</h1>
    </div>

    <!-- 当前会员状态 -->
    <div v-if="userStore.isMember" class="current-status card">
      <div class="status-icon">👑</div>
      <div class="status-info">
        <h3>你是尊贵会员</h3>
        <p v-if="currentPlan?.plan_type === 'lifetime'">🌟 永久会员 · 所有特权已解锁</p>
        <p v-else-if="currentPlan?.valid_until">
          有效期至：{{ formatDate(currentPlan.valid_until) }}
          <span v-if="daysLeft > 0">（剩余 {{ daysLeft }} 天）</span>
          <span v-else class="expired">（已过期）</span>
        </p>
      </div>
    </div>

    <!-- 权益对比表格 -->
    <div class="feature-comparison card">
      <h3 class="section-title">📊 权益对比</h3>
      <table class="feature-table">
        <thead>
          <tr>
            <th>功能</th>
            <th>免费用户</th>
            <th>会员</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>左右滑动匹配</td>
            <td>每日10次</td>
            <td><span class="check">✓</span> 无限</td>
          </tr>
          <tr class="highlight-row">
            <td><strong>查看全部访客 ⭐</strong></td>
            <td>仅数字统计</td>
            <td><span class="check">✓</span> <strong>完整名单</strong></td>
          </tr>
          <tr>
            <td>高清原图</td>
            <td>模糊</td>
            <td><span class="check">✓</span> 原图</td>
          </tr>
          <tr>
            <td>查看喜欢我的人</td>
            <td>模糊提示</td>
            <td><span class="check">✓</span> 完整列表</td>
          </tr>
          <tr>
            <td>私信发送</td>
            <td>每日3条</td>
            <td><span class="check">✓</span> 无限</td>
          </tr>
          <tr>
            <td>发布相亲帖</td>
            <td>每日1条</td>
            <td><span class="check">✓</span> 无限+置顶</td>
          </tr>
          <tr>
            <td>匹配筛选</td>
            <td>❌</td>
            <td><span class="check">✓</span> 多重筛选</td>
          </tr>
          <tr>
            <td>高频访客标记</td>
            <td>❌</td>
            <td><span class="check">✓</span> 标红置顶</td>
          </tr>
          <tr>
            <td>文案模板库</td>
            <td>基础</td>
            <td><span class="check">✓</span> 全部</td>
          </tr>
          <tr>
            <td>导出档案</td>
            <td>❌</td>
            <td><span class="check">✓</span> 支持</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 套餐选择 -->
    <div class="plans-section">
      <h3 class="section-title">💎 选择套餐</h3>
      <div class="plans-grid">
        <div
          v-for="plan in plans"
          :key="plan.id"
          class="plan-card"
          :class="{ highlighted: plan.highlighted }"
          @click="selectPlan(plan)"
        >
          <div class="plan-header" :style="{ background: plan.color }">
            <h4 class="plan-name">{{ plan.name }}</h4>
            <div class="plan-price">
              <span class="price-symbol">¥</span>
              <span class="price-num">{{ plan.price }}</span>
            </div>
            <p class="plan-duration">{{ plan.duration }}</p>
          </div>
          <div class="plan-body">
            <ul class="plan-features">
              <li v-for="f in plan.features" :key="f">{{ f }}</li>
            </ul>
            <button
              class="btn btn-primary btn-block"
              :class="{ 'btn-disabled': loadingPlan === plan.id }"
              @click.stop="selectPlan(plan)"
            >
              {{ loadingPlan === plan.id ? '处理中...' : '立即开通' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 支付弹窗 -->
    <div v-if="showPayModal" class="modal-overlay" @click.self="showPayModal = false">
      <div class="modal-content pay-modal">
        <h3>确认开通 {{ selectedPlan?.name }}</h3>
        <div class="pay-amount">
          <span class="pay-price">¥{{ selectedPlan?.price }}</span>
        </div>
        <p class="pay-hint">请扫描下方二维码完成支付</p>
        <div class="pay-qr-placeholder">
          <div class="qr-box">💳</div>
          <p>微信 / 支付宝</p>
        </div>
        <p class="pay-note">支付后系统自动激活会员，如未到账请联系客服</p>
        <div class="pay-actions">
          <button class="btn btn-primary" @click="confirmPay">✅ 我已支付</button>
          <button class="btn btn-outline" @click="showPayModal = false">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { checkMemberStatus, createMemberOrder } from '@/lib/supabase'
import { MEMBER_PLANS } from '@/utils/textTemplates'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const plans = MEMBER_PLANS
const selectedPlan = ref(null)
const showPayModal = ref(false)
const loadingPlan = ref('')
const currentPlan = ref(null)

const daysLeft = computed(() => {
  if (!currentPlan.value?.valid_until) return 0
  return Math.ceil((new Date(currentPlan.value.valid_until) - new Date()) / 86400000)
})

onMounted(async () => {
  // 检查是否有来自其他页面的套餐参数
  if (route.query.plan) {
    const p = plans.find(x => x.id === route.query.plan)
    if (p) {
      selectedPlan.value = p
      showPayModal.value = true
    }
  }

  if (userStore.isMember) {
    const member = await checkMemberStatus(userStore.profileId)
    currentPlan.value = member.plan
  }
})

function selectPlan(plan) {
  if (!userStore.isLoggedIn) {
    router.push('/login')
    return
  }
  selectedPlan.value = plan
  showPayModal.value = true
}

async function confirmPay() {
  if (!selectedPlan.value) return
  loadingPlan.value = selectedPlan.value.id

  // 创建订单记录
  const { error } = await createMemberOrder(
    userStore.profileId,
    selectedPlan.value.id,
    selectedPlan.value.price
  )

  if (!error) {
    await userStore.refreshMember()
    showPayModal.value = false
    alert('🎉 开通成功！现在享受全部会员特权吧！')
    router.push('/profile')
  } else {
    alert('开通失败: ' + (error.message || '请重试'))
  }
  loadingPlan.value = ''
}

function formatDate(iso) {
  if (!iso) return '永久'
  const d = new Date(iso)
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`
}
</script>

<style scoped>
.membership-page {
  padding-bottom: 32px;
}

.page-header {
  padding: 16px;
}

.page-header h1 {
  font-size: 22px;
}

/* 当前状态 */
.current-status {
  margin: 0 16px 16px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.status-icon {
  font-size: 40px;
}

.status-info h3 {
  font-size: 16px;
  font-weight: 700;
}

.status-info p {
  font-size: 13px;
  color: var(--color-text-light);
}

.expired {
  color: var(--color-danger);
}

/* 权益对比 */
.feature-comparison {
  margin: 0 16px 16px;
}

.feature-comparison .section-title {
  padding: 0;
  margin-bottom: 12px;
}

/* 套餐 */
.plans-section {
  padding: 0 16px;
}

.plans-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.plan-card {
  background: white;
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  transition: transform 0.2s;
}

.plan-card:active {
  transform: scale(0.98);
}

.plan-card.highlighted {
  border: 3px solid var(--color-primary);
  box-shadow: 0 6px 24px rgba(245, 166, 35, 0.25);
}

.plan-header {
  padding: 20px;
  text-align: center;
  color: white;
}

.plan-name {
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 8px;
}

.plan-price {
  margin-bottom: 4px;
}

.price-symbol {
  font-size: 18px;
  font-weight: 600;
  vertical-align: top;
}

.price-num {
  font-size: 40px;
  font-weight: 800;
  line-height: 1;
}

.plan-duration {
  font-size: 14px;
  opacity: 0.9;
}

.plan-body {
  padding: 16px 20px 20px;
}

.plan-features {
  list-style: none;
  padding: 0;
  margin-bottom: 16px;
}

.plan-features li {
  padding: 6px 0;
  font-size: 14px;
  color: var(--color-text);
  border-bottom: 1px solid var(--color-border);
}

.plan-features li:last-child {
  border-bottom: none;
}

/* 支付弹窗 */
.pay-modal {
  text-align: center;
  padding: 32px 24px;
}

.pay-modal h3 {
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 16px;
}

.pay-amount {
  margin-bottom: 16px;
}

.pay-price {
  font-size: 48px;
  font-weight: 800;
  color: var(--color-primary-dark);
}

.pay-hint {
  font-size: 14px;
  color: var(--color-text-light);
  margin-bottom: 16px;
}

.pay-qr-placeholder {
  width: 180px;
  height: 180px;
  margin: 0 auto 16px;
  background: var(--color-bg-warm);
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 2px dashed var(--color-border);
}

.qr-box {
  font-size: 48px;
  margin-bottom: 8px;
}

.pay-note {
  font-size: 12px;
  color: var(--color-text-lighter);
  margin-bottom: 20px;
}

.pay-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}
</style>
