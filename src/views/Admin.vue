<template>
  <div class="admin-page">
    <div class="page-header">
      <h1>🔧 管理后台</h1>
    </div>

    <div class="admin-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        class="admin-tab"
        :class="{ active: activeTab === tab.id }"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- 帖子审核 -->
    <div v-if="activeTab === 'posts'" class="admin-section">
      <h3>📋 帖子审核</h3>
      <div v-if="loadingPosts" class="loading-spinner"><div class="spinner"></div></div>
      <div v-else class="admin-list">
        <div v-for="post in allPosts" :key="post.id" class="admin-item card">
          <div class="admin-item-header">
            <span>{{ post.title }}</span>
            <span class="badge" :class="post.status === 'active' ? 'badge-success' : 'badge-danger'">
              {{ post.status === 'active' ? '正常' : '隐藏' }}
            </span>
          </div>
          <p class="admin-item-preview">{{ post.content?.slice(0, 60) }}...</p>
          <div class="admin-item-actions">
            <span class="admin-meta">作者: {{ post.user?.nickname || '匿名' }} | {{ post.city }}</span>
            <div class="admin-btns">
              <button v-if="post.status === 'active'" class="btn btn-sm btn-danger" @click="hidePost(post.id)">隐藏</button>
              <button v-else class="btn btn-sm btn-outline" @click="showPost(post.id)">恢复</button>
              <button class="btn btn-sm btn-danger" @click="deletePost(post.id)">删除</button>
            </div>
          </div>
        </div>
        <div v-if="!allPosts.length && !loadingPosts" class="empty-state">
          <div class="icon">✅</div>
          <h3>暂无待审核帖子</h3>
        </div>
      </div>
    </div>

    <!-- 消息审核 -->
    <div v-if="activeTab === 'messages'" class="admin-section">
      <h3>💬 消息监控</h3>
      <div v-if="loadingMsgs" class="loading-spinner"><div class="spinner"></div></div>
      <div v-else class="admin-list">
        <div v-for="msg in flaggedMessages" :key="msg.id" class="admin-item card flagged">
          <p class="admin-msg-content">{{ msg.content }}</p>
          <div class="admin-item-actions">
            <span class="admin-meta">{{ msg.sender_id?.slice(0, 8) }} → {{ msg.receiver_id?.slice(0, 8) }}</span>
            <div class="admin-btns">
              <button class="btn btn-sm btn-primary" @click="approveMessage(msg.id)">通过</button>
              <button class="btn btn-sm btn-danger" @click="deleteMessage(msg.id)">删除</button>
            </div>
          </div>
        </div>
        <div v-if="!flaggedMessages.length && !loadingMsgs" class="empty-state">
          <div class="icon">✅</div>
          <h3>暂无违规消息</h3>
        </div>
      </div>
    </div>

    <!-- 会员订单 -->
    <div v-if="activeTab === 'orders'" class="admin-section">
      <h3>💰 会员订单</h3>
      <div v-if="loadingOrders" class="loading-spinner"><div class="spinner"></div></div>
      <div v-else class="admin-list">
        <div v-for="order in orders" :key="order.id" class="admin-item card">
          <div class="admin-order-info">
            <span>用户: {{ order.user_id?.slice(0, 8) }}</span>
            <span>套餐: {{ order.plan_type }}</span>
            <span>金额: ¥{{ order.amount }}</span>
            <span :class="order.status === 'paid' ? 'text-success' : 'text-danger'">
              {{ order.status === 'paid' ? '已支付' : '待支付' }}
            </span>
          </div>
          <div class="admin-item-actions">
            <span class="admin-meta">{{ order.created_at?.slice(0, 10) }}</span>
            <button v-if="order.status === 'pending'" class="btn btn-sm btn-primary" @click="markPaid(order.id)">
              标记已支付
            </button>
          </div>
        </div>
        <div v-if="!orders.length && !loadingOrders" class="empty-state">
          <div class="icon">📭</div>
          <h3>暂无订单</h3>
        </div>
      </div>
    </div>

    <!-- 图片审核 -->
    <div v-if="activeTab === 'images'" class="admin-section">
      <h3>🖼️ 图片审核</h3>
      <p class="admin-hint">在 Supabase Dashboard → Storage → pet_photos 中直接查看和管理用户上传的图片。</p>
      <p class="admin-hint">如发现违规图片，直接在 Storage 中删除即可。</p>
    </div>

    <!-- 操作日志 -->
    <div v-if="activeTab === 'settings'" class="admin-section">
      <h3>⚙️ 系统设置</h3>
      <div class="card">
        <p><strong>会员套餐价格</strong></p>
        <p class="admin-hint">可在 <code>src/utils/textTemplates.js</code> 中的 MEMBER_PLANS 数组修改价格</p>
      </div>
      <div class="card">
        <p><strong>免费用户限制</strong></p>
        <p class="admin-hint">可在 <code>src/utils/permissions.js</code> 中修改每日限制次数</p>
      </div>
      <div class="card">
        <p><strong>静态文案</strong></p>
        <p class="admin-hint">所有文案在 <code>src/utils/textTemplates.js</code> 中，可直接编辑替换</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '@/lib/supabase'
import { useUserStore } from '@/store/user'

const userStore = useUserStore()

const tabs = [
  { id: 'posts', label: '帖子审核' },
  { id: 'messages', label: '消息监控' },
  { id: 'orders', label: '会员订单' },
  { id: 'images', label: '图片审核' },
  { id: 'settings', label: '系统设置' }
]

const activeTab = ref('posts')

const loadingPosts = ref(false)
const loadingMsgs = ref(false)
const loadingOrders = ref(false)

const allPosts = ref([])
const flaggedMessages = ref([])
const orders = ref([])

onMounted(() => {
  loadPosts()
  loadMessages()
  loadOrders()
})

async function loadPosts() {
  loadingPosts.value = true
  const { data } = await supabase
    .from('pet_posts')
    .select('*, user:user_id (nickname)')
    .order('created_at', { ascending: false })
    .limit(50)
  allPosts.value = data || []
  loadingPosts.value = false
}

async function loadMessages() {
  loadingMsgs.value = true
  const { data } = await supabase
    .from('messages')
    .select('*')
    .eq('is_flagged', true)
    .order('created_at', { ascending: false })
    .limit(50)
  flaggedMessages.value = data || []
  loadingMsgs.value = false
}

async function loadOrders() {
  loadingOrders.value = true
  const { data } = await supabase
    .from('member_orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50)
  orders.value = data || []
  loadingOrders.value = false
}

async function hidePost(id) {
  await supabase.from('pet_posts').update({ status: 'hidden' }).eq('id', id)
  await logAction('隐藏帖子', 'pet_posts', id)
  loadPosts()
}

async function showPost(id) {
  await supabase.from('pet_posts').update({ status: 'active' }).eq('id', id)
  loadPosts()
}

async function deletePost(id) {
  if (!confirm('确定删除此帖子？')) return
  await supabase.from('pet_posts').delete().eq('id', id)
  await logAction('删除帖子', 'pet_posts', id)
  loadPosts()
}

async function approveMessage(id) {
  await supabase.from('messages').update({ is_flagged: false, is_audited: true }).eq('id', id)
  loadMessages()
}

async function deleteMessage(id) {
  if (!confirm('确定删除此消息？')) return
  await supabase.from('messages').delete().eq('id', id)
  await logAction('删除消息', 'messages', id)
  loadMessages()
}

async function markPaid(id) {
  await supabase.from('member_orders').update({ status: 'paid' }).eq('id', id)
  loadOrders()
}

async function logAction(action, targetType, targetId) {
  await supabase.from('admin_logs').insert({
    admin_id: userStore.profileId,
    action,
    target_type: targetType,
    target_id: targetId
  })
}
</script>

<style scoped>
.admin-page {
  padding-bottom: 32px;
}

.page-header {
  padding: 16px;
}

.page-header h1 {
  font-size: 22px;
}

.admin-tabs {
  display: flex;
  overflow-x: auto;
  gap: 0;
  padding: 0 16px;
  margin-bottom: 16px;
  border-bottom: 2px solid var(--color-border);
}

.admin-tab {
  padding: 10px 16px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-light);
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  white-space: nowrap;
}

.admin-tab.active {
  color: var(--color-primary);
  border-bottom-color: var(--color-primary);
  font-weight: 700;
}

.admin-section {
  padding: 0 16px;
}

.admin-section h3 {
  font-size: 16px;
  font-weight: 700;
  margin-bottom: 12px;
}

.admin-item {
  margin-bottom: 8px;
}

.admin-item.flagged {
  border-left: 3px solid var(--color-danger);
}

.admin-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
  font-weight: 600;
}

.admin-item-preview {
  font-size: 13px;
  color: var(--color-text-light);
  margin-bottom: 8px;
}

.admin-item-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.admin-meta {
  font-size: 12px;
  color: var(--color-text-lighter);
}

.admin-btns {
  display: flex;
  gap: 6px;
}

.admin-msg-content {
  font-size: 14px;
  margin-bottom: 8px;
}

.admin-order-info {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 13px;
  margin-bottom: 8px;
}

.text-success { color: var(--color-success); }
.text-danger { color: var(--color-danger); }

.admin-hint {
  font-size: 13px;
  color: var(--color-text-light);
  margin-bottom: 8px;
  line-height: 1.5;
}

code {
  background: var(--color-bg-warm);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
}
</style>
