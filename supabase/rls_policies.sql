-- ============================================================
-- Supabase 行级安全（RLS）权限配置
-- 执行位置：Supabase Dashboard → SQL Editor → 新查询 → 粘贴运行
-- ============================================================

-- 1. user_profiles
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "任何人都可查看公开档案"
  ON public.user_profiles FOR SELECT
  USING (true);
CREATE POLICY "用户自己更新自己的档案"
  ON public.user_profiles FOR UPDATE
  USING (auth.uid() = auth_id);
CREATE POLICY "允许注册时创建档案"
  ON public.user_profiles FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' OR auth.role() IS NULL);

-- 2. pet_profiles
ALTER TABLE public.pet_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "所有人可看宠物档案"
  ON public.pet_profiles FOR SELECT USING (true);
CREATE POLICY "用户管理自己的宠物"
  ON public.pet_profiles FOR ALL
  USING (user_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid()));

-- 3. pet_posts
ALTER TABLE public.pet_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "所有人可看帖子"
  ON public.pet_posts FOR SELECT USING (true);
CREATE POLICY "用户管理自己的帖子"
  ON public.pet_posts FOR ALL
  USING (user_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid()));

-- 4. swipe_actions
ALTER TABLE public.swipe_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "用户查看自己的滑动记录"
  ON public.swipe_actions FOR SELECT
  USING (from_user_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid())
      OR to_user_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid()));
CREATE POLICY "用户插入自己的滑动"
  ON public.swipe_actions FOR INSERT
  WITH CHECK (from_user_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid()));

-- 5. matches
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "匹配双方可见"
  ON public.matches FOR SELECT
  USING (user_a_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid())
      OR user_b_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid()));

-- 6. messages
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "用户查看自己的消息"
  ON public.messages FOR SELECT
  USING (sender_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid())
      OR receiver_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid()));
CREATE POLICY "用户发送消息"
  ON public.messages FOR INSERT
  WITH CHECK (sender_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid()));

-- 7. visitor_logs ⭐ 核心：仅会员可查看详情
ALTER TABLE public.visitor_logs ENABLE ROW LEVEL SECURITY;
-- 插入：谁访问了谁，自动记录
CREATE POLICY "系统记录访客"
  ON public.visitor_logs FOR INSERT
  WITH CHECK (visitor_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid())
           OR owner_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid()));
-- 查询：仅被访问者（owner）可查看，且必须为会员
CREATE POLICY "仅会员可查看访客详情"
  ON public.visitor_logs FOR SELECT
  USING (
    owner_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid())
    AND (
      EXISTS (
        SELECT 1 FROM public.member_orders
        WHERE user_id = owner_id
          AND status = 'paid'
          AND (valid_until IS NULL OR valid_until > NOW())
      )
      OR
      (SELECT is_admin FROM public.user_profiles WHERE id = owner_id)
    )
  );

-- 8. member_orders
ALTER TABLE public.member_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "用户看自己的订单"
  ON public.member_orders FOR SELECT
  USING (user_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid()));
CREATE POLICY "管理员看所有订单"
  ON public.member_orders FOR SELECT
  USING ((SELECT is_admin FROM public.user_profiles WHERE auth_id = auth.uid()));

-- 9. walk_activities
ALTER TABLE public.walk_activities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "所有人看活动"
  ON public.walk_activities FOR SELECT USING (true);
CREATE POLICY "用户管理自己的活动"
  ON public.walk_activities FOR ALL
  USING (organizer_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid()));

-- 10. walk_participants
ALTER TABLE public.walk_participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "所有人看参与"
  ON public.walk_participants FOR SELECT USING (true);
CREATE POLICY "用户报名/取消"
  ON public.walk_participants FOR ALL
  USING (user_id IN (SELECT id FROM public.user_profiles WHERE auth_id = auth.uid()));

-- 11. admin_logs
ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "管理员看日志"
  ON public.admin_logs FOR SELECT
  USING ((SELECT is_admin FROM public.user_profiles WHERE auth_id = auth.uid()));
CREATE POLICY "管理员写日志"
  ON public.admin_logs FOR INSERT
  WITH CHECK ((SELECT is_admin FROM public.user_profiles WHERE auth_id = auth.uid()));

-- ============================================================
-- 存储桶配置
-- ============================================================
-- 在 Supabase Dashboard → Storage → Create bucket
-- 名称：pet_photos
-- 公开访问（Public bucket）：开启
-- 然后执行以下 SQL 设置权限：

-- 允许认证用户上传
CREATE POLICY "用户上传宠物照片"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'pet_photos'
    AND auth.role() = 'authenticated'
  );

-- 任何人可查看
CREATE POLICY "公开查看宠物照片"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'pet_photos');

-- 上传者可删除
CREATE POLICY "上传者删除照片"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'pet_photos'
    AND auth.uid() = owner
  );
