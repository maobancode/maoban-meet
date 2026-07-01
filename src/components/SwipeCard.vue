<template>
  <div
    class="swipe-card"
    :class="{ blur: blurred, dragging: isDragging }"
    :style="cardStyle"
    @touchstart="onTouchStart"
    @touchmove="onTouchMove"
    @touchend="onTouchEnd"
    @mousedown="onMouseDown"
    @mousemove="onMouseMove"
    @mouseup="onMouseUp"
    @mouseleave="onMouseUp"
  >
    <!-- 照片区域 -->
    <div class="card-photo-area">
      <div
        v-for="(photo, idx) in displayPhotos"
        :key="idx"
        class="card-photo"
        :class="{ active: idx === currentPhotoIdx }"
      >
        <img :src="photo" :alt="user?.nickname || '用户'" />
      </div>

      <!-- 照片导航点 -->
      <div class="photo-dots" v-if="displayPhotos.length > 1">
        <span
          v-for="(_, idx) in displayPhotos"
          :key="idx"
          class="dot"
          :class="{ active: idx === currentPhotoIdx }"
          @click.stop="currentPhotoIdx = idx"
        ></span>
      </div>

      <!-- 滑动指示器 -->
      <transition name="indicator">
        <div v-if="showLikeIndicator" class="indicator like-indicator">❤️ 心动</div>
      </transition>
      <transition name="indicator">
        <div v-if="showPassIndicator" class="indicator pass-indicator">👋 跳过</div>
      </transition>
    </div>

    <!-- 用户信息 -->
    <div class="card-info" @click.stop>
      <div class="card-header">
        <h3 class="card-name">
          {{ user?.nickname || '匿名用户' }}
          <span class="card-age">{{ userAge }}</span>
        </h3>
        <span class="card-city">{{ user?.city || '未知城市' }}</span>
      </div>

      <div class="card-pet-info" v-if="pet">
        <span class="pet-emoji">{{ pet.species === 'dog' ? '🐕' : '🐱' }}</span>
        <span>{{ pet.breed }} · {{ pet.age_years }}岁</span>
        <span v-if="pet.pet_gender !== 'unknown'"> · {{ pet.pet_gender === 'male' ? '♂' : '♀' }}</span>
      </div>

      <div class="card-tags" v-if="pet?.personality?.length">
        <span class="tag" v-for="p in pet.personality" :key="p">{{ p }}</span>
      </div>

      <p class="card-bio">{{ displayBio }}</p>
    </div>

    <!-- 操作按钮 -->
    <div class="card-actions" @click.stop>
      <button class="action-btn pass-btn" @click="swipePass" aria-label="跳过">
        <span>👋</span>
      </button>
      <button class="action-btn info-btn" @click="$emit('viewProfile', user?.id)" aria-label="查看资料">
        <span>📋</span>
      </button>
      <button class="action-btn like-btn" @click="swipeLike" aria-label="喜欢">
        <span>❤️</span>
      </button>
    </div>

    <!-- 免费用户模糊遮罩 -->
    <div v-if="blurred" class="blur-overlay">
      <span class="blur-text">🔒 开通会员查看高清照片</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { OWNER_INTRO_TEMPLATES } from '@/utils/textTemplates'

const props = defineProps({
  user: { type: Object, default: null },
  pet: { type: Object, default: null },
  blurred: { type: Boolean, default: false }
})

const emit = defineEmits(['like', 'pass', 'viewProfile'])

// ─── 拖拽状态 ───
const isDragging = ref(false)
const startX = ref(0)
const startY = ref(0)
const offsetX = ref(0)
const offsetY = ref(0)
const currentPhotoIdx = ref(0)
const showLikeIndicator = ref(false)
const showPassIndicator = ref(false)

// ─── 计算属性 ───
const displayPhotos = computed(() => {
  const photos = props.pet?.pet_photos || []
  if (photos.length > 0) return photos
  return ['data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect fill="%23F0E0D0" width="200" height="200"/><text x="50%" y="50%" fill="%23BCAAA4" font-size="40" text-anchor="middle" dy=".3em">🐾</text></svg>']
})

const userAge = computed(() => {
  if (!props.user?.birth_date) return ''
  const birth = new Date(props.user.birth_date)
  const age = new Date().getFullYear() - birth.getFullYear()
  return age > 0 ? `${age}岁` : ''
})

const displayBio = computed(() => {
  if (props.user?.bio_template) return props.user.bio_template
  const templates = OWNER_INTRO_TEMPLATES.gentle
  return templates[Math.floor(Math.random() * templates.length)]
})

const cardStyle = computed(() => {
  if (!isDragging.value) return {}
  const rotate = offsetX.value * 0.05
  const opacity = 1 - Math.abs(offsetX.value) / 300
  return {
    transform: `translate(${offsetX.value}px, ${offsetY.value}px) rotate(${rotate}deg)`,
    opacity: Math.max(opacity, 0.5),
    transition: 'none'
  }
})

// ─── 触屏事件 ───
function onTouchStart(e) {
  const touch = e.touches[0]
  startX.value = touch.clientX
  startY.value = touch.clientY
  isDragging.value = true
}

function onTouchMove(e) {
  if (!isDragging.value) return
  const touch = e.touches[0]
  offsetX.value = touch.clientX - startX.value
  offsetY.value = touch.clientY - startY.value
  updateIndicators()
}

function onTouchEnd() {
  if (!isDragging.value) return
  finishSwipe()
}

// ─── 鼠标事件 ───
function onMouseDown(e) {
  startX.value = e.clientX
  startY.value = e.clientY
  isDragging.value = true
}

function onMouseMove(e) {
  if (!isDragging.value) return
  offsetX.value = e.clientX - startX.value
  offsetY.value = e.clientY - startY.value
  updateIndicators()
}

function onMouseUp() {
  if (!isDragging.value) return
  finishSwipe()
}

// ─── 逻辑 ───
function updateIndicators() {
  showLikeIndicator.value = offsetX.value > 80
  showPassIndicator.value = offsetX.value < -80
}

function finishSwipe() {
  isDragging.value = false
  if (offsetX.value > 100) {
    emit('like', props.user?.id)
  } else if (offsetX.value < -100) {
    emit('pass', props.user?.id)
  }
  offsetX.value = 0
  offsetY.value = 0
  showLikeIndicator.value = false
  showPassIndicator.value = false
}

function swipeLike() {
  emit('like', props.user?.id)
}

function swipePass() {
  emit('pass', props.user?.id)
}
</script>

<style scoped>
.swipe-card {
  position: relative;
  width: 100%;
  max-width: 400px;
  margin: 0 auto;
  background: white;
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  transition: transform 0.3s ease;
  touch-action: none;
  user-select: none;
}

.swipe-card.dragging {
  transition: none !important;
}

/* 照片区域 */
.card-photo-area {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  background: var(--color-bg-warm);
}

.card-photo {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.card-photo.active {
  opacity: 1;
}

.card-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-dots {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 6px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(255,255,255,0.5);
  cursor: pointer;
}

.dot.active {
  background: white;
  width: 18px;
  border-radius: 3px;
}

/* 滑动指示器 */
.indicator {
  position: absolute;
  top: 30px;
  padding: 8px 20px;
  border-radius: var(--radius-sm);
  font-size: 20px;
  font-weight: 800;
  pointer-events: none;
  z-index: 10;
}

.like-indicator {
  right: 20px;
  background: rgba(255, 64, 129, 0.9);
  color: white;
  border: 3px solid white;
  transform: rotate(15deg);
}

.pass-indicator {
  left: 20px;
  background: rgba(158, 158, 158, 0.9);
  color: white;
  border: 3px solid white;
  transform: rotate(-15deg);
}

.indicator-enter-active {
  animation: likeBurst 0.3s ease;
}

/* 信息区域 */
.card-info {
  padding: 16px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.card-name {
  font-size: 20px;
  font-weight: 700;
}

.card-age {
  font-size: 16px;
  font-weight: 400;
  color: var(--color-text-light);
}

.card-city {
  font-size: 13px;
  color: var(--color-text-lighter);
  margin-left: auto;
}

.card-pet-info {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: var(--color-text-light);
  margin-bottom: 8px;
}

.pet-emoji {
  font-size: 18px;
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 8px;
}

.card-bio {
  font-size: 13px;
  color: var(--color-text-light);
  line-height: 1.5;
}

/* 操作按钮 */
.card-actions {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding: 16px;
  padding-top: 0;
}

.action-btn {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  box-shadow: var(--shadow-sm);
  transition: all 0.2s;
  background: white;
}

.action-btn:active {
  transform: scale(0.9);
}

.pass-btn {
  border: 2px solid #e0e0e0;
}

.like-btn {
  border: 2px solid var(--color-like);
  background: #FFF0F5;
}

.info-btn {
  width: 44px;
  height: 44px;
  font-size: 20px;
  border: 2px solid var(--color-border);
}

/* 模糊遮罩 */
.blur-overlay {
  position: absolute;
  inset: 0;
  background: rgba(255,255,255,0.3);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 5;
}

.blur-text {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-light);
  background: rgba(255,255,255,0.9);
  padding: 8px 16px;
  border-radius: var(--radius-xl);
}

.blur .card-photo img {
  filter: blur(8px);
}
</style>
