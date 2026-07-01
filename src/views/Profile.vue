<template>
  <div class="profile-page">
    <!-- 用户信息头部 -->
    <div class="profile-header">
      <div class="avatar-section">
        <div class="avatar-wrapper">
          <img :src="profile?.avatar_url || '/default-avatar.svg'" alt="头像" />
        </div>
        <div class="profile-basic">
          <h2>{{ profile?.nickname || '未设置昵称' }}</h2>
          <div class="profile-tags">
            <span v-if="profile?.gender === 'male'">♂ {{ age }}</span>
            <span v-else-if="profile?.gender === 'female'">♀ {{ age }}</span>
            <span>{{ profile?.city || '未设置城市' }}</span>
            <span v-if="isMember" class="member-badge">🌟 会员</span>
          </div>
        </div>
      </div>

      <div class="profile-stats">
        <div class="stat-item" @click="router.push('/messages')">
          <span class="stat-num">{{ matchCount }}</span>
          <span class="stat-lbl">匹配</span>
        </div>
        <div class="stat-item" @click="scrollToVisitors">
          <span class="stat-num">{{ visitorSummary?.total_unique || 0 }}</span>
          <span class="stat-lbl">访客</span>
        </div>
        <div class="stat-item" @click="router.push('/pet-posts')">
          <span class="stat-num">{{ postCount }}</span>
          <span class="stat-lbl">帖子</span>
        </div>
        <div class="stat-item" @click="router.push('/membership')">
          <span class="stat-num" v-if="memberPlan">{{ memberPlan.plan_type === 'lifetime' ? '∞' : daysLeft }}</span>
          <span class="stat-lbl">会员</span>
        </div>
      </div>
    </div>

    <!-- 编辑资料按钮 -->
    <div class="profile-actions">
      <button class="btn btn-outline btn-sm" @click="editing = true">✏️ 编辑资料</button>
      <button class="btn btn-outline btn-sm" @click="editingPet = true">🐾 编辑宠物</button>
      <button class="btn btn-outline btn-sm" @click="logout">🚪 退出</button>
    </div>

    <!-- ========== 访客记录面板（核心） ========== -->
    <div ref="visitorSection" class="section-divider">
      <VisitorPanel
        :userId="profileId"
        @openMember="router.push('/membership')"
        @viewProfile="(id) => router.push('/profile/' + id)"
      />
    </div>

    <!-- ========== 编辑资料弹窗 ========== -->
    <div v-if="editing" class="modal-overlay" @click.self="editing = false">
      <div class="modal-content edit-modal">
        <h3>编辑个人资料</h3>
        <div class="form-group">
          <label class="form-label">昵称</label>
          <input v-model="editForm.nickname" maxlength="20" />
        </div>
        <div class="form-group">
          <label class="form-label">性别</label>
          <div class="radio-group">
            <label><input type="radio" v-model="editForm.gender" value="male" /> 男</label>
            <label><input type="radio" v-model="editForm.gender" value="female" /> 女</label>
            <label><input type="radio" v-model="editForm.gender" value="secret" /> 保密</label>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">出生日期</label>
          <input type="date" v-model="editForm.birth_date" />
        </div>
        <div class="form-group">
          <label class="form-label">城市</label>
          <input v-model="editForm.city" placeholder="所在城市" />
        </div>
        <div class="form-group">
          <label class="form-label">单身状态</label>
          <select v-model="editForm.single_status">
            <option value="single">单身</option>
            <option value="dating">恋爱中</option>
            <option value="married">已婚</option>
            <option value="secret">保密</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">养宠年限</label>
          <input type="number" v-model="editForm.pet_years" min="0" placeholder="养了几年" />
        </div>
        <div class="form-group">
          <label class="form-label">自我介绍</label>
          <div class="template-bar">
            <button v-for="(tpl, i) in OWNER_INTRO_TEMPLATES.gentle" :key="i" class="tpl-btn" @click="editForm.bio_template = tpl">
              模板{{ i + 1 }}
            </button>
          </div>
          <textarea v-model="editForm.bio_template" rows="3" placeholder="介绍一下自己"></textarea>
        </div>
        <button class="btn btn-primary btn-block" @click="saveProfile">保存</button>
      </div>
    </div>

    <!-- ========== 编辑宠物弹窗 ========== -->
    <div v-if="editingPet" class="modal-overlay" @click.self="editingPet = false">
      <div class="modal-content edit-modal">
        <h3>编辑宠物档案</h3>
        <div class="form-group">
          <label class="form-label">宠物名</label>
          <input v-model="petForm.name" placeholder="毛孩子的名字" />
        </div>
        <div class="form-group">
          <label class="form-label">种类</label>
          <select v-model="petForm.species">
            <option value="dog">🐕 狗狗</option>
            <option value="cat">🐱 猫咪</option>
            <option value="other">🐾 其他</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">品种</label>
          <input v-model="petForm.breed" placeholder="例如：金毛、英短" />
        </div>
        <div class="form-group">
          <label class="form-label">宠物性别</label>
          <select v-model="petForm.pet_gender">
            <option value="male">♂ 男孩</option>
            <option value="female">♀ 女孩</option>
            <option value="unknown">未知</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">年龄</label>
          <input type="number" v-model="petForm.age_years" min="0" placeholder="几岁了" />
        </div>
        <div class="form-group">
          <label class="form-label">已疫苗</label>
          <label class="switch-label"><input type="checkbox" v-model="petForm.vaccinated" /> 已打疫苗</label>
        </div>
        <div class="form-group">
          <label class="form-label">已绝育</label>
          <label class="switch-label"><input type="checkbox" v-model="petForm.neutered" /> 已绝育</label>
        </div>
        <div class="form-group">
          <label class="form-label">性格（多选）</label>
          <div class="tag-select">
            <button
              v-for="p in PET_PERSONALITIES"
              :key="p"
              :class="{ selected: petForm.personality.includes(p) }"
              @click="togglePersonality(p)"
            >
              {{ p }}
            </button>
          </div>
        </div>
        <button class="btn btn-primary btn-block" @click="savePet">保存宠物档案</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import {
  getUserProfileByAuth, updateUserProfile,
  getPetProfiles, createPetProfile, updatePetProfile,
  checkMemberStatus, getMyMatches, getPetPosts, getVisitorSummary
} from '@/lib/supabase'
import { OWNER_INTRO_TEMPLATES, PET_PERSONALITIES } from '@/utils/textTemplates'
import VisitorPanel from '@/components/VisitorPanel.vue'

const router = useRouter()
const userStore = useUserStore()

const profile = computed(() => userStore.profile)
const isMember = computed(() => userStore.isMember)
const profileId = computed(() => userStore.profile?.id || '')

// 统计数据
const matchCount = ref(0)
const postCount = ref(0)
const visitorSummary = ref(null)
const memberPlan = ref(null)
const petProfile = ref(null)

// 编辑状态
const editing = ref(false)
const editingPet = ref(false)
const editForm = ref({})
const petForm = ref({})

const age = computed(() => {
  if (!profile.value?.birth_date) return ''
  const b = new Date(profile.value.birth_date)
  const a = new Date().getFullYear() - b.getFullYear()
  return a > 0 ? `${a}岁` : ''
})

const daysLeft = computed(() => {
  if (!memberPlan.value?.valid_until) return '0'
  const days = Math.ceil((new Date(memberPlan.value.valid_until) - new Date()) / 86400000)
  return days > 0 ? `${days}天` : '已过期'
})

onMounted(async () => {
  await loadProfileData()
})

async function loadProfileData() {
  try {
    // 匹配数
    const { data: matches } = await getMyMatches(profileId.value)
    matchCount.value = matches?.length || 0

    // 帖子数
    const { data: posts } = await getPetPosts()
    postCount.value = posts?.filter(p => p.user_id === profileId.value).length || 0

    // 访客摘要
    const { summary } = await getVisitorSummary(profileId.value)
    visitorSummary.value = summary

    // 会员状态
    const member = await checkMemberStatus(profileId.value)
    memberPlan.value = member.plan

    // 宠物档案
    const { data: pets } = await getPetProfiles(profileId.value)
    if (pets?.length) {
      petProfile.value = pets[0]
    }

    // 初始化编辑表单
    editForm.value = { ...profile.value }
    if (petProfile.value) {
      petForm.value = { ...petProfile.value }
    } else {
      petForm.value = {
        user_id: profileId.value,
        name: '', species: 'dog', breed: '', pet_gender: 'unknown',
        age_years: 0, vaccinated: false, neutered: false, personality: []
      }
    }
  } catch (e) {
    console.error('加载数据失败:', e)
  }
}

function scrollToVisitors() {
  const el = document.querySelector('.vp-header')
  if (el) el.scrollIntoView({ behavior: 'smooth' })
}

async function saveProfile() {
  const { error } = await updateUserProfile(profileId.value, editForm.value)
  if (!error) {
    userStore.updateProfile(editForm.value)
    editing.value = false
  } else {
    alert('保存失败: ' + error.message)
  }
}

function togglePersonality(p) {
  const idx = petForm.value.personality.indexOf(p)
  if (idx > -1) {
    petForm.value.personality.splice(idx, 1)
  } else {
    petForm.value.personality.push(p)
  }
}

async function savePet() {
  if (petProfile.value?.id) {
    await updatePetProfile(petProfile.value.id, petForm.value)
  } else {
    petForm.value.user_id = profileId.value
    await createPetProfile(petForm.value)
  }
  editingPet.value = false
  loadProfileData()
}

async function logout() {
  await userStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.profile-page {
  padding-bottom: 16px;
}

.profile-header {
  padding: 20px 16px;
  background: linear-gradient(180deg, #FFF5E6, var(--color-bg));
}

.avatar-section {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.avatar-wrapper {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  overflow: hidden;
  border: 3px solid var(--color-primary-light);
}

.avatar-wrapper img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-basic h2 {
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 4px;
}

.profile-tags {
  display: flex;
  gap: 8px;
  font-size: 13px;
  color: var(--color-text-light);
  flex-wrap: wrap;
}

.profile-stats {
  display: flex;
  justify-content: space-around;
  background: white;
  border-radius: var(--radius-md);
  padding: 12px;
  box-shadow: var(--shadow-sm);
}

.stat-item {
  text-align: center;
  cursor: pointer;
  padding: 4px 12px;
}

.stat-num {
  display: block;
  font-size: 20px;
  font-weight: 800;
  color: var(--color-primary-dark);
}

.stat-lbl {
  font-size: 12px;
  color: var(--color-text-lighter);
}

.profile-actions {
  display: flex;
  gap: 8px;
  padding: 12px 16px;
}

.section-divider {
  margin-top: 8px;
  padding-top: 8px;
}

/* 编辑弹窗 */
.edit-modal {
  max-height: 80vh;
  overflow-y: auto;
}

.edit-modal h3 {
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 16px;
}

.radio-group {
  display: flex;
  gap: 16px;
}

.radio-group label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
}

.radio-group input[type="radio"] {
  width: auto;
}

.switch-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.switch-label input[type="checkbox"] {
  width: auto;
}

.template-bar {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.tpl-btn {
  font-size: 12px;
  padding: 4px 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg-warm);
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
</style>
