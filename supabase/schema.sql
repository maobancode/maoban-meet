-- ============================================================
-- 毛伴相遇 — Supabase 完整建表 SQL
-- 执行位置：Supabase Dashboard → SQL Editor → 新建查询 → 粘贴运行
-- ============================================================

-- 0. 启用 UUID 扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. 用户档案表（扩展 Supabase auth.users）
-- ============================================================
CREATE TABLE public.user_profiles (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_id       UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT UNIQUE NOT NULL,
  nickname      TEXT NOT NULL DEFAULT '萌友' || substr(md5(random()::text), 1, 4),
  avatar_url    TEXT,
  gender        TEXT CHECK (gender IN ('male', 'female', 'secret')) DEFAULT 'secret',
  birth_date    DATE,
  city          TEXT DEFAULT '',
  single_status TEXT CHECK (single_status IN ('single', 'dating', 'married', 'secret')) DEFAULT 'secret',
  pet_years     INTEGER DEFAULT 0,
  hobbies       TEXT[] DEFAULT '{}',
  love_intent   TEXT CHECK (love_intent IN ('want', 'open', 'no', 'secret')) DEFAULT 'secret',
  bio_template  TEXT DEFAULT '',
  is_admin      BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 触发 updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER trg_user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- 2. 宠物档案表
-- ============================================================
CREATE TABLE public.pet_profiles (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  name          TEXT NOT NULL DEFAULT '我的毛孩子',
  species       TEXT CHECK (species IN ('dog', 'cat', 'other')) NOT NULL,
  breed         TEXT NOT NULL DEFAULT '',
  pet_gender    TEXT CHECK (pet_gender IN ('male', 'female', 'unknown')) DEFAULT 'unknown',
  age_years     INTEGER DEFAULT 0,
  vaccinated    BOOLEAN DEFAULT FALSE,
  neutered      BOOLEAN DEFAULT FALSE,
  personality   TEXT[] DEFAULT '{}',
  walk_schedule TEXT DEFAULT '',
  pet_photos    TEXT[] DEFAULT '{}',
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER trg_pet_profiles_updated_at
  BEFORE UPDATE ON public.pet_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- 3. 宠物相亲帖（引流入口）
-- ============================================================
CREATE TABLE public.pet_posts (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  pet_id        UUID REFERENCES public.pet_profiles(id) ON DELETE SET NULL,
  title         TEXT NOT NULL,
  content       TEXT NOT NULL,
  post_type     TEXT CHECK (post_type IN ('mate', 'walk_buddy', 'both')) DEFAULT 'both',
  species       TEXT CHECK (species IN ('dog', 'cat', 'other')) NOT NULL,
  breed         TEXT DEFAULT '',
  pet_gender    TEXT CHECK (pet_gender IN ('male', 'female', 'unknown')) DEFAULT 'unknown',
  city          TEXT NOT NULL DEFAULT '',
  photos        TEXT[] DEFAULT '{}',
  is_pinned     BOOLEAN DEFAULT FALSE,
  status        TEXT CHECK (status IN ('active', 'closed', 'hidden')) DEFAULT 'active',
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER trg_pet_posts_updated_at
  BEFORE UPDATE ON public.pet_posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- 4. 左右滑匹配记录
-- ============================================================
CREATE TABLE public.swipe_actions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_user_id  UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  to_user_id    UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  action        TEXT CHECK (action IN ('like', 'pass')) NOT NULL,
  swipe_date    DATE DEFAULT CURRENT_DATE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 每人每天对同一人只能操作一次
CREATE UNIQUE INDEX idx_swipe_daily_unique
  ON public.swipe_actions(from_user_id, to_user_id, swipe_date);

-- ============================================================
-- 5. 匹配成功表（双向like触发）
-- ============================================================
CREATE TABLE public.matches (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_a_id     UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  user_b_id     UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_a_id, user_b_id)
);

-- ============================================================
-- 6. 私信聊天表（匹配成功后可发信）
-- ============================================================
CREATE TABLE public.messages (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id      UUID REFERENCES public.matches(id) ON DELETE CASCADE,
  sender_id     UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  receiver_id   UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  content       TEXT NOT NULL,
  has_image     BOOLEAN DEFAULT FALSE,
  image_url     TEXT,
  is_audited    BOOLEAN DEFAULT FALSE,
  is_flagged    BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 7. 访客记录表（核心付费功能）
-- ============================================================
CREATE TABLE public.visitor_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id      UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  visitor_id    UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  visit_count   INTEGER DEFAULT 1,
  first_visit   TIMESTAMPTZ DEFAULT NOW(),
  last_visit    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(owner_id, visitor_id)
);

-- 每次访问更新计数
CREATE OR REPLACE FUNCTION record_visit(p_owner_id UUID, p_visitor_id UUID)
RETURNS void AS $$
BEGIN
  INSERT INTO public.visitor_logs (owner_id, visitor_id, visit_count, first_visit, last_visit)
  VALUES (p_owner_id, p_visitor_id, 1, NOW(), NOW())
  ON CONFLICT (owner_id, visitor_id)
  DO UPDATE SET
    visit_count = visitor_logs.visit_count + 1,
    last_visit = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- 8. 会员订单表
-- ============================================================
CREATE TABLE public.member_orders (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  plan_type     TEXT CHECK (plan_type IN ('weekly', 'monthly', 'yearly', 'lifetime')) NOT NULL,
  amount        DECIMAL(10,2) NOT NULL,
  pay_channel   TEXT DEFAULT 'wechat',
  status        TEXT CHECK (status IN ('pending', 'paid', 'expired')) DEFAULT 'pending',
  valid_from    TIMESTAMPTZ,
  valid_until   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER trg_member_orders_updated_at
  BEFORE UPDATE ON public.member_orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- 9. 遛宠活动表
-- ============================================================
CREATE TABLE public.walk_activities (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organizer_id  UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT DEFAULT '',
  location      TEXT NOT NULL,
  city          TEXT NOT NULL DEFAULT '',
  meet_time     TIMESTAMPTZ NOT NULL,
  suitable_for  TEXT[] DEFAULT '{}',  -- 适合品种
  max_participants INTEGER DEFAULT 20,
  status        TEXT CHECK (status IN ('open', 'full', 'cancelled', 'done')) DEFAULT 'open',
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER trg_walk_activities_updated_at
  BEFORE UPDATE ON public.walk_activities
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- 10. 活动参与表
-- ============================================================
CREATE TABLE public.walk_participants (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  activity_id   UUID NOT NULL REFERENCES public.walk_activities(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  pet_id        UUID REFERENCES public.pet_profiles(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(activity_id, user_id)
);

-- ============================================================
-- 11. 收藏/帖子收藏
-- ============================================================
CREATE TABLE public.favorites (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  post_id       UUID REFERENCES public.pet_posts(id) ON DELETE CASCADE,
  target_id     UUID, -- 可收藏人
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 12. 管理员日志（审核操作记录）
-- ============================================================
CREATE TABLE public.admin_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id      UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  action        TEXT NOT NULL,
  target_type   TEXT NOT NULL,
  target_id     UUID,
  detail        TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 索引（优化查询性能）
-- ============================================================
CREATE INDEX idx_visitor_logs_owner ON public.visitor_logs(owner_id);
CREATE INDEX idx_visitor_logs_visitor ON public.visitor_logs(visitor_id);
CREATE INDEX idx_swipe_from ON public.swipe_actions(from_user_id);
CREATE INDEX idx_swipe_to ON public.swipe_actions(to_user_id);
CREATE INDEX idx_messages_match ON public.messages(match_id);
CREATE INDEX idx_pet_posts_city ON public.pet_posts(city);
CREATE INDEX idx_pet_posts_status ON public.pet_posts(status);
CREATE INDEX idx_member_orders_user ON public.member_orders(user_id);
CREATE INDEX idx_walk_activities_city ON public.walk_activities(city);
CREATE INDEX idx_walk_activities_status ON public.walk_activities(status);
