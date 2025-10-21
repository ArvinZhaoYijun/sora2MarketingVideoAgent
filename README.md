# Sora2 Marketing Video Agent

一个基于 AI 的产品营销视频生成平台，用户可以通过粘贴亚马逊或 Shopify 商品链接，自动生成专业的营销视频。

## 功能特性

### 核心功能
- **🔗 商品链接解析**: 支持 Amazon 和 Shopify 产品链接自动解析
- **✨ AI 脚本生成**: 使用 OpenAI GPT-4 生成多样化的视频脚本
- **🎬 视频生成**: 集成 Sora2 API 生成高质量营销视频
- **💧 水印处理**: 自动为免费用户添加水印，VIP 用户获得无水印版本
- **📊 多分辨率**: 提供低分辨率预览和高清下载选项

### VIP 会员系统
- **会员等级**: FREE、BASIC、PRO、ENTERPRISE
- **次数限制**: 基于月度的视频生成次数限制
- **积分体系**: 支持购买额外积分
- **定价灵活**: 可配置的定价方案（待定具体数值）

### 技术亮点
- **全栈 TypeScript**: 类型安全，开发效率高
- **Next.js 14**: 最新的 App Router，性能优化
- **Prisma ORM**: 类型安全的数据库访问
- **NextAuth**: 完整的用户认证系统
- **Stripe 支付**: 集成国际支付解决方案

## 技术栈

### 前端
- **框架**: Next.js 14 (React 18)
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **状态管理**: React Hooks
- **认证**: NextAuth.js

### 后端
- **框架**: Next.js API Routes
- **数据库**: PostgreSQL
- **ORM**: Prisma
- **认证**: NextAuth.js + JWT

### 第三方服务
- **AI 脚本**: OpenAI GPT-4
- **视频生成**: Sora2 API
- **视频处理**: FFmpeg
- **存储**: AWS S3 / 阿里云 OSS
- **支付**: Stripe

## 项目结构

```
sora2MarketingVideoAgent/
├── app/                          # Next.js App Router
│   ├── api/                      # API 路由
│   │   ├── auth/                 # 认证相关 API
│   │   ├── products/             # 产品解析 API
│   │   ├── scripts/              # 脚本生成 API
│   │   ├── videos/               # 视频生成 API
│   │   └── payment/              # 支付相关 API
│   ├── login/                    # 登录页面
│   ├── register/                 # 注册页面
│   ├── pricing/                  # 定价页面
│   ├── layout.tsx                # 全局布局
│   └── page.tsx                  # 首页
├── lib/                          # 核心业务逻辑
│   ├── parsers/                  # 商品链接解析器
│   │   ├── amazon.ts             # Amazon 解析
│   │   ├── shopify.ts            # Shopify 解析
│   │   └── index.ts              # 统一导出
│   ├── ai/                       # AI 相关
│   │   └── script-generator.ts   # 视频脚本生成
│   ├── video/                    # 视频处理
│   │   ├── sora2-client.ts       # Sora2 API 客户端
│   │   └── processor.ts          # 视频处理（水印、压缩）
│   ├── storage/                  # 存储服务
│   │   └── s3.ts                 # S3 存储客户端
│   ├── auth/                     # 认证工具
│   │   └── password.ts           # 密码加密验证
│   ├── vip/                      # VIP 系统
│   │   └── manager.ts            # VIP 管理器
│   └── db.ts                     # Prisma 客户端
├── prisma/
│   └── schema.prisma             # 数据库模型
├── types/
│   └── next-auth.d.ts            # TypeScript 类型定义
├── .env.example                  # 环境变量示例
├── package.json                  # 依赖配置
└── README.md                     # 项目文档
```

## 快速开始

### 环境要求
- Node.js 18+
- PostgreSQL 14+
- FFmpeg (用于视频处理)

### 安装步骤

1. **克隆项目**
```bash
git clone <repository-url>
cd sora2MarketingVideoAgent
```

2. **安装依赖**
```bash
npm install
```

3. **配置环境变量**
```bash
cp .env.example .env
```

编辑 `.env` 文件，填写以下必需的环境变量：

```env
# 数据库
DATABASE_URL="postgresql://username:password@localhost:5432/sora2_marketing"

# NextAuth
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"

# OpenAI (脚本生成)
OPENAI_API_KEY="sk-..."

# Sora2 API
SORA2_API_KEY="your-sora2-api-key"
SORA2_API_URL="https://api.sora2.com/v1"

# AWS S3
STORAGE_PROVIDER="s3"
AWS_ACCESS_KEY_ID="your-access-key"
AWS_SECRET_ACCESS_KEY="your-secret-key"
AWS_REGION="us-east-1"
AWS_BUCKET_NAME="sora2-videos"

# Stripe
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."
```

4. **初始化数据库**
```bash
npx prisma db push
npx prisma generate
```

5. **启动开发服务器**
```bash
npm run dev
```

访问 http://localhost:3000

## 使用流程

### 用户端

1. **注册/登录**
   - 访问首页点击 "Sign Up" 注册账号
   - 或使用已有账号登录

2. **生成视频**
   - 在首页粘贴 Amazon 或 Shopify 产品链接
   - 系统自动解析产品信息
   - AI 生成多个视频脚本
   - 选择脚本生成视频

3. **预览与下载**
   - 免费用户：查看低分辨率带水印预览
   - VIP 用户：下载高清无水印视频

4. **升级 VIP**
   - 访问定价页面选择合适的套餐
   - 通过 Stripe 完成支付
   - 立即获得 VIP 权限

### API 工作流程

```
1. POST /api/products/parse
   输入: { url: "https://amazon.com/..." }
   输出: { product: {...} }

2. POST /api/scripts/generate
   输入: { productId: "xxx", count: 3 }
   输出: { scripts: [...] }

3. POST /api/videos/generate
   输入: { scriptId: "xxx" }
   输出: { video: { id, jobId, status } }

4. GET /api/videos/{id}/status
   输出: { video: { status, previewUrl, ... } }
```

## 数据库模型

### 核心表

- **User**: 用户信息、VIP 状态、积分
- **Product**: 解析的商品信息
- **Script**: AI 生成的视频脚本
- **Video**: 生成的视频记录
- **Payment**: 支付记录
- **VIPPlan**: VIP 套餐配置

详见 `prisma/schema.prisma`

## VIP 定价方案

| 套餐 | 月费 | 视频数量 | 脚本数 | 其他权益 |
|------|------|----------|--------|----------|
| FREE | $0 | 60/月 (2/天) | 3 | 低分辨率、带水印 |
| BASIC | $29 | 50/月 | 5 | HD、无水印 |
| PRO | $99 | 100/月 | 10 | HD/4K、API访问、批量处理 |
| ENTERPRISE | $299 | 500/月 | 20 | 全部功能、专属支持 |

*具体数值可通过环境变量和数据库配置调整*

## 部署

### Vercel 部署（推荐）

1. **准备**
   - 确保代码推送到 GitHub
   - 准备 PostgreSQL 数据库（推荐 Neon、Supabase）

2. **部署**
   - 在 Vercel 导入项目
   - 配置环境变量
   - 自动部署

3. **配置**
   - 设置自定义域名
   - 配置 Stripe Webhook

### Docker 部署

```bash
# 构建镜像
docker build -t sora2-video-agent .

# 运行容器
docker run -p 3000:3000 --env-file .env sora2-video-agent
```

### 传统服务器部署

```bash
# 构建生产版本
npm run build

# 启动服务
npm start

# 使用 PM2
pm2 start npm --name "sora2-agent" -- start
```

## 配置说明

### 环境变量

| 变量名 | 说明 | 示例 |
|--------|------|------|
| DATABASE_URL | PostgreSQL 连接字符串 | postgresql://... |
| NEXTAUTH_SECRET | NextAuth 加密密钥 | 随机字符串 |
| OPENAI_API_KEY | OpenAI API 密钥 | sk-... |
| SORA2_API_KEY | Sora2 API 密钥 | your-key |
| AWS_ACCESS_KEY_ID | AWS 访问密钥 | AKIA... |
| STRIPE_SECRET_KEY | Stripe 密钥 | sk_... |

### 限制配置

通过环境变量调整：

```env
MAX_SCRIPTS_PER_PRODUCT=5
FREE_USER_DAILY_LIMIT=2
VIP_MONTHLY_LIMIT=100
WATERMARK_TEXT="Sora2 Video - Get VIP"
LOW_RES_WIDTH=640
LOW_RES_HEIGHT=360
```

## 开发指南

### 添加新的商品平台

1. 在 `lib/parsers/` 创建新的解析器
2. 实现 `parse()` 函数返回标准格式
3. 在 `lib/parsers/index.ts` 注册

### 自定义 VIP 套餐

1. 修改 `prisma/schema.prisma` 中的 VIPPlan 模型
2. 运行 `npx prisma db push`
3. 在数据库中插入新套餐数据
4. 更新前端 `app/pricing/page.tsx`

### API 扩展

在 `app/api/` 下创建新的路由文件即可，Next.js 会自动识别。

## 故障排查

### 常见问题

**Q: 视频生成失败？**
- 检查 Sora2 API 密钥是否正确
- 查看 API 配额是否用尽
- 检查网络连接

**Q: 无法解析商品？**
- 确认 URL 格式正确
- 某些网站可能有反爬虫机制
- 检查网络代理设置

**Q: 支付失败？**
- 验证 Stripe 密钥配置
- 检查 Webhook 设置
- 查看 Stripe Dashboard 日志

### 日志查看

```bash
# 开发环境
npm run dev

# 生产环境
pm2 logs sora2-agent

# 数据库日志
npx prisma studio
```

## 安全建议

1. **环境变量**: 永远不要提交 `.env` 文件到 Git
2. **API 密钥**: 定期轮换所有 API 密钥
3. **数据库**: 使用强密码，启用 SSL 连接
4. **HTTPS**: 生产环境必须使用 HTTPS
5. **限流**: 考虑添加 API 限流保护

## 贡献指南

欢迎提交 Issue 和 Pull Request！

## 许可证

[MIT License](LICENSE)

## 联系方式

- 问题反馈: GitHub Issues
- 商务合作: business@example.com

---

**注意**:
- 本项目中的 Sora2 API 为示例，需要替换为实际的视频生成 API
- 具体的 VIP 定价和限制需要根据实际业务需求调整
- 部署前请仔细配置所有环境变量
