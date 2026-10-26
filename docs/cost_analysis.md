# Cost Analysis Report

## 1. Development Resource Cost

| Component | Tools / Stack | Cost Type | Estimated Effort |
| :--- | :--- | :---: | :---: |
| **Frontend (Web Application & Dashboard)** | React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, Recharts, LiveKit Client SDK | Time | ~130 hours |
| **Backend (Node.js API & Orchestrator)** | Node.js, Express, Prisma 7, MariaDB/MySQL, LiveKit Server SDK, Jose (JWT), Nodemailer | Time | ~90 hours |
| **Machine Learning & Speech Pipeline** | Python 3.11, FastAPI, WhisperX / faster-whisper, Silero VAD, Google GenAI SDK (Gemini Flash), PyTorch, Librosa | Time | ~110 hours |
| **Hardware & Compute (Development)** | College Lab GPU Workstation (NVIDIA GPU provided by institution) | Institutional | Covered by College |
| **Database, Cache & Storage** | MySQL 8.4, Redis, MinIO (S3-compatible), Prisma ORM, Docker Compose | Free | ~20 hours |
| **UI/UX Design & Prototyping** | Figma (free student / starter plan) | Free | ~25 hours |
| **Testing, Simulation & Debugging** | Postman, PyTest, Oxlint, Audio Session Simulator (`simulate_live_session.py`), Test UI | Time | ~35 hours |
| **Documentation & Management** | GitHub, Markdown Docs, Notion | Free | ~15 hours |

**Total Development Effort:** ~425 hours (~10–12 weeks, part-time by 4 members)

---

## 2. Cloud & Infrastructure Cost: With College-Provided GPU (Current Setup)

In this scenario, all heavy ML models (WhisperX transcription, Silero VAD, acoustic feature extraction) run directly on the **college laboratory GPU infrastructure**, eliminating any compute billing for the team.

| Service | Usage | Free / Lab Tier Limit | Direct Cost | GD Capacity Under Limit |
| :--- | :--- | :--- | :---: | :--- |
| **College Lab GPU (WhisperX)** | Real-time Speech-to-Text (ASR) & word-level phoneme alignment | Local institutional workstation | **₹0** | **~15–20 GDs / day** (based on lab availability). |
| **Google Gemini API (Gemini Flash)** | Qualitative coaching feedback & candidate scoring | 1,500 requests/day & 1M TPM (Free Tier) | **₹0** | **~250 GDs / day** (~7,500 GDs/month) at 6 candidate evaluations per GD. |
| **LiveKit Cloud** | Multi-party WebRTC audio/video routing | 50 GB bandwidth/month & 100 concurrent rooms | **₹0** | **~333 GD sessions / month** (~150 MB audio egress per 30-min GD). |
| **Google OAuth 2.0** | User authentication ("Sign in with Google") | Unlimited non-commercial | **₹0** | **Unlimited** for standard user logins. |
| **MySQL, Redis, MinIO** | Relational DB, session cache & audio object storage | Docker containers on local machine | **₹0** | **Unlimited** up to local host disk capacity. |
| **GitHub & SMTP** | Code repository & verification emails | Free tier / Gmail SMTP relay | **₹0** | **~500 emails / day**. |

* **Total Out-of-Pocket Expense:** **₹0**
* **Monthly GD Capacity:** **~300 to 330 complete GD sessions/month (~1,800 to 2,000 candidate evaluations)**.  
* *Bottleneck:* LiveKit Cloud 50 GB free monthly bandwidth.

---

## 3. Alternative Scenarios: What If We DO NOT Have the College GPU?

If the college GPU is unavailable or when transitioning to an independent cloud setup, speech transcription must be offloaded to either **Cloud Whisper APIs** or **On-Demand Cloud GPUs**.

### Comparison: Whisper Processing Options (Per 30-min GD with 6 Participants)

An average 30-minute GD contains ~25 to 30 minutes of net spoken audio across all speakers.

| Architecture Option | Provider / Tech | Pricing Rate | Cost per 30-min GD (6 Candidates) | Monthly Cost for 100 GDs | Monthly Cost for 300 GDs | Pros & Cons |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **Option A: College Lab GPU** *(Current)* | Institutional Hardware | Provided by college | **₹0.00** | **₹0** | **₹0** | **Pros:** Zero cost.<br>**Cons:** Tied to lab availability; not accessible remotely 24/7. |
| **Option B: OpenAI Whisper Cloud API** | OpenAI (`whisper-1`) | $0.006 / audio min (~₹0.50/min) | **~$0.18 (~₹15.00)** | **~$18 (~₹1,500)** | **~$54 (~₹4,500)** | **Pros:** Zero server maintenance; pay-per-minute only.<br>**Cons:** Highest per-session cost for continuous speech. |
| **Option C: Groq Cloud Whisper API** | Groq Cloud (`whisper-large-v3`) | $0.0007 / audio min (~₹0.06/min) | **~$0.021 (~₹1.75)** | **~$2.10 (~₹175)** | **~$6.30 (~₹525)** | **Pros:** Ultra-fast (near real-time) and 88% cheaper than OpenAI.<br>**Cons:** Rate limits on free accounts; needs token queue. |
| **Option D: On-Demand Cloud GPU Rental** | RunPod / Lambda Labs (NVIDIA RTX 3090/4090) | $0.22 – $0.34 / hour (~₹18 – ₹28/hour) | **~₹2.00 – ₹3.50** *(when processing concurrent rooms)* | **~₹600 – ₹900** *(spin up during GD sessions)* | **~₹1,200 – ₹1,800** | **Pros:** Full WhisperX features (word-level alignment, Silero VAD, moderation in one place).<br>**Cons:** Requires Docker container deployment on RunPod. |

---

## 4. End-to-End Budget Breakdown: "No College GPU" Deployment

Here is what the **complete platform costs per month** if operated entirely on the cloud without college hardware:

### A. Pay-As-You-Go API Model (Using Cloud Whisper API)
*Ideal for student projects and on-demand campus hackathons where you only pay when GDs are running.*

| Component | Service | Cost per 100 GDs (~600 Students) | Cost per 300 GDs (~1,800 Students) |
| :--- | :--- | :---: | :---: |
| **Speech Transcription (ASR)** | **Groq Whisper API** ($0.0007/min)<br>*(or OpenAI Whisper API @ $0.006/min)* | **₹175**<br>*(or ₹1,500 via OpenAI)* | **₹525**<br>*(or ₹4,500 via OpenAI)* |
| **LLM Evaluation & Coaching** | **Google Gemini Flash** (Free Tier up to 1,500 RPD) | **₹0** | **₹0** (within free tier) |
| **WebRTC Media Server** | **LiveKit Cloud** (Free Tier up to 50 GB/month) | **₹0** | **₹0** (within free tier) |
| **Web & API Server** | Cloud VPS / Render / Railway | **₹400 – ₹800** | **₹800 – ₹1,200** |
| **Database & Cache** | Free Tier Cloud MySQL (Aiven/Supabase) or Docker on VPS | **₹0** | **₹0** |
| **Total Monthly Operating Cost** | **Using Groq Whisper:**<br>**Using OpenAI Whisper:** | **~₹575 – ₹975 / month**<br>**~₹1,900 – ₹2,300 / month** | **~₹1,325 – ₹1,725 / month**<br>**~₹5,300 – ₹5,700 / month** |
| **Effective Cost Per GD Session** | **Using Groq Whisper:**<br>**Using OpenAI Whisper:** | **~₹5.75 – ₹9.75 / GD**<br>**~₹19.00 – ₹23.00 / GD** | **~₹4.40 – ₹5.75 / GD**<br>**~₹17.60 – ₹19.00 / GD** |

---

### B. Dedicated Production GPU Model (24/7 Scaled Platform)
*For a university-wide or EdTech platform running thousands of discussions every month.*

| Area | Monthly Cost | GD Sessions Supported | Capacity Notes |
| :--- | :---: | :---: | :--- |
| **Dedicated Cloud GPU (RunPod / AWS G4dn)** | ₹5,000 – ₹7,500 | 3,000 – 5,000 GDs | Hosts WhisperX, Silero VAD, ONNX moderation, and voice feature pipelines concurrently. |
| **Web & Backend Hosting (VPS)** | ₹1,500 – ₹2,500 | Up to 15,000 users | Hosts React frontend and Node.js REST API. |
| **Google Gemini Flash (Paid Scale)** | ₹500 – ₹1,200 | ~3,000 – 6,000 evaluations | $0.075 / 1M input tokens (< ₹0.05 per candidate). |
| **LiveKit WebRTC Media Streaming** | ₹2,000 – ₹3,500 | ~3,000 – 5,000 GDs | LiveKit paid bandwidth at $0.004/GB for audio. |
| **Managed Cloud DB & S3 Storage** | ₹1,500 – ₹2,500 | Unlimited history | AWS RDS / PlanetScale + Cloudflare R2 / AWS S3 for audio clips. |
| **Total Production Monthly Cost** | **₹10,500 – ₹17,200** | **~4,000 – 6,000 GDs** | **~24,000 – 36,000 Candidates Evaluated** |
| **Average Cost per Completed GD** | **~₹2.00 – ₹2.85 per GD** | — | **~₹0.35 – ₹0.48 per individual candidate report** |

---

## 5. Summary: How Many GDs Can We Conduct Under Each Scenario?

| Scenario | Total Cost | Max GDs Supported | Total Candidates Evaluated | Average Cost / GD |
| :--- | :---: | :---: | :---: | :---: |
| **1. Current: College Lab GPU + Free APIs** | **₹0 / month** | **~330 GDs / month** | **~1,980 Candidates** | **₹0.00** |
| **2. No GPU: On-Demand Groq Whisper API** | **~₹1,500 / month** | **~300 GDs / month** | **~1,800 Candidates** | **~₹5.00** |
| **3. No GPU: On-Demand OpenAI Whisper API** | **~₹5,500 / month** | **~300 GDs / month** | **~1,800 Candidates** | **~₹18.30** |
| **4. No GPU: Hourly Cloud GPU (RunPod on-demand)** | **~₹25 / hour** | **~4 GDs / hour** | **~24 Candidates / hour** | **~₹6.25** |
| **5. Full Production: 24/7 Dedicated Cloud GPU** | **~₹12,000 / month** | **~5,000 GDs / month** | **~30,000 Candidates** | **~₹2.40** |
