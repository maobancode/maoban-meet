<template>
  <div class="user-profile-page">
    <div v-if="loading" class="loading-spinner">
      <div class="spinner"></div>
    </div>

    <template v-else-if="targetUser">
      <div class="user-header">
        <div class="user-avatar">
          <img :src="targetUser.avatar_url || '/default-avatar.svg'" alt="头像" />
        </div>
        <h2>{{ targetUser.nickname }}</h2>
        <div class="user-tags">
          <span v-if="targetUser.gender === 'male'">♂</span>
          <span v-else-if="targetUser.gender === 'female'">♀</span>
          <span v-if="targetUserAge"> {{ targetUserAge }}岁</span>
          <span>📍 {{ targetUser.city || '未知' }}</span>
        </div>
      </div>

      <!-- 宠物信息 -->
      <div class="section card" v-if="targetPet">
        <h3 class="section-title">🐾 宠物档案</h3>
        <div class="pet-info">
          <div class="pet-photos" v-if="targetPet.pet_photos?.length">
            <img v-for="(p, i) in targetPet.pet_photos.slice(0, 3)" :key="i" :src="p" class="pet-photo" />
          </div>
          <div class="pet-detail">
            <p><strong>{{ targetPet.name || '毛孩子' }}</strong> · {{ targetPet.species === 'dog' ? '🐕' : '🐱' }} {{ targetPet.breed }}</p>
            <p>{{ targetPet.age_years }}岁 · {{ targetPet.pet_gender === 'male' ? '♂' : '♀' }}</p>
            <p v-if="targetPet.vaccinated">✅ 已疫苗</p>
            <p v-if="targetPet.neutered">✅ 已绝育</p>
            <div class="pet-tags" v-if="targetPet.personality?.length">
              <span class="tag" v-for="p in targetPet.personality" :key="p">{{ p }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 主人介绍 -->
      <div class="section card">
        <h3 class="section-title">👤 主人介绍</h3>
        <div class="info-grid">
          <div class="info-item" v-if="targetUser.single_status">
            <span class="info-label">单身状态</span>
            <span>{{ singleStatusText }}</span>
          </div>
          <div class="info-item" v-if="targetUser.pet_years">
            <span class="info-label">养宠年限</span>
            <span>{{ targetUser.pet_years }}年</span>
          </div>
          <div class="info-item" v-if="targetUser.hobbies?.length">
            <span class="info-label">爱好</span>
            <div class="tag-group">
              <span class="tag" v-for="h in targetUser.hobbies" :key="h">{{ h }}</span>
            </div>
          </div>
        </div>
        <p class="bio-text" v-if="targetUser.bio_template">{{ targetUser.bio_template }}</p>
      </div>

      <!-- 操作按钮 -->
      <div class="action-bar">
        <button class="btn btn-primary" @click="handleLike">
          💕 心动
        </button>
        <button class="btn btn-outline" @click="handleMessage">
          💬 发消息
        </button>
        <button class="btn btn-outline" @click="router.back()">
          返回
        </button>
      </div>
    </template>

    <div v-else class="empty-state">
      <div class="icon">🔍</div>
      <h3>用户不存在</h3>
      <button class="btn btn-outline" @click="router.back()">返回</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { getUserProfileById, recordVisit, checkMutualMatch, createMatch, recordSwipe } from '@/lib/supabase'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const loading = ref(true)
const targetUser = ref(null)
const targetPet = ref(null)

const targetUserAge = computed(() => {
  if (!targetUser.value?.birth_date) return ''
  const b = new Date(targetUser.value.birth_date)
  const a = new Date().getFullYear() - b.getFullYear()
  return a > 0 ? a : ''
})

const singleStatusText = computed(() => {
  const map = { single: '单身', dating: '恋爱中', married: '已婚', secret: '保密' }
  return map[targetUser.value?.single_status] || '保密'
})

onMounted(async () => {
  const userId = route.params.id
  if (userId) {
    // 记录访客
    await recordVisit(userId, userStore.profileId)

    const { data } = await getUserProfileById(userId)
    if (data) {
      targetUser.value = data
      if (data.pet_profiles?.length) {
        targetPet.value = data.pet_profiles[0]
      }
    }
  }
  loading.value = false
})

async function handleLike() {
  if (!targetUser.value?.id) return
  await recordSwipe(userStore.profileId, targetUser.value.id, 'like')

  const { isMutual } = await checkMutualMatch(userStore.profileId, targetUser.value.id)
  if (isMutual) {
    await createMatch(userStore.profileId, targetUser.value.id)
    alert('💞 匹配成功！对方也喜欢你，快去发消息吧！')
    router.push('/messages')
  } else {
    alert('❤️ 已发送心动信号！')
  }
}

function handleMessage() {
  router.push(`/messages`)
}
</script>

<style scoped>
.user-profile-page {
  padding: 0 16px 80px;
}

.user-header {
  text-align: center;
  padding: 24px 0;
}

.user-avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  overflow: hidden;
  margin: 0 auto 12px;
  border: 3px solid var(--color-primary-light);
}

.user-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-header h2 {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 4px;
}

.user-tags {
  display: flex;
  justify-content: center;
  gap: 8px;
  font-size: 14px;
  color: var(--color-text-light);
}

.section {
  margin-bottom: 12px;
}

.section-title {
  font-size: 16px;
  font-weight: 700;
  margin-bottom: 12px;
}

.pet-info {
  display: flex;
  gap: 12px;
}

.pet-photos {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.pet-photo {
  width: 80px;
  height: 80px;
  object-fit: cover;
  border-radius: var(--radius-sm);
}

.pet-detail {
  flex: 1;
}

.pet-detail p {
  font-size: 13px;
  margin-bottom: 4px;
  color: var(--color-text);
}

.pet-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 8px;
}

.info-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.info-item {
  display: flex;
  gap: 8px;
  font-size: 14px;
}

.info-label {
  color: var(--color-text-lighter);
  min-width: 70px;
}

.tag-group {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.bio-text {
  margin-top: 12px;
  font-size: 14px;
  color: var(--color-text-light);
  line-height: 1.6;
  padding: 12px;
  background: var(--color-bg-warm);
  border-radius: var(--radius-sm);
}

.action-bar {
  display: flex;
  gap: 10px;
  justify-content: center;
  margin-top: 20px;
}
</style>
