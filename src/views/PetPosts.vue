<template>
  <div class="pet-posts-page">
    <div class="page-header">
      <h1>📋 宠物相亲广场</h1>
      <button class="btn btn-sm btn-primary" @click="showPostForm = !showPostForm">
        {{ showPostForm ? '收起' : '+ 发布' }}
      </button>
    </div>

    <!-- 发布表单 -->
    <transition name="slide">
      <div v-if="showPostForm" class="post-form card">
        <h3 class="form-title">发布宠物相亲/遛伴帖</h3>

        <div class="form-group">
          <label class="form-label">帖子类型</label>
          <div class="radio-group">
            <label class="radio-item">
              <input type="radio" v-model="form.post_type" value="mate" /> 找配偶
            </label>
            <label class="radio-item">
              <input type="radio" v-model="form.post_type" value="walk_buddy" /> 找遛伴
            </label>
            <label class="radio-item">
              <input type="radio" v-model="form.post_type" value="both" /> 都行
            </label>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">宠物品种</label>
          <div class="form-row">
            <select v-model="form.species" class="half">
              <option value="dog">🐕 狗狗</option>
              <option value="cat">🐱 猫咪</option>
              <option value="other">🐾 其他</option>
            </select>
            <select v-model="form.breed" class="half">
              <option value="">选择品种</option>
              <option v-for="b in breedOptions" :key="b" :value="b">{{ b }}</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">城市</label>
          <input v-model="form.city" placeholder="请输入你所在的城市" />
        </div>

        <div class="form-group">
          <label class="form-label">宠物性别</label>
          <div class="radio-group">
            <label class="radio-item"><input type="radio" v-model="form.pet_gender" value="male" /> ♂ 男孩</label>
            <label class="radio-item"><input type="radio" v-model="form.pet_gender" value="female" /> ♀ 女孩</label>
            <label class="radio-item"><input type="radio" v-model="form.pet_gender" value="unknown" /> 不限</label>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">帖子标题</label>
          <input v-model="form.title" placeholder="给帖子取个标题" maxlength="50" />
        </div>

        <div class="form-group">
          <label class="form-label">介绍</label>
          <div class="template-bar">
            <button
              v-for="(tpl, idx) in quickTemplates"
              :key="idx"
              class="template-btn"
              @click="form.content = tpl"
            >
              模板{{ idx + 1 }}
            </button>
          </div>
          <textarea v-model="form.content" rows="4" placeholder="介绍一下你的毛孩子"></textarea>
        </div>

        <div class="form-group">
          <label class="form-label">上传照片</label>
          <input type="file" accept="image/*" multiple @change="handleFileUpload" />
          <div class="photo-preview" v-if="previewUrls.length">
            <img v-for="(url, i) in previewUrls" :key="i" :src="url" class="preview-img" />
          </div>
        </div>

        <button class="btn btn-primary btn-block" :class="{ 'btn-disabled': posting }" @click="submitPost">
          {{ posting ? '发布中...' : '发布帖子' }}
        </button>
      </div>
    </transition>

    <!-- 筛选栏 -->
    <div class="filter-bar">
      <select v-model="filters.species" @change="loadPosts">
        <option value="">全部</option>
        <option value="dog">🐕 狗狗</option>
        <option value="cat">🐱 猫咪</option>
      </select>
      <input v-model="filters.city" placeholder="城市" class="filter-input" @input="loadPosts" />
      <select v-model="filters.type" @change="loadPosts">
        <option value="">全部类型</option>
        <option value="mate">找配偶</option>
        <option value="walk_buddy">找遛伴</option>
      </select>
    </div>

    <!-- 帖子列表 -->
    <div v-if="loading" class="loading-spinner">
      <div class="spinner"></div>
    </div>

    <div v-else class="posts-list">
      <div v-for="post in posts" :key="post.id" class="post-card card">
        <div class="post-images" v-if="post.photos?.length">
          <img :src="post.photos[0]" alt="宠物照片" />
        </div>
        <div class="post-body">
          <div class="post-header">
            <h3 class="post-title">{{ post.title }}</h3>
            <span class="post-badge">{{ post.post_type === 'mate' ? '💕找配偶' : post.post_type === 'walk_buddy' ? '🐕找遛伴' : '🐾都行' }}</span>
          </div>
          <p class="post-content">{{ post.content }}</p>
          <div class="post-meta">
            <span class="post-city">📍 {{ post.city }}</span>
            <span class="post-breed">{{ post.breed }}</span>
            <span class="post-gender">{{ post.pet_gender === 'male' ? '♂' : '♀' }}</span>
          </div>
          <div class="post-footer">
            <span class="post-author" @click="viewUser(post.user)">
              👤 {{ post.user?.nickname || '匿名' }}
            </span>
            <button class="btn btn-sm btn-outline" @click="viewUser(post.user)">
              查看主人
            </button>
          </div>
        </div>
      </div>

      <div v-if="!posts.length && !loading" class="empty-state">
        <div class="icon">📭</div>
        <h3>暂无帖子</h3>
        <p>快来发布第一条宠物相亲帖吧！</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { getPetPosts, createPetPost, recordVisit } from '@/lib/supabase'
import { compressImage, uploadImage } from '@/utils/imageCompress'
import { supabase } from '@/lib/supabase'
import { PET_INTRO_TEMPLATES, DOG_BREEDS, CAT_BREEDS } from '@/utils/textTemplates'

const router = useRouter()
const userStore = useUserStore()

const posts = ref([])
const loading = ref(true)
const showPostForm = ref(false)
const posting = ref(false)
const previewUrls = ref([])
const uploadedFiles = ref([])

const filters = ref({
  species: '',
  city: '',
  type: ''
})

const form = ref({
  post_type: 'both',
  species: 'dog',
  breed: '',
  pet_gender: 'unknown',
  city: '',
  title: '',
  content: ''
})

const breedOptions = computed(() => {
  return form.value.species === 'dog' ? DOG_BREEDS : form.value.species === 'cat' ? CAT_BREEDS : ['其他']
})

const quickTemplates = computed(() => {
  const templates = PET_INTRO_TEMPLATES[form.value.species] || PET_INTRO_TEMPLATES.generic
  const breedTpl = templates[form.value.breed]
  if (breedTpl) return breedTpl.slice(0, 3)
  return PET_INTRO_TEMPLATES.generic
})

onMounted(loadPosts)

async function loadPosts() {
  loading.value = true
  const { data } = await getPetPosts(filters.value)
  posts.value = data || []
  loading.value = false
}

function handleFileUpload(e) {
  const files = Array.from(e.target.files)
  uploadedFiles.value = files
  previewUrls.value = files.map(f => URL.createObjectURL(f))
}

async function submitPost() {
  if (!form.value.title || !form.value.content) {
    alert('请填写标题和介绍')
    return
  }

  posting.value = true
  try {
    // 上传照片（没有选照片则跳过）
    const photoUrls = []
    if (uploadedFiles.value && uploadedFiles.value.length > 0) {
      for (const file of uploadedFiles.value) {
        if (!file) continue
        const compressed = await compressImage(file)
        const { url } = await uploadImage(supabase, 'pet_photos', compressed, userStore.profileId)
        if (url) photoUrls.push(url)
      }
    }

    const { error } = await createPetPost({
      user_id: userStore.profileId,
      title: form.value.title,
      content: form.value.content,
      post_type: form.value.post_type,
      species: form.value.species,
      breed: form.value.breed,
      pet_gender: form.value.pet_gender,
      city: form.value.city,
      photos: photoUrls
    })

    if (error) {
      alert('发布失败: ' + error.message)
    } else {
      showPostForm.value = false
      form.value = { post_type: 'both', species: 'dog', breed: '', pet_gender: 'unknown', city: '', title: '', content: '' }
      previewUrls.value = []
      uploadedFiles.value = []
      loadPosts()
    }
  } catch (e) {
    alert('发布失败: ' + e.message)
  } finally {
    posting.value = false
  }
}

async function viewUser(user) {
  if (user?.id) {
    await recordVisit(user.id, userStore.profileId)
    router.push(`/profile/${user.id}`)
  }
}
</script>

<style scoped>
.pet-posts-page {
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

/* 发布表单 */
.post-form {
  margin: 0 16px 16px;
  animation: slideUp 0.3s ease;
}

.form-title {
  font-size: 16px;
  font-weight: 700;
  margin-bottom: 16px;
}

.form-row {
  display: flex;
  gap: 8px;
}

.half {
  flex: 1;
}

.radio-group {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.radio-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  cursor: pointer;
}

.radio-item input[type="radio"] {
  width: auto;
}

.template-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.template-btn {
  font-size: 12px;
  padding: 4px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg-warm);
}

.photo-preview {
  display: flex;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
}

.preview-img {
  width: 80px;
  height: 80px;
  object-fit: cover;
  border-radius: var(--radius-sm);
}

/* 筛选 */
.filter-bar {
  display: flex;
  gap: 8px;
  padding: 0 16px;
  margin-bottom: 12px;
}

.filter-bar select,
.filter-input {
  flex: 1;
  padding: 8px;
  font-size: 13px;
}

/* 帖子列表 */
.posts-list {
  padding: 0 16px;
}

.post-card {
  cursor: pointer;
  transition: all 0.2s;
}

.post-card:active {
  transform: scale(0.99);
}

.post-images {
  width: 100%;
  height: 180px;
  overflow: hidden;
  border-radius: var(--radius-sm);
  margin-bottom: 12px;
}

.post-images img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.post-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.post-title {
  font-size: 16px;
  font-weight: 700;
  flex: 1;
}

.post-badge {
  font-size: 12px;
  background: var(--color-bg-warm);
  padding: 2px 8px;
  border-radius: var(--radius-sm);
}

.post-content {
  font-size: 13px;
  color: var(--color-text-light);
  margin-bottom: 8px;
  line-height: 1.5;
}

.post-meta {
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: var(--color-text-lighter);
  margin-bottom: 8px;
}

.post-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.post-author {
  font-size: 13px;
  color: var(--color-text-light);
  cursor: pointer;
}
</style>
