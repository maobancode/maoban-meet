/**
 * 权限判断工具函数
 * 集中管理免费用户与会员的权限差异
 */

/**
 * 检查用户是否可以使用滑动匹配
 * @param {object} userStore - Pinia user store
 * @returns {{ allowed: boolean, reason: string, limit: number|null }}
 */
export function canSwipe(userStore) {
  if (!userStore.isLoggedIn) {
    return { allowed: false, reason: '请先登录', limit: 0 }
  }
  if (userStore.isMember) {
    return { allowed: true, reason: '', limit: null }
  }
  // 免费用户每日10次
  return { allowed: true, reason: '每日限10次', limit: 10 }
}

/**
 * 检查是否可以发送私信
 */
export function canMessage(userStore) {
  if (!userStore.isLoggedIn) {
    return { allowed: false, reason: '请先登录', limit: 0 }
  }
  if (!userStore.profile) {
    return { allowed: false, reason: '请完善资料', limit: 0 }
  }
  if (userStore.isMember) {
    return { allowed: true, reason: '', limit: null }
  }
  return { allowed: true, reason: '每日限3条', limit: 3 }
}

/**
 * 检查是否可以发布宠物相亲帖
 */
export function canPost(userStore) {
  if (!userStore.isLoggedIn) {
    return { allowed: false, reason: '请先登录', limit: 0 }
  }
  if (userStore.isMember) {
    return { allowed: true, reason: '', limit: null }
  }
  return { allowed: true, reason: '每日限1条', limit: 1 }
}

/**
 * 检查是否可以查看访客详情
 * ⚠️ 核心限制：仅会员可查看完整访客列表
 */
export function canViewVisitors(userStore) {
  if (!userStore.isLoggedIn) {
    return { allowed: false, reason: '请先登录', detail: false }
  }
  if (userStore.isMember) {
    return { allowed: true, reason: '', detail: true }
  }
  // 免费用户只能看数字统计
  return { allowed: true, reason: '仅显示访客统计', detail: false }
}

/**
 * 检查是否可以看到完整的心动列表
 */
export function canViewLikes(userStore) {
  if (userStore.isMember) {
    return { allowed: true, detail: true }
  }
  return { allowed: true, detail: false }
}

/**
 * 获取免费用户每日可用的滑动次数
 */
export const FREE_SWIPE_LIMIT = 10

/**
 * 获取免费用户每日可用的私信次数
 */
export const FREE_MESSAGE_LIMIT = 3

/**
 * 获取免费用户每日可用的发帖次数
 */
export const FREE_POST_LIMIT = 1
