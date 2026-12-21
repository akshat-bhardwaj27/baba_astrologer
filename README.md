# 🌌 Baba Astrologer

<p align="center">
  <img src="assets/banner.svg" alt="Baba Astrologer" width="100%" />
</p>

<p align="center">
  <a href="https://git.io/typing-svg"><img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=500&size=18&pause=1400&color=C9B6FF&center=true&vCenter=true&width=640&lines=Live+Panchang+that+updates+by+itself;Kundli+for+any+city+in+the+world;AI+guide+that+calls+real+Python+tools;Built+with+FastAPI+%2B+Three.js" alt="Typing animation" /></a>
</p>

<h3 align="center">🔮 AI-Powered Vedic Astrology Platform</h3>

<p align="center">
  An intelligent astrology assistant combining Generative AI, Python-based calculations and an immersive 3D experience.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Generative_AI-8A2BE2?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Three.js-black?style=for-the-badge&logo=threedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=black" />
</p>

---

## ✨ Live Demo

<p align="center">
  <a href="https://baba-astrologer.onrender.com/">
    <img src="https://img.shields.io/badge/🚀_EXPLORE_LIVE_DEMO-6C43C0?style=for-the-badge" height="148"/>
  </a>
</p>

- No login required.
- No API key required from users.
- First visit may take around a minute because the free Render server sleeps during inactivity.

---

## 🪐 About the Project

Baba Astrologer is a Vedic astrology web application featuring an interactive 3D interface. It combines Python-based astrological calculations with a Generative AI agent that uses Python tools to calculate Panchang, birth charts, Dashas and Muhurat, then explains the results in simple, conversational language.

## 🚀 Key Features

| Feature | Description |
|:---|:---|
| 🤖 AI Agent | Uses Python tools to answer astrology queries. |
| 🪐 Live Panchang | Tithi, nakshatra, yoga, karana and Rahu Kalam update every minute without a refresh. |
| 🔮 Birth Charts | Vedic birth charts and Kundli with the Lahiri ayanamsa. |
| 📍 City Search | Search any city, or enter latitude, longitude and time zone yourself. Daylight saving is handled for the birth date. |
| 📜 Dasha | Provides Vimshottari Dasha calculations. |
| ⏳ Muhurat | Helps calculate auspicious timings. |
| 🌌 3D Interface | Interactive planets and zodiac wheel. |
| 💬 AI Consultation | Conversational astrology assistant. |
| 🔄 Model Fallback | Supports OpenRouter and Groq with retry handling. |

## 🧠 What I Built

### 🤖 1. AI Agent Development

- Built an AI agent that calls Python tools for Panchang, birth charts, Dasha and Muhurat.
- Integrated LLM function calling and tool execution.
- Implemented model fallback and automatic retries for rate limits.

### ⚙️ 2. Backend Development

- Developed a FastAPI server with a `/api/chat` endpoint.
- Implemented birth-detail validation.
- Kept API keys secure on the server.

### 🔭 3. Astrological Calculation Engine

- Implemented Vedic astrology calculations using Python and PyJHora.
- Integrated Swiss Ephemeris for planetary position calculations and astrological charts.

### 🌠 4. 3D User Interface

- Built an interactive interface using Three.js.
- Added animated planets and a draggable zodiac wheel.
- Created interactive Kundli charts and consultation chat.
- Generated textures programmatically.

### ☁️ 5. Deployment

- Deployed the application on Render.
- Configured automatic deployment on pushes to the `main` branch.

---

## 📚 What I Learned

- Python Programming
- Generative AI and Large Language Models (LLMs)
- AI Agent Development
- LLM Function Calling and Tool Integration
- Prompt Engineering
- Multi-Model Integration
- API Integration
- Backend Development with FastAPI
- Integrating Python tools with AI agents
- Git and GitHub

---

## 🛠️ Tech Stack

<p align="center">
  <img src="https://skillicons.dev/icons?i=python,js,html,css,fastapi,threejs,git,github&perline=8" />
</p>

**AI & APIs:** OpenRouter, Groq, LLMs, Swiss Ephemeris, PyJHora

**Deployment:** Render

---

## 💻 Run Locally

**Requirements:** Python 3.12

```bash
git clone https://github.com/akshat-bhardwaj27/baba_astrologer

cd baba_astrologer

python3.12 -m venv .venv

source .venv/bin/activate

pip install -r requirements.txt

cp .env.example .env
```

Add your API key to `.env`.

```bash
python -m uvicorn app:app --reload
```

Open http://localhost:8000 in your browser.

---

## 🔐 Environment Configuration

Create a `.env` file:

```env
OPENROUTER_API_KEY=your-key
OPENROUTER_MODEL=model-id
OPENROUTER_FALLBACKS=backup-model
```

For Groq:

```env
LLM_API_URL=https://api.groq.com/openai/v1/chat/completions
LLM_API_KEY=your-key
```

**Security:** Never commit API keys or expose them in frontend code. Keep all credentials inside `.env`.

---

## ☁️ Deployment

Deployed using Render.

- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app:app --host 0.0.0.0 --port $PORT`
- Configure API keys through Render environment variables.
- Python version is specified in `.python-version`.

Every push to `main` triggers an automatic deployment.

---

## 📂 Project Structure

```text
baba_astrologer/
│
├── app.py              # FastAPI application
├── agent/              # AI agent and Python tools
├── astrology/          # Astrological calculations
├── ui-src/             # Three.js interface source
├── web/                # Built frontend
├── requirements.txt
├── .env.example
└── .python-version
```

Build the frontend:

```bash
python3 ui-src/build.py
```

---

> **🎨 AI-assisted frontend:** the UI design, 3D visuals and animations were built with AI-assisted development. The backend, agent, tools and deployment are my own work.

---

## 👨‍💻 Author

<h3 align="center">Akshat Bhardwaj</h3>

<p align="center">
  B.Tech Computer Science Engineering | Manipal University Jaipur
</p>

<p align="center">
  <a href="https://github.com/akshat-bhardwaj27">
    <img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white" />
  </a>
  <a href="https://www.linkedin.com/in/akshatbhardwaj2027">
    <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" />
  </a>
  <a href="https://akshat-bhardwaj27.github.io/">
    <img src="https://img.shields.io/badge/Portfolio-6C43C0?style=for-the-badge&logo=googlechrome&logoColor=white" />
  </a>
</p>
