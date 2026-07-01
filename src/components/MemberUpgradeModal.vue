<template>
  <div v-if="show" class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content member-modal">
      <!-- 关闭按钮 -->
      <button class="close-btn" @click="$emit('close')">✕</button>

      <!-- 标题 -->
      <div class="modal-header">
        <span class="modal-icon">{{ icon }}</span>
        <h2 class="modal-title">{{ title }}</h2>
        <p class="modal-desc">{{ description }}</p>
      </div>

      <!-- 核心卖点 -->
      <div class="modal-highlight">
        <span class="highlight-star">⭐</span>
        <span>{{ highlightText }}</span>
      </div>

      <!-- 快速套餐选择 -->
      <div class="quick-plans">
        <div
          v-for="plan in memberPlans.slice(0, 2)"
          :key="plan.id"
          class="quick-plan-card"
          @click="$emit('selectPlan', plan.id)"
        >
          <span class="plan-name">{{ plan.name }}</span>
          <span class="plan-price">¥{{ plan.price }}</span>
        </div>
      </div>

      <!-- 查看全部套餐 -->
      <button class="btn btn-primary btn-block" @click="$emit('viewAllPlans')">
        查看全部会员套餐
      </button>

      <!-- 稍后再说 -->
      <button class="btn-later" @click="$emit('close')">
        再看看
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { MEMBER_PLANS, MEMBER_UPSELL_TEXTS } from '@/utils/textTemplates'

const props = defineProps({
  show: { type: Boolean, default: false },
  type: { type: String, default: 'visitor' } // visitor | swipe | message
})

defineEmits(['close', 'selectPlan', 'viewAllPlans'])

const icon = computed(() => {
  const icons = { visitor: '🔍', swipe: '💕', message: '💬' }
  return icons[props.type] || '✨'
})

const title = computed(() => {
  const titles = {
    visitor: MEMBER_UPSELL_TEXTS.visitor_title,
    swipe: MEMBER_UPSELL_TEXTS.swipe_title,
    message: MEMBER_UPSELL_TEXTS.message_title
  }
  return titles[props.type] || MEMBER_UPSELL_TEXTS.general_title
})

const description = computed(() => {
  const descs = {
    visitor: MEMBER_UPSELL_TEXTS.visitor_desc2,
    swipe: MEMBER_UPSELL_TEXTS.swipe_desc,
    message: MEMBER_UPSELL_TEXTS.message_desc
  }
  return descs[props.type] || MEMBER_UPSELL_TEXTS.general_desc
})

const highlightText = computed(() => {
  if (props.type === 'visitor') return '开通会员，立即查看谁偷偷浏览了你的主页 ❤️'
  if (props.type === 'swipe') return '无限滑动，查看所有喜欢你的人'
  return '私信无限制，和心仪的宠友畅聊'
})

const memberPlans = MEMBER_PLANS
</script>

<style scoped>
.member-modal {
  position: relative;
  text-align: center;
  padding: 32px 24px 24px;
}

.close-btn {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--color-text-lighter);
  background: var(--color-bg);
}

.modal-header {
  margin-bottom: 20px;
}

.modal-icon {
  font-size: 48px;
  display: block;
  margin-bottom: 12px;
}

.modal-title {
  font-size: 22px;
  font-weight: 800;
  margin-bottom: 8px;
}

.modal-desc {
  font-size: 14px;
  color: var(--color-text-light);
  line-height: 1.5;
}

.modal-highlight {
  background: linear-gradient(135deg, #FFF5E6, #FFE0B2);
  border-radius: var(--radius-md);
  padding: 12px 16px;
  margin-bottom: 20px;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-primary-dark);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.highlight-star {
  font-size: 20px;
}

.quick-plans {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 16px;
}

.quick-plan-card {
  background: var(--color-bg-warm);
  border-radius: var(--radius-md);
  padding: 16px 12px;
  cursor: pointer;
  transition: all 0.2s;
  border: 2px solid transparent;
}

.quick-plan-card:hover {
  border-color: var(--color-primary);
}

.plan-name {
  display: block;
  font-size: 16px;
  font-weight: 700;
  margin-bottom: 4px;
}

.plan-price {
  display: block;
  font-size: 24px;
  font-weight: 800;
  color: var(--color-primary-dark);
}

.btn-later {
  margin-top: 12px;
  font-size: 14px;
  color: var(--color-text-lighter);
  padding: 8px 16px;
}
</style>
