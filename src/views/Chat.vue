<template>
  <div class="chat-page">
    <div class="chat-header" v-if="otherUser">
      <button class="back-btn" @click="router.back()">‹</button>
      <div class="chat-user-info">
        <span class="chat-user-name">{{ otherUser.nickname }}</span>
        <span class="chat-user-city">{{ otherUser.city || '' }}</span>
      </div>
    </div>

    <!-- 消息列表 -->
    <div class="chat-messages" ref="msgContainer">
      <div v-for="msg in messages" :key="msg.id" class="msg-row" :class="{ mine: msg.sender_id === userStore.profileId }">
        <div class="msg-bubble">{{ msg.content }}</div>
        <div class="msg-time">{{ formatTime(msg.created_at) }}</div>
      </div>

      <!-- 预制打招呼短句（首次对话） -->
      <div v-if="!messages.length" class="greeting-section">
        <p class="greeting-hint">💡 和对方打个招呼吧！选择一个快捷问候：</p>
        <div class="greeting-list">
          <button
            v-for="(g, i) in greetings"
            :key="i"
            class="greeting-btn"
            @click="sendGreeting(g)"
          >
            {{ g }}
          </button>
        </div>
      </div>
    </div>

    <!-- 输入框 -->
    <div class="chat-input-bar">
      <div class="msg-limit-hint" v-if="!userStore.isMember && msgCount >= 3">
        ⚠️ 免费用户每日限发3条私信，<router-link to="/membership">开通会员</router-link>无限制
      </div>
      <div class="input-row">
        <input
          v-model="newMessage"
          placeholder="输入消息..."
          @keyup.enter="sendMessage"
          :disabled="!userStore.isMember && msgCount >= 3"
        />
        <button
          class="send-btn"
          @click="sendMessage"
          :disabled="!newMessage.trim() || (!userStore.isMember && msgCount >= 3)"
        >
          发送
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { getMessages, sendMessage as sendMsg, getUserProfileById } from '@/lib/supabase'
import { GREETING_TEMPLATES } from '@/utils/textTemplates'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const messages = ref([])
const newMessage = ref('')
const otherUser = ref(null)
const msgContainer = ref(null)
const msgCount = ref(0)

const greetings = computed(() => {
  const all = [...GREETING_TEMPLATES.pet_topic, ...GREETING_TEMPLATES.friendly]
  return all.slice(0, 8)
})

const matchId = computed(() => route.params.matchId)

onMounted(async () => {
  await loadChat()
})

async function loadChat() {
  const { data: msgs } = await getMessages(matchId.value)
  messages.value = msgs || []
  msgCount.value = msgs?.filter(m => m.sender_id === userStore.profileId).length || 0

  // 获取对方信息
  if (msgs?.length) {
    const otherId = msgs[0].sender_id === userStore.profileId ? msgs[0].receiver_id : msgs[0].sender_id
    const { data } = await getUserProfileById(otherId)
    otherUser.value = data
  }

  await nextTick()
  scrollToBottom()
}

function scrollToBottom() {
  if (msgContainer.value) {
    msgContainer.value.scrollTop = msgContainer.value.scrollHeight
  }
}

async function sendMessage() {
  if (!newMessage.value.trim()) return
  if (!userStore.isMember && msgCount.value >= 3) {
    alert('免费用户每日限发3条私信，开通会员无限制')
    return
  }

  const receiverId = messages.value.length
    ? (messages.value[0].sender_id === userStore.profileId
      ? messages.value[0].receiver_id
      : messages.value[0].sender_id)
    : otherUser.value?.id

  if (!receiverId) return

  const { data, error } = await sendMsg(
    matchId.value,
    userStore.profileId,
    receiverId,
    newMessage.value.trim()
  )

  if (!error && data) {
    messages.value.push(data)
    msgCount.value++
    newMessage.value = ''
    await nextTick()
    scrollToBottom()
  }
}

async function sendGreeting(text) {
  newMessage.value = text
  await sendMessage()
}

function formatTime(iso) {
  const d = new Date(iso)
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}
</script>

<style scoped>
.chat-page {
  display: flex;
  flex-direction: column;
  height: calc(100vh - var(--nav-height) - var(--bottom-nav-height) - var(--safe-bottom));
}

.chat-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border);
  background: white;
}

.back-btn {
  font-size: 28px;
  color: var(--color-text);
  padding: 0 4px;
}

.chat-user-info {
  display: flex;
  flex-direction: column;
}

.chat-user-name {
  font-size: 16px;
  font-weight: 600;
}

.chat-user-city {
  font-size: 12px;
  color: var(--color-text-lighter);
}

/* 消息区域 */
.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.msg-row {
  display: flex;
  flex-direction: column;
  max-width: 80%;
}

.msg-row.mine {
  align-self: flex-end;
  align-items: flex-end;
}

.msg-bubble {
  padding: 10px 14px;
  border-radius: var(--radius-lg);
  font-size: 14px;
  line-height: 1.5;
  background: var(--color-bg-warm);
  color: var(--color-text);
}

.msg-row.mine .msg-bubble {
  background: var(--color-primary);
  color: white;
  border-bottom-right-radius: 4px;
}

.msg-row:not(.mine) .msg-bubble {
  border-bottom-left-radius: 4px;
}

.msg-time {
  font-size: 11px;
  color: var(--color-text-lighter);
  margin-top: 4px;
}

/* 打招呼 */
.greeting-section {
  text-align: center;
  padding: 20px 0;
}

.greeting-hint {
  font-size: 13px;
  color: var(--color-text-lighter);
  margin-bottom: 12px;
}

.greeting-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.greeting-btn {
  padding: 10px 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: 13px;
  background: white;
  text-align: left;
  transition: all 0.2s;
}

.greeting-btn:active {
  background: var(--color-bg-warm);
  border-color: var(--color-primary);
}

/* 输入框 */
.chat-input-bar {
  padding: 8px 16px;
  border-top: 1px solid var(--color-border);
  background: white;
}

.msg-limit-hint {
  font-size: 12px;
  color: var(--color-danger);
  text-align: center;
  margin-bottom: 4px;
}

.input-row {
  display: flex;
  gap: 8px;
}

.input-row input {
  flex: 1;
  border-radius: var(--radius-xl);
  padding: 10px 16px;
}

.send-btn {
  padding: 10px 20px;
  background: var(--color-primary);
  color: white;
  border-radius: var(--radius-xl);
  font-weight: 600;
  font-size: 14px;
}

.send-btn:disabled {
  opacity: 0.5;
}
</style>
