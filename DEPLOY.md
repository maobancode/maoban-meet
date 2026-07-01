# 🚀 毛伴相遇 — 完整部署指南

## 一、技术栈总览

| 层 | 技术 | 说明 |
|------|------|------|
| 前端框架 | Vue 3 + Vite | SPA 单页应用 |
| 状态管理 | Pinia | 用户状态、会员判断 |
| 路由 | Vue Router 4 | 页面导航 |
| 数据库 | Supabase (PostgreSQL) | 用户、宠物、匹配、访客等 |
| 存储 | Supabase Storage | 用户图片 |
| 认证 | Supabase Auth | 邮箱+密码注册登录 |
| 部署 | Vercel | 前端托管 |

---

## 二、本地开发环境搭建

### 2.1 安装依赖

```bash
# 进入项目目录
cd maoban-meet

# 安装依赖
npm install
```

### 2.2 配置 Supabase 项目

1. 打开 [Supabase Dashboard](https://supabase.com) → **New Project**
2. 填写项目名称 `maoban-meet`，设置数据库密码
3. 创建完成后，进入 **Settings → API**，获取：
   - `Project URL`（类似 `https://xxxxxxxx.supabase.co`）
   - `anon public key`（匿名公钥）

### 2.3 配置 Supabase 数据库

1. 进入 Supabase Dashboard → **SQL Editor**
2. 打开 `maoban-meet/supabase/schema.sql`，**全部复制粘贴**到 SQL Editor
3. 点击 **Run** 执行建表
4. 再打开 `maoban-meet/supabase/rls_policies.sql`，同样复制粘贴执行

### 2.4 配置 Supabase Storage 存储桶

1. 进入 **Storage** → **Create bucket**
2. 名称：`pet_photos`
3. 勾选 **Public bucket**
4. 创建完成后进入 **policies** 标签页，确认已有公开访问权限

### 2.5 配置前端 Supabase 连接

打开 `src/lib/supabase.js`，修改第 8-9 行：

```javascript
const SUPABASE_URL = 'https://你的项目.supabase.co'    // 替换为你的 Project URL
const SUPABASE_ANON_KEY = '你的匿名公钥'                 // 替换为你的 anon key
```

### 2.6 开启邮箱认证（重要）

1. Supabase Dashboard → **Authentication → Providers**
2. 确保 **Email** 已启用
3. **DISABLE "Confirm email"**（否则用户需要验证邮箱才能登录，新手建议先关掉）
   - 进入 **Authentication → Settings**
   - 找到 **General → Confirm email**，关闭开关

### 2.7 启动本地开发

```bash
npm run dev
```

浏览器打开 `http://localhost:3000` 即可访问。

---

## 三、Vercel 一键部署（图文步骤）

### 3.1 注册 Vercel 账号

1. 打开 [vercel.com](https://vercel.com)
2. 使用 GitHub / GitLab / 邮箱注册
3. 推荐绑定 GitHub，方便自动部署

### 3.2 推送代码到 GitHub（或直接上传）

**方法 A：使用 Git 命令行**

```bash
# 在项目目录初始化 Git
cd maoban-meet
git init
git add .
git commit -m "init: 毛伴相遇 v1.0"

# 在 GitHub 创建仓库后关联
git remote add origin https://github.com/你的用户名/maoban-meet.git
git push -u origin main
```

**方法 B：Vercel 直接上传（最快）**

1. 登录 Vercel
2. 点击 **Add New → Project**
3. 选择 **Upload**
4. 将 `maoban-meet` 文件夹拖拽上传
5. 等待上传完成

### 3.3 Vercel 项目配置

1. 在 Vercel 导入项目后，配置如下：

| 配置项 | 值 |
|--------|-----|
| Framework Preset | **Vue.js** |
| Build Command | `npm run build` (自动识别) |
| Output Directory | `dist` (自动识别) |
| Node.js Version | **18.x** 或 20.x |

2. 无需设置环境变量（Supabase 配置已写在代码中）

3. 点击 **Deploy**，等待 1-2 分钟

### 3.4 访问你的网站

部署完成后，Vercel 会生成一个域名：

```
https://maoban-meet.vercel.app
```

你可以：
- 直接使用这个域名
- 绑定自己的自定义域名：**Settings → Domains**

---

## 四、部署后验证清单

| 检查项 | 预期结果 |
|--------|---------|
| 访问首页 | 自动跳转到 /login |
| 注册账号 | 邮箱+密码注册，跳转到资料页 |
| 完善资料 | 可保存昵称、城市、宠物信息 |
| 滑动匹配 | 左右滑动画流畅 |
| 访客记录 | 个人中心显示访客统计 |
| 会员升级 | 可查看套餐并模拟支付 |
| 会员访客权限 | 免费用户隐藏访客身份，会员可见 |

---

## 五、管理员操作教程

### 5.1 设置管理员

方法一：在 Supabase Database 中直接修改

```sql
-- 在 SQL Editor 中执行，将用户设为管理员
UPDATE public.user_profiles
SET is_admin = true
WHERE email = '你的管理员邮箱@example.com';
```

方法二：通过注册页面注册后，在 Supabase Table Editor 中编辑
1. Supabase → **Table Editor** → `user_profiles`
2. 找到你的用户行
3. 将 `is_admin` 列改为 `true`

### 5.2 管理员后台访问

登录后访问 `https://你的域名/admin` 即可进入管理后台

### 5.3 审核帖子

1. 管理员后台 → **帖子审核** 标签
2. 可隐藏违规帖子（前端不显示）
3. 也可直接删除

### 5.4 审核消息

1. 管理员后台 → **消息监控** 标签
2. 查看被标记的消息
3. 通过或删除

### 5.5 管理用户图片

1. Supabase Dashboard → **Storage** → `pet_photos`
2. 可手动删除违规图片

### 5.6 查看会员订单

管理员后台 → **会员订单** 标签
- 查看所有用户订单
- 可手动标记待支付订单为已支付

---

## 六、修改文案和价格

所有静态文案集中在 `src/utils/textTemplates.js`：

| 内容 | 变量名 | 说明 |
|------|--------|------|
| 宠物介绍模板 | `PET_INTRO_TEMPLATES` | 按品种分类 |
| 主人自我介绍 | `OWNER_INTRO_TEMPLATES` | 多风格 |
| 打招呼短句 | `GREETING_TEMPLATES` | 分类话题 |
| 会员套餐 | `MEMBER_PLANS` | 价格、权益 |
| 会员引导文案 | `MEMBER_UPSELL_TEXTS` | 弹窗内容 |
| 品种列表 | `DOG_BREEDS / CAT_BREEDS` | 下拉选项 |

直接编辑这些数组即可，修改后重新部署生效。

---

## 七、常见问题

### Q: 为什么注册后收不到验证邮件？
A: 在 Supabase Authentication → Settings 中关闭 "Confirm email" 选项。

### Q: 为什么图片上传失败？
A: 检查 Storage bucket 是否创建为 public，RLS 策略是否已执行。

### Q: 访客记录为什么看不到？
A: 免费用户只能看数字统计，需要登录会员账号才能查看完整访客详情。

### Q: 部署后页面空白/报错？
A: 检查 `src/lib/supabase.js` 中的 URL 和 KEY 是否正确配置。

### Q: 如何绑定自己的域名？
A: Vercel 项目设置 → Domains → 输入你的域名 → 按提示配置 DNS。
