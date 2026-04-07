# 🚀 Aptitude Quiz - Deployment Guide

Deploy your quiz app so it works on **mobile** and **anywhere on the internet**!

## Method: Deploy on Render.com (FREE)

### Step 1: Create GitHub Repo

1. Go to **[github.com/new](https://github.com/new)**
2. Repository name: `aptitude-quiz`
3. Keep it **Public**
4. Click **"Create repository"**
5. You'll see a page with setup instructions — **copy the HTTPS URL** (it looks like: `https://github.com/YOUR-USERNAME/aptitude-quiz.git`)

### Step 2: Push Code to GitHub

Open your terminal (in the QUIZ folder) and run these commands one by one:

```bash
git remote add origin https://github.com/SUMITCHATUR/aptitude-quiz.git
git branch -M main
git push -u origin main
```



### Step 3: Deploy on Render.com

1. Go to **[render.com](https://render.com)** → Sign up with GitHub
2. Click **"New +"** → **"Web Service"**
3. Connect your **`aptitude-quiz`** repository
4. Fill these settings:

| Setting | Value |
|---|---|
| **Name** | `aptitude-quiz` |
| **Region** | Singapore (closest to India) |
| **Branch** | `main` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Plan** | Free |

5. Click **"Create Web Service"**
6. Wait 2-3 minutes for deployment

### Step 4: You're Live! 🎉

Your app will be available at:
- **Quiz**: `https://aptitude-quiz.onrender.com`
- **Admin**: `https://aptitude-quiz.onrender.com/admin`
- **Admin Password**: `admin@quiz2026`

> [!NOTE]
> The URL might be slightly different (like `aptitude-quiz-xxxx.onrender.com`). Render will show you the exact URL.

---

## 📱 Mobile Access

Once deployed, just share the Render URL! Anyone can open it on their phone browser.

## ⚠️ Important Notes

> [!WARNING]
> The free Render plan uses a file-based storage system. Data will **reset** when the server restarts (which happens after 15 min of inactivity on the free plan). For permanent data storage, you'd need to connect a database like MongoDB Atlas (free tier).

> [!TIP]
> To keep the server always running, you can upgrade to Render's paid plan ($7/month), or use a free uptime monitor like [UptimeRobot](https://uptimerobot.com) to ping your URL every 14 minutes.
