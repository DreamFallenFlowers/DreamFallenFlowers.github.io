# 具身同行 · EmbodiedPeer 社群官网

一线具身智能研究者的开放同行网络总门户：集中展示群友「我们的工作」专栏，串联 EAI Wiki、具身红黑榜、微信公众号「具身同行」与 QQ 群 AI 助手「大肥鱼」。

## 一键部署到 GitHub Pages 根域名

1. 在 GitHub 上创建仓库 `DreamFallenFlowers/DreamFallenFlowers.github.io`（创建为与用户名同名的仓库即可直接占用根地址 `https://dreamfallenflowers.github.io/`）。
2. 将本目录推送至 `main` 分支：
   ```bash
   git init
   git branch -M main
   git add .
   git commit -m "feat: launch EmbodiedPeer portal with Community Works column"
   git remote add origin https://github.com/DreamFallenFlowers/DreamFallenFlowers.github.io.git
   git push -u origin main
   ```
3. 在仓库 `Settings → Pages → Build and deployment` 选择 **GitHub Actions**，等待约 1 分钟即可访问 `https://dreamfallenflowers.github.io/`。

## 自动化上墙闭环

- QQ 群友发送包含「我们的工作」的论文/项目宣传 → 大肥鱼（DeepSeek-V4.1-Flash）自动解析并直接同步更新 `data/works.json`（需在服务器 `/root/gpufree-data/qq-mp-bot/config/github-wiki.env` 配置具备仓库读写权限的 `GITHUB_TOKEN`）。
- 群主/管理员可随时在 QQ 群发送 `撤下工作 CWxxxx`（或自然语言“把工作 CWxxxx 撤下来”），自动从官网移除。
- 每次推送都会运行 `node scripts/validate-site.mjs` 校验数据完整性。
