<template>
  <div class="messages-page">
    <div class="page-header">
      <h1>💬 消息</h1>
    </div>

    <div v-if="loading" class="loading-spinner">
      <div class="spinner"></div>
    </div>

    <div v-else class="match-list">
      <div
        v-for="match in matches"
        :key="match.id"
        class="match-item card"
        @click="openChat(match)"
      >
        <div class="match-avatar">
          <img :src="otherUser(match)?.avatar_url || '/default-avatar.svg'" />
          <span class="online-dot"></span>
        </div>
        <div class="match-info">
          <div class="match-name-row">
            <span class="match-name">{{ otherUser(match)?.nickname || '未知用户' }}</span>
            <span class="match-time" v-if="match.last_message">{{ formatTime(match.last_message.created_at) }}</span>
          </div>
          <div class="match-detail-row">
            <span class="match-city">{{ otherUser(match)?.city || '' }}</span>
            <span class="match-preview">{{ match.last_message?.content || '匹配成功，打个招呼吧！' }}</span>
          </div>
        </div>
      </div>

      <div v-if="!matches.length" class="empty-state">
        <div class="icon">💕</div>
        <h3>暂无消息</h3>
        <p>去匹配页面滑动喜欢的人，双向匹配后即可聊天</p>
        <router-link to="/swipe" class="btn btn-primary">去匹配</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { getMyMatches, getMessages } from '@/lib/supabase'

const router = useRouter()
const userStore = useUserStore()

const loading = ref(true)
const matches = ref([])

onMounted(loadMatches)

async function loadMatches() {
  loading.value = true
  const { data } = await getMyMatches(userStore.profileId)
  if (data) {
    // 获取每条匹配的最后一条消息
    const enriched = []
    for (const m of data) {
      const { data: msgs } = await getMessages(m.id)
      m.last_message = msgs?.length ? msgs[msgs.length - 1] : null
      enriched.push(m)
    }
    matches.value = enriched
  }
  loading.value = false
}

function otherUser(match) {
  return match.user_a?.id === userStore.profileId ? match.user_b : match.user_a
}

function openChat(match) {
  router.push(`/messages/${match.id}`)
}

function formatTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  if (d.toDateString() === now.toDateString()) {
    return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
  }
  return `${d.getMonth() + 1}/${d.getDate()}`
}
</script>

<style scoped>
.messages-page {
  padding-bottom: 16px;
}

.page-header {
  padding: 16px;
}

.page-header h1 {
  font-size: 22px;
}

.match-list {
  padding: 0 16px;
}

.match-item {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.match-item:active {
  transform: scale(0.99);
}

.match-avatar {
  position: relative;
  width: 52px;
  height: 52px;
  flex-shrink: 0;
}

.match-avatar img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.online-dot {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 12px;
  height: 12px;
  background: var(--color-online);
  border-radius: 50%;
  border: 2px solid white;
}

.match-info {
  flex: 1;
  min-width: 0;
}

.match-name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.match-name {
  font-size: 15px;
  font-weight: 600;
}

.match-time {
  font-size: 12px;
  color: var(--color-text-lighter);
}

.match-detail-row {
  display: flex;
  gap: 8px;
  font-size: 13px;
  color: var(--color-text-lighter);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.match-city {
  flex-shrink: 0;
}

.match-preview {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
