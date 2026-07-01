import { createClient } from '@supabase/supabase-js'

// ============================================================
// 请替换为你的 Supabase 项目信息！
// 获取方式：Supabase Dashboard → Settings → API
// ============================================================
const SUPABASE_URL = 'https://bcqsnrmgmtwixpdisgzm.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJjcXNucm1nbXR3aXhwZGlzZ3ptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI4Mjk0NjMsImV4cCI6MjA5ODQwNTQ2M30.yCCD2tgshDoU7QHkBSoP6mMcry226BnzDvtOuTbQE2U'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

/**
 * 获取当前登录用户的 Supabase Auth 会话
 */
export async function getSession() {
  const { data, error } = await supabase.auth.getSession()
  if (error) {
    console.error('获取会话失败:', error)
    return null
  }
  return data?.session || null
}

/**
 * 注册（邮箱+密码）
 */
export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: window.location.origin + '/login'
    }
  })
  return { data, error }
}

/**
 * 登录
 */
export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })
  return { data, error }
}

/**
 * 退出
 */
export async function signOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}

// ============================================================
// 用户档案 CRUD
// ============================================================

/**
 * 创建用户档案（注册后自动调用）
 */
export async function createUserProfile(authId, email, nickname) {
  const { data, error } = await supabase
    .from('user_profiles')
    .insert({
      auth_id: authId,
      email,
      nickname: nickname || '萌友' + Math.random().toString(36).slice(2, 6)
    })
    .select()
    .single()
  return { data, error }
}

/**
 * 通过 auth_id 获取用户档案
 */
export async function getUserProfileByAuth(authId) {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('auth_id', authId)
    .single()
  return { data, error }
}

/**
 * 通过 id 获取用户档案
 */
export async function getUserProfileById(id) {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', id)
    .single()
  return { data, error }
}

/**
 * 更新用户档案
 */
export async function updateUserProfile(id, updates) {
  const { data, error } = await supabase
    .from('user_profiles')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  return { data, error }
}

// ============================================================
// 宠物档案
// ============================================================
export async function getPetProfiles(userId) {
  const { data, error } = await supabase
    .from('pet_profiles')
    .select('*')
    .eq('user_id', userId)
  return { data, error }
}

export async function createPetProfile(profile) {
  const { data, error } = await supabase
    .from('pet_profiles')
    .insert(profile)
    .select()
    .single()
  return { data, error }
}

export async function updatePetProfile(id, updates) {
  const { data, error } = await supabase
    .from('pet_profiles')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  return { data, error }
}

// ============================================================
// 访客记录
// ============================================================

/**
 * 记录一次访问（调用存储函数）
 */
export async function recordVisit(ownerId, visitorId) {
  const { error } = await supabase.rpc('record_visit', {
    p_owner_id: ownerId,
    p_visitor_id: visitorId
  })
  if (error) console.error('记录访客失败:', error)
}

/**
 * 获取访客统计摘要（免费用户可用）
 * 返回：{total_today, total_all, total_unique,异性高频访问提示}
 */
export async function getVisitorSummary(userId) {
  const { data, error } = await supabase
    .from('visitor_logs')
    .select('id, owner_id, visitor_id, visit_count, last_visit')
    .eq('owner_id', userId)

  if (error) return { summary: null, error }

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  // 获取访客的性别信息
  const visitorIds = [...new Set(data.map(v => v.visitor_id))]
  const { data: visitors } = await supabase
    .from('user_profiles')
    .select('id, gender')
    .in('id', visitorIds)

  const genderMap = {}
  if (visitors) {
    visitors.forEach(v => { genderMap[v.id] = v.gender })
  }

  let todayCount = 0
  let maleCount = 0
  let femaleCount = 0

  data.forEach(v => {
    const last = new Date(v.last_visit)
    if (last >= todayStart) {
      todayCount += v.visit_count
    }
    const g = genderMap[v.visitor_id] || 'secret'
    if (g === 'male') maleCount++
    else if (g === 'female') femaleCount++
  })

  const totalUnique = data.length
  const totalVisits = data.reduce((sum, v) => sum + v.visit_count, 0)
  const oppositeGenderHint = maleCount > 0 || femaleCount > 0

  return {
    summary: {
      today_count: todayCount,
      total_unique: totalUnique,
      total_visits: totalVisits,
      male_count: maleCount,
      female_count: femaleCount,
      opposite_hint: oppositeGenderHint
    },
    error: null
  }
}

/**
 * 获取完整访客列表（仅会员）
 */
export async function getVisitorDetails(userId) {
  const { data, error } = await supabase
    .from('visitor_logs')
    .select(`
      id,
      visit_count,
      first_visit,
      last_visit,
      visitor:visitor_id (
        id, nickname, avatar_url, gender, city,
        pet_profiles (name, breed, species, pet_photos)
      )
    `)
    .eq('owner_id', userId)
    .order('last_visit', { ascending: false })

  return { data, error }
}

// ============================================================
// 滑动匹配
// ============================================================

/**
 * 记录滑动操作
 */
export async function recordSwipe(fromUserId, toUserId, action) {
  const { data, error } = await supabase
    .from('swipe_actions')
    .insert({ from_user_id: fromUserId, to_user_id: toUserId, action })
    .select()
    .single()
  return { data, error }
}

/**
 * 检查是否双向匹配（对方也喜欢我）
 */
export async function checkMutualMatch(userAId, userBId) {
  const { data, error } = await supabase
    .from('swipe_actions')
    .select('id')
    .eq('from_user_id', userBId)
    .eq('to_user_id', userAId)
    .eq('action', 'like')
    .maybeSingle()
  return { isMutual: !!data, error }
}

/**
 * 创建匹配记录
 */
export async function createMatch(userAId, userBId) {
  const { data, error } = await supabase
    .from('matches')
    .insert({ user_a_id: userAId, user_b_id: userBId })
    .select()
    .single()
  return { data, error }
}

/**
 * 获取今日已滑动数量
 */
export async function getTodaySwipeCount(userId) {
  const today = new Date().toISOString().split('T')[0]
  const { count, error } = await supabase
    .from('swipe_actions')
    .select('id', { count: 'exact', head: true })
    .eq('from_user_id', userId)
    .gte('created_at', today)
  return { count: count || 0, error }
}

/**
 * 获取推荐的匹配用户列表（排除已滑动过的）
 */
export async function getRecommendUsers(userId, limit = 20) {
  // 先获取已滑动过的用户 ID
  const { data: swiped } = await supabase
    .from('swipe_actions')
    .select('to_user_id')
    .eq('from_user_id', userId)

  const excludeIds = swiped ? swiped.map(s => s.to_user_id) : []
  excludeIds.push(userId) // 排除自己

  const { data, error } = await supabase
    .from('user_profiles')
    .select(`
      id, nickname, avatar_url, gender, city, birth_date, single_status,
      pet_years, hobbies, bio_template,
      pet_profiles (id, name, breed, species, pet_gender, age_years, personality, pet_photos)
    `)
    .not('id', 'in', `(${excludeIds.join(',')})`)
    .limit(limit)

  return { data, error }
}

// ============================================================
// 私信
// ============================================================

/**
 * 获取用户的所有匹配
 */
export async function getMyMatches(userId) {
  const { data, error } = await supabase
    .from('matches')
    .select(`
      id, created_at,
      user_a:user_a_id (id, nickname, avatar_url, city),
      user_b:user_b_id (id, nickname, avatar_url, city)
    `)
    .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
    .order('created_at', { ascending: false })

  return { data, error }
}

/**
 * 获取某匹配的聊天记录
 */
export async function getMessages(matchId) {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('match_id', matchId)
    .order('created_at', { ascending: true })
  return { data, error }
}

/**
 * 发送消息
 */
export async function sendMessage(matchId, senderId, receiverId, content) {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      match_id: matchId,
      sender_id: senderId,
      receiver_id: receiverId,
      content
    })
    .select()
    .single()
  return { data, error }
}

// ============================================================
// 会员状态检查
// ============================================================

export async function checkMemberStatus(userId) {
  const { data, error } = await supabase
    .from('member_orders')
    .select('plan_type, valid_from, valid_until, status')
    .eq('user_id', userId)
    .eq('status', 'paid')
    .or(`valid_until.is.null,valid_until.gt.${new Date().toISOString()}`)
    .order('valid_until', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (data) return { isMember: true, plan: data, error: null }
  return { isMember: false, plan: null, error }
}

/**
 * 创建会员订单（支付后调用）
 */
export async function createMemberOrder(userId, planType, amount, channel = 'wechat') {
  const now = new Date()
  let validUntil

  switch (planType) {
    case 'weekly': validUntil = new Date(now.getTime() + 7 * 86400000); break
    case 'monthly': validUntil = new Date(now.getTime() + 30 * 86400000); break
    case 'yearly': validUntil = new Date(now.getTime() + 365 * 86400000); break
    case 'lifetime': validUntil = null; break
    default: validUntil = new Date(now.getTime() + 30 * 86400000)
  }

  const { data, error } = await supabase
    .from('member_orders')
    .insert({
      user_id: userId,
      plan_type: planType,
      amount,
      pay_channel: channel,
      status: 'paid',
      valid_from: now.toISOString(),
      valid_until: validUntil?.toISOString() || null
    })
    .select()
    .single()
  return { data, error }
}

// ============================================================
// 宠物帖子
// ============================================================
export async function getPetPosts(filters = {}) {
  let query = supabase
    .from('pet_posts')
    .select(`
      *,
      user:user_id (id, nickname, avatar_url, city),
      pet:pet_id (name, breed, species, pet_photos)
    `)
    .eq('status', 'active')

  if (filters.city) query = query.eq('city', filters.city)
  if (filters.species) query = query.eq('species', filters.species)
  if (filters.breed) query = query.ilike('breed', `%${filters.breed}%`)

  query = query.order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false })

  const { data, error } = await query
  return { data, error }
}

export async function createPetPost(post) {
  const { data, error } = await supabase
    .from('pet_posts')
    .insert(post)
    .select()
    .single()
  return { data, error }
}

// ============================================================
// 遛宠活动
// ============================================================
export async function getWalkActivities(city = '') {
  let query = supabase
    .from('walk_activities')
    .select(`
      *,
      organizer:organizer_id (id, nickname, avatar_url),
      participants:walk_participants (id, user_id)
    `)
    .eq('status', 'open')
    .gte('meet_time', new Date().toISOString())
    .order('meet_time', { ascending: true })

  if (city) query = query.eq('city', city)

  const { data, error } = await query
  return { data, error }
}

export async function createWalkActivity(activity) {
  const { data, error } = await supabase
    .from('walk_activities')
    .insert(activity)
    .select()
    .single()
  return { data, error }
}

export async function joinWalkActivity(activityId, userId, petId) {
  const { data, error } = await supabase
    .from('walk_participants')
    .insert({ activity_id: activityId, user_id: userId, pet_id: petId })
    .select()
    .single()
  return { data, error }
}
