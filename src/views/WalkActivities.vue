<template>
  <div class="walks-page">
    <div class="page-header">
      <h1>🐕 同城遛宠</h1>
      <button class="btn btn-sm btn-primary" @click="showForm = !showForm">
        {{ showForm ? '收起' : '+ 发布邀约' }}
      </button>
    </div>

    <!-- 发布邀约表单 -->
    <transition name="slide">
      <div v-if="showForm" class="walk-form card">
        <h3>发布遛宠邀约</h3>
        <div class="form-group">
          <label class="form-label">标题</label>
          <input v-model="form.title" placeholder="周末一起去遛狗！" />
        </div>
        <div class="form-group">
          <label class="form-label">城市</label>
          <input v-model="form.city" placeholder="所在城市" />
        </div>
        <div class="form-group">
          <label class="form-label">地点</label>
          <input v-model="form.location" placeholder="具体集合地点" />
        </div>
        <div class="form-group">
          <label class="form-label">时间</label>
          <input type="datetime-local" v-model="form.meet_time" />
        </div>
        <div class="form-group">
          <label class="form-label">适合品种</label>
          <div class="tag-select">
            <button
              v-for="b in ['小型犬', '中型犬', '大型犬', '猫咪', '全部品种']"
              :key="b"
              :class="{ selected: form.suitable_for.includes(b) }"
              @click="toggleSuitable(b)"
            >
              {{ b }}
            </button>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">描述</label>
          <textarea v-model="form.description" rows="3" placeholder="描述一下活动内容"></textarea>
        </div>
        <button class="btn btn-primary btn-block" @click="submitWalk" :class="{ 'btn-disabled': submitting }">
          {{ submitting ? '发布中...' : '发布邀约' }}
        </button>
      </div>
    </transition>

    <!-- 活动列表 -->
    <div v-if="loading" class="loading-spinner">
      <div class="spinner"></div>
    </div>

    <div v-else class="walks-list">
      <div v-for="act in activities" :key="act.id" class="walk-card card">
        <div class="walk-header">
          <h3>{{ act.title }}</h3>
          <span class="walk-status" :class="act.status">{{ act.status === 'open' ? '报名中' : act.status === 'full' ? '已满' : '' }}</span>
        </div>
        <div class="walk-details">
          <p>📍 {{ act.location }}</p>
          <p>🕐 {{ formatTime(act.meet_time) }}</p>
          <p>👥 {{ act.participants?.length || 0 }}/{{ act.max_participants }} 人已报名</p>
          <p v-if="act.description" class="walk-desc">{{ act.description }}</p>
          <div class="walk-tags" v-if="act.suitable_for?.length">
            <span class="tag" v-for="s in act.suitable_for" :key="s">{{ s }}</span>
          </div>
        </div>
        <div class="walk-footer">
          <span class="walk-organizer">发起人：{{ act.organizer?.nickname || '匿名' }}</span>
          <button
            class="btn btn-sm btn-primary"
            :class="{ 'btn-disabled': act.participants?.length >= act.max_participants }"
            @click="joinActivity(act)"
          >
            {{ isJoined(act) ? '已报名' : '我要参加' }}
          </button>
        </div>
      </div>

      <div v-if="!activities.length && !loading" class="empty-state">
        <div class="icon">🐾</div>
        <h3>暂无遛宠活动</h3>
        <p>发布第一个遛宠邀约，找同城宠友一起遛弯吧！</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useUserStore } from '@/store/user'
import { getWalkActivities, createWalkActivity, joinWalkActivity } from '@/lib/supabase'

const userStore = useUserStore()

const activities = ref([])
const loading = ref(true)
const showForm = ref(false)
const submitting = ref(false)

const form = ref({
  title: '',
  city: '',
  location: '',
  meet_time: '',
  description: '',
  suitable_for: [],
  max_participants: 20
})

onMounted(loadActivities)

async function loadActivities() {
  loading.value = true
  const { data } = await getWalkActivities()
  activities.value = data || []
  loading.value = false
}

function toggleSuitable(b) {
  const idx = form.value.suitable_for.indexOf(b)
  if (idx > -1) form.value.suitable_for.splice(idx, 1)
  else form.value.suitable_for.push(b)
}

async function submitWalk() {
  if (!form.value.title || !form.value.city || !form.value.meet_time) {
    alert('请填写完整信息')
    return
  }
  submitting.value = true
  const { error } = await createWalkActivity({
    organizer_id: userStore.profileId,
    ...form.value
  })
  if (!error) {
    showForm.value = false
    form.value = { title: '', city: '', location: '', meet_time: '', description: '', suitable_for: [], max_participants: 20 }
    loadActivities()
  } else {
    alert('发布失败: ' + error.message)
  }
  submitting.value = false
}

async function joinActivity(act) {
  if (isJoined(act)) return
  if (act.participants?.length >= act.max_participants) {
    alert('活动已满')
    return
  }
  const { error } = await joinWalkActivity(act.id, userStore.profileId, null)
  if (!error) loadActivities()
}

function isJoined(act) {
  return act.participants?.some(p => p.user_id === userStore.profileId)
}

function formatTime(iso) {
  const d = new Date(iso)
  return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}
</script>

<style scoped>
.walks-page {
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
}

.walk-form {
  margin: 0 16px 16px;
  animation: slideUp 0.3s ease;
}

.walk-form h3 {
  margin-bottom: 16px;
}

.tag-select {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-select button {
  padding: 6px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  font-size: 13px;
  background: white;
  transition: all 0.2s;
}

.tag-select button.selected {
  background: var(--color-primary);
  color: white;
  border-color: var(--color-primary);
}

.walks-list {
  padding: 0 16px;
}

.walk-card {
  margin-bottom: 12px;
}

.walk-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.walk-header h3 {
  font-size: 16px;
  font-weight: 700;
}

.walk-status {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: var(--radius-sm);
  font-weight: 600;
}

.walk-status.open {
  background: #E8F5E9;
  color: #2E7D32;
}

.walk-status.full {
  background: #FFF3E0;
  color: #E65100;
}

.walk-details p {
  font-size: 13px;
  color: var(--color-text-light);
  margin-bottom: 4px;
}

.walk-desc {
  margin-top: 8px;
  padding: 8px;
  background: var(--color-bg-warm);
  border-radius: var(--radius-sm);
}

.walk-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 8px;
}

.walk-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--color-border);
}

.walk-organizer {
  font-size: 13px;
  color: var(--color-text-lighter);
}
</style>
