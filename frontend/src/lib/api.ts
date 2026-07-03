const BASE_URL = "http://localhost:8000/api/v1";

// Helper to get access token from localStorage
export function getAuthToken(): string | null {
  if (typeof window !== "undefined") {
    return localStorage.getItem("saas_auth_token");
  }
  return null;
}

// Helper to set auth token
export function setAuthToken(token: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem("saas_auth_token", token);
  }
}

// Helper to clear auth token
export function clearAuthToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("saas_auth_token");
  }
}

// Interface types
export interface PostMetric {
  id: number;
  platform: string;
  post_id: string;
  title: string;
  content_snippet: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  sentiment: string;
  published_at: string;
  synced_at: string;
}

export interface SocialConnection {
  id: number;
  platform: string;
  account_name: string;
  account_avatar: string;
  connected_at: string;
}

export interface AIMemory {
  id: number;
  key: string;
  value: string;
  updated_at: string;
}

// Local storage seed fallbacks for standalone execution
const fallbackConnections: SocialConnection[] = [
  { id: 1, platform: "linkedin", account_name: "Developer Pro (LinkedIn)", account_avatar: "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=150", connected_at: new Date().toISOString() },
  { id: 2, platform: "youtube", account_name: "SaaS Dev Channel", account_avatar: "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=150", connected_at: new Date().toISOString() }
];

const fallbackMetrics: PostMetric[] = [
  { id: 1, platform: "linkedin", post_id: "p1", title: "Building a premium SaaS dashboard with Next.js & FastAPI 🚀", content_snippet: "Yesterday, I started rebuilding our core SaaS layout. Here's why visual excellence matters more than you think...", views: 24500, likes: 1840, comments: 240, shares: 98, sentiment: "positive", published_at: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(), synced_at: new Date().toISOString() },
  { id: 2, platform: "linkedin", post_id: "p2", title: "Why clean architecture saves you thousands in technical debt", content_snippet: "A modular backend allows your team to expand features without breaking the core system. Let's discuss clean structure...", views: 12800, likes: 960, comments: 110, shares: 42, sentiment: "positive", published_at: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(), synced_at: new Date().toISOString() },
  { id: 3, platform: "linkedin", post_id: "p3", title: "The power of micro-interactions in dashboard design ✨", content_snippet: "Small hover details, loading transitions, and card glowing borders are what make a product feel highly premium...", views: 32000, likes: 2980, comments: 450, shares: 210, sentiment: "positive", published_at: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(), synced_at: new Date().toISOString() },
  { id: 4, platform: "youtube", post_id: "y1", title: "Next.js 14 + Tailwind CSS: Scaffold a production SaaS in 15 minutes!", content_snippet: "Full video tutorial demonstrating how to install and setup Radix components, Framer Motion, and global tokens...", views: 42000, likes: 3800, comments: 590, shares: 720, sentiment: "positive", published_at: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(), synced_at: new Date().toISOString() },
  { id: 5, platform: "youtube", post_id: "y2", title: "Building a real-time AI memory assistant 🧠", content_snippet: "Deep dive into using PostgreSQL for relational profiles and Redis for caching conversational memories with Claude & OpenAI...", views: 19800, likes: 1250, comments: 180, shares: 290, sentiment: "neutral", published_at: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString(), synced_at: new Date().toISOString() },
  { id: 6, platform: "instagram", post_id: "i1", title: "Sleek Dark Mode color harmony 🎨", content_snippet: "Using subtle meshes and violet glow borders to create high-contrast, premium dark mode setups. Save this layout for your next UI design!", views: 8900, likes: 780, comments: 42, shares: 15, sentiment: "positive", published_at: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString(), synced_at: new Date().toISOString() }
];

const fallbackMemories: AIMemory[] = [
  { id: 1, key: "tone", value: "professional, inspirational, technical", updated_at: new Date().toISOString() },
  { id: 2, key: "audience", value: "software developers, UI/UX designers, product managers", updated_at: new Date().toISOString() }
];

// Unified API Handler
export async function apiRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers
    });
    
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.detail || "API Request Failed");
    }
    
    return await response.json();
  } catch (error) {
    // If backend is not running, trigger the mock state handler
    console.warn(`Backend connection failed for ${endpoint}. Utilizing local responsive memory fallback.`);
    return handleMockEndpoints(endpoint, options);
  }
}

// Mock endpoints handler to let frontend work standalone
function handleMockEndpoints(endpoint: string, options: RequestInit): any {
  const method = options.method?.toUpperCase() || "GET";
  
  if (endpoint.startsWith("/auth/me")) {
    return { id: 1, email: "saas_founder@gmail.com", full_name: "رائد الأعمال الذكي", is_active: true, created_at: new Date().toISOString() };
  }
  
  if (endpoint.startsWith("/social/connections")) {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mock_social_conns");
      if (saved) return JSON.parse(saved);
      localStorage.setItem("mock_social_conns", JSON.stringify(fallbackConnections));
    }
    return fallbackConnections;
  }
  
  if (endpoint.startsWith("/social/connect/")) {
    const platform = endpoint.split("/").pop() || "linkedin";
    if (typeof window !== "undefined") {
      const conns = JSON.parse(localStorage.getItem("mock_social_conns") || JSON.stringify(fallbackConnections));
      if (!conns.some((c: any) => c.platform === platform)) {
        const newConn = {
          id: conns.length + 1,
          platform,
          account_name: `${platform.toUpperCase()} Active Profile`,
          account_avatar: "https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=150",
          connected_at: new Date().toISOString()
        };
        conns.push(newConn);
        localStorage.setItem("mock_social_conns", JSON.stringify(conns));
        
        // Also add new metrics for this connected platform!
        const metrics = JSON.parse(localStorage.getItem("mock_social_metrics") || JSON.stringify(fallbackMetrics));
        const newMetric = {
          id: metrics.length + 1,
          platform,
          post_id: `post_${platform}_seed`,
          title: `First connected ${platform} post! 🎉`,
          content_snippet: `Excited to connect our metrics channels for real-time monitoring...`,
          views: 5200,
          likes: 420,
          comments: 35,
          shares: 12,
          sentiment: "positive",
          published_at: new Date().toISOString(),
          synced_at: new Date().toISOString()
        };
        metrics.push(newMetric);
        localStorage.setItem("mock_social_metrics", JSON.stringify(metrics));
        
        return newConn;
      }
      return conns.find((c: any) => c.platform === platform);
    }
  }

  if (endpoint.startsWith("/social/disconnect/")) {
    const platform = endpoint.split("/").pop() || "";
    if (typeof window !== "undefined") {
      let conns = JSON.parse(localStorage.getItem("mock_social_conns") || JSON.stringify(fallbackConnections));
      conns = conns.filter((c: any) => c.platform !== platform);
      localStorage.setItem("mock_social_conns", JSON.stringify(conns));
      
      let metrics = JSON.parse(localStorage.getItem("mock_social_metrics") || JSON.stringify(fallbackMetrics));
      metrics = metrics.filter((m: any) => m.platform !== platform);
      localStorage.setItem("mock_social_metrics", JSON.stringify(metrics));
    }
    return { status: "success", message: `Disconnected ${platform}` };
  }

  if (endpoint.startsWith("/social/metrics")) {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mock_social_metrics");
      if (saved) return JSON.parse(saved);
      localStorage.setItem("mock_social_metrics", JSON.stringify(fallbackMetrics));
    }
    return fallbackMetrics;
  }
  
  if (endpoint.startsWith("/ai/generate")) {
    const body = JSON.parse(options.body as string);
    const platform = body.platform || "linkedin";
    const topic = body.topic || "tech";
    return {
      generated_text: `🚀 ${topic.toUpperCase()} is reshaping our digital future!\n\nHere's why: true minimal design doesn't clutter. It communicates. When building systems, choose tools like Next.js and FastAPI that let you build lightweight, robust APIs with gorgeous motion frames.\n\nWhat is your design philosophy? Let's chat in the comments! 👇`,
      key_ideas: [
        "How to scale your database without slowing down.",
        "A breakdown of CSS mesh gradients.",
        "Choosing Framer Motion for your SaaS dashboard."
      ],
      hashtags: ["SaaSDevelopment", "WebDesign", "NextJS", "UIUX", "Programming"]
    };
  }

  if (endpoint.startsWith("/ai/insights")) {
    const urlParams = new URLSearchParams(endpoint.split("?")[1] || "");
    const platform = urlParams.get("platform") || "linkedin";
    return {
      why_successful: `Your recent ${platform} content on SaaS Architecture outperformed others due to clear layout headers and high-value takeaways. Shares increased by 65%!`,
      why_failed: "Overly technical, heavy text blocks without spacing showed high drop-offs within the first 6 seconds.",
      what_to_publish_next: "A carousel explaining how we structured our Redis API cache, combining visual charts with code block highlights.",
      suggested_hashtags: ["WebPerformance", "Architecture", "RedisCache", "NextJS"],
      optimal_posting_time: "Wednesdays between 10:00 AM and 1:00 PM EST"
    };
  }

  if (endpoint.startsWith("/ai/chat")) {
    const body = JSON.parse(options.body as string);
    const query = (body.query || "").toLowerCase();
    
    if (query.includes("تحليل") || query.includes("حلل") || query.includes("analyze")) {
      return {
        reply: "📈 **تحليل الأداء الأخير:**\n\nمن خلال مراجعة منشوراتك الأخيرة:\n- **LinkedIn** يحقق أعلى معدل تفاعل بنسبة **9.2%** خاصة عند مشاركة تفاصيل معمارية عملية.\n- **YouTube** هو أفضل مصدر لجلب جماهير جديدة بنمو قدره **18%** هذا الشهر.\n- **Instagram** يحتاج للمزيد من منشورات الكاروسيل لزيادة الحفظ (Saves).\n\n💡 **التوصية:** قم بنشر شرح معماري مبسط مرتين أسبوعياً على LinkedIn."
      };
    }
    
    if (query.includes("موضوع") || query.includes("topic")) {
      return {
        reply: "🎯 **أفضل 3 مواضيع ناجحة لجمهورك:**\n\n1️⃣ **تطوير الـ SaaS وتصميم لوحات التحكم الفاخرة**.\n2️⃣ **تحسين أداء الواجهات وسرعة التحميل**.\n3️⃣ **بناء المساعدين الأذكياء وإدماج نماذج الـ LLMs**.\n\nأي من هذه المواضيع تود صياغة مسودة منشور له الآن؟"
      };
    }

    return {
      reply: "مرحباً بك! أنا مساعدك الذكي المدمج في لوحة التحكم. قمت بتحليل إحصائيات حساباتك وجاهز لمساعدتك في كتابة مسودات المحتوى، توليد الأفكار، أو تحليل نسب تفاعل منشوراتك الحالية. ما الذي تود العمل عليه الآن؟"
    };
  }

  if (endpoint.startsWith("/ai/memory")) {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mock_social_mems");
      if (saved) return JSON.parse(saved);
      localStorage.setItem("mock_social_mems", JSON.stringify(fallbackMemories));
    }
    return fallbackMemories;
  }

  if (endpoint.startsWith("/career/analyze")) {
    return { task_id: "mock-task-12345" };
  }

  if (endpoint.startsWith("/career/task/")) {
    return {
      task_id: "mock-task-12345",
      status: "completed",
      progress: 100,
      error: null,
      result: {
        has_jd: true,
        timestamp: new Date().toISOString(),
        profile: {
          skills: ["FastAPI", "Python", "React", "Next.js", "Docker", "PostgreSQL", "Tailwind CSS", "TypeScript"],
          roles: ["Software Engineer", "Frontend Developer Intern"],
          achievements: [
            "Reduced page load time by 40% using Next.js Server Components.",
            "Designed and implemented 15+ microservices with FastAPI.",
            "Automated deployment workflows via GitHub Actions."
          ],
          summary: "Dynamic Software Engineer specializing in high-performance SaaS backends and responsive Next.js frontends."
        },
        ats: {
          ats_score: 82,
          skills_match: ["FastAPI", "Python", "PostgreSQL", "TypeScript"],
          skills_missing: ["GraphQL", "Redis", "AWS CloudFormation"],
          formatting_feedback: [
            "Use bullet points for lists to ensure high ATS scannability.",
            "Ensure sections are clearly separated with standard headings (e.g. Work Experience, Education)."
          ],
          star_methodology_feedback: [
            "Your achievement 'Automated deployment workflows' lacks a clear result. Rewrite showing the percentage time saved."
          ],
          overall_suggestions: [
            "Integrate Redis into your skills section as it is heavily emphasized in the JD.",
            "Convert technical accomplishments into the STAR methodology format."
          ]
        },
        skill_gap: {
          gap_skills: ["Redis", "GraphQL"],
          micro_learning_path: [
            {
              topic: "Redis Fundamentals",
              resource_type: "Course / Tutorial",
              estimated_time: "3 hours",
              description: "Learn Redis caching, data structures, and FastAPI integration."
            },
            {
              topic: "GraphQL API Design",
              resource_type: "Article & Practical Project",
              estimated_time: "1 day",
              description: "Build a GraphQL server with Python Strawberry and connect it to a frontend client."
            }
          ]
        },
        branding: {
          star_achievements: [
            {
              original: "Automated deployment workflows via GitHub Actions.",
              star_version: "Situation: Deployment process was slow and prone to errors. Task: Automate the delivery pipeline. Action: Built a customized GitHub Actions workflow running tests and deploying on merge. Result: Reduced deployment time by 60% and eliminated manual release errors."
            }
          ]
        }
      }
    };
  }

  if (endpoint.startsWith("/career/history")) {
    return [
      {
        id: 1,
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        resume_filename: "resume_dev.txt",
        jd_title: "Senior Full-stack Engineer",
        ats_score: 82,
        data: {}
      }
    ];
  }

  return {};
}
