export interface TranslationDict {
  brandName: string;
  brandSlogan: string;
  tagline: string;
  homeTitle1: string;
  homeTitle2: string;
  homeSubtitle: string;
  enterDashboard: string;
  featuresTitle: string;
  footerRights: string;
  
  // Sidebar
  navHome: string;
  navAnalytics: string;
  navStudio: string;
  navAssistant: string;
  navIntegrations: string;
  navSettings: string;
  navTasks: string;
  navCareer: string;
  
  // Topbar
  searchPlaceholder: string;
  apiConnected: string;
  mockMode: string;
  recentNotifications: string;
  notificationChat: string;
  notificationEngagement: string;
  notificationYoutube: string;
  timeAgo5m: string;
  timeAgo2h: string;
  timeAgo1d: string;
  userTitle: string;
  userRole: string;

  // Dashboard
  overviewTitle: string;
  overviewSubtitle: string;
  refreshBtn: string;
  chartTitle: string;
  chartViews: string;
  chartInteraction: string;
  aiReportTitle: string;
  aiQuestionSuccess: string;
  aiQuestionSuccessDesc: string;
  aiNextRecommendation: string;
  aiNextRecommendationDesc: string;
  aiUpdatedTime: string;
  
  // Integrations
  integrationsTitle: string;
  integrationsSubtitle: string;
  socialIntegrations: string;
  n8nGate: string;
  n8nRecommend: string;
  n8nWebhookUrl: string;
  n8nConnected: string;
  n8nConnectBtn: string;
  n8nHowTo: string;
  n8nStep1: string;
  n8nStep2: string;
  n8nStep3: string;
  n8nStep4: string;
  connectBtn: string;
  disconnectBtn: string;
  activeBadge: string;
  connectModalTitle: string;
  connectModalKeyLabel: string;
  connectModalSave: string;
  connectModalCancel: string;

  // Assistant
  assistantTitle: string;
  assistantSubtitle: string;
  aiMemoryTitle: string;
  aiMemoryDesc: string;
  aiMemoryTone: string;
  aiMemoryAudience: string;
  aiMemoryPulse: string;
  chatTitle: string;
  chatPulseReady: string;
  chatInputPlaceholder: string;
  chatListening: string;
  voiceTooltip: string;
  quickPrompt1: string;
  quickPrompt2: string;
  quickPrompt3: string;

  // Settings
  settingsTitle: string;
  settingsSubtitle: string;
  settingsProfileTitle: string;
  settingsToneLabel: string;
  settingsTonePlaceholder: string;
  settingsAudienceLabel: string;
  settingsAudiencePlaceholder: string;
  settingsSaveProfile: string;
  settingsProfileSuccess: string;
  settingsKeysTitle: string;
  settingsSaveKeys: string;
  settingsKeysSuccess: string;

  // Tasks
  tasksTitle: string;
  tasksSubtitle: string;
  tasksProgressTitle: string;
  tasksProgressDesc: string;
  tasksFrequencyLabel: string;
  tasksTitleLabel: string;
  tasksDescLabel: string;
  addTaskBtn: string;
  dailyTab: string;
  weeklyTab: string;
  monthlyTab: string;
  noTasks: string;
  taskCompleted: string;
  taskPending: string;
}

export const translations: Record<"ar" | "en", TranslationDict> = {
  ar: {
    brandName: "محمود خلف الله AI",
    brandSlogan: "جيل جديد من لوحات تحكم الـ SaaS الذكية",
    tagline: "جيل جديد من لوحات تحكم الـ SaaS الذكية",
    homeTitle1: "منصة إدارة المحتوى",
    homeTitle2: "المعززة بالذكاء الاصطناعي",
    homeSubtitle: "اربط حسابات التواصل الخاصة بك، حلل أداء قنواتك بدقة تفاعلية بالغة، وصغ منشوراتك القادمة بمساعدة محرك ذاكرة المساعد الذكي المدعوم بـ n8n.",
    enterDashboard: "دخول لوحة التحكم والتحليلات",
    featuresTitle: "الميزات المتقدمة للمنصة",
    footerRights: "© 2026 محمود خلف الله AI Co. جميع الحقوق محفوظة. مصمم بفخامة وتفرد.",
    
    navHome: "الرئيسية",
    navAnalytics: "التحليلات",
    navStudio: "الاستوديو الذكي",
    navAssistant: "المساعد الصوتي والدردشة",
    navIntegrations: "ربط الحسابات",
    navSettings: "الإعدادات",
    navTasks: "المهام اليومية والخطط",
    navCareer: "مسار المهنة الذكي (Career)",
    
    searchPlaceholder: "البحث الفوري... (CMD + K)",
    apiConnected: "خادم الـ API متصل",
    mockMode: "وضع المحاكاة المستقل",
    recentNotifications: "التنبيهات الأخيرة",
    notificationChat: "🤖 كتب لك المساعد الذكي مسودة منشور LinkedIn جديدة!",
    notificationEngagement: "📈 حقق منشورك الأخير تفاعلاً أعلى بنسبة 45%!",
    notificationYoutube: "🔗 تم ربط حساب YouTube بنجاح.",
    timeAgo5m: "منذ 5 دقائق",
    timeAgo2h: "منذ ساعتين",
    timeAgo1d: "منذ يوم",
    userTitle: "محمود خلف الله",
    userRole: "رائد أعمال SaaS",

    overviewTitle: "نظرة عامة على الأداء",
    overviewSubtitle: "مرحباً بك مجدداً! إليك ملخص ذكي لأداء قنواتك ومحتواك هذا الأسبوع.",
    refreshBtn: "تحديث البيانات",
    chartTitle: "منحنى المشاهدات والتفاعل",
    chartViews: "المشاهدات",
    chartInteraction: "التفاعل",
    aiReportTitle: "تقرير الذكاء الاصطناعي اليومي",
    aiQuestionSuccess: "لماذا نجح المنشور الأخير؟",
    aiQuestionSuccessDesc: "حقق منشور LinkedIn الأخير عن 'التصميم البسيط و Design Tokens' زيادة تفاعل بنسبة 65%، لأنك قمت بصياغته على هيئة نقاط مرقمة هادفة مع كود برمجي عملي يسهل نسخه.",
    aiNextRecommendation: "💡 التوصية القادمة",
    aiNextRecommendationDesc: "الوقت المثالي القادم للنشر لجمهورك هو الخميس في تمام 10:00 صباحاً. ننصحك بالحديث عن 'Next.js 16 وتكنيك الـ Route caching'.",
    aiUpdatedTime: "تم التحديث منذ ساعة",

    integrationsTitle: "إدارة ربط القنوات والأتمتة",
    integrationsSubtitle: "اربط حسابات التواصل الخاصة بك، وقم بتفعيل أتمتة الـ Workflows عبر n8n للتحكم السلس.",
    socialIntegrations: "ربط قنوات التواصل الاجتماعي",
    n8nGate: "بوابة أتمتة الـ Workflows (n8n)",
    n8nRecommend: "اربط لوحة التحكم بـ n8n لإطلاق المنشورات تلقائياً عبر جدول النشر، أو إرسال تقارير الأداء المجمعة لبريدك تلقائياً عند طلبها من المساعد الصوتي.",
    n8nWebhookUrl: "عنوان ويب هوك n8n:",
    n8nConnected: "تم تفعيل الاتصال مع n8n بنجاح",
    n8nConnectBtn: "تفعيل رابط الأتمتة",
    n8nHowTo: "كيف أبدأ مع n8n؟",
    n8nStep1: "1. افتح لوحة التحكم الخاصة بك في n8n محلياً أو سحابياً.",
    n8nStep2: "2. أنشئ Workflow جديد واستعن بـ Webhook trigger.",
    n8nStep3: "3. الصق عنوان الـ Production Webhook الممنوح لك في الخانة أعلاه.",
    n8nStep4: "4. أضف عقدة (Node) لـ LinkedIn أو Gmail لإتمام دورة النشر التلقائي.",
    connectBtn: "ربط القناة",
    disconnectBtn: "إلغاء الربط",
    activeBadge: "نشط",
    connectModalTitle: "ربط حساب {platform} حقيقياً",
    connectModalKeyLabel: "أدخل مفتاح الاتصال أو الـ API Token لتوصيل الحساب بشكل آمن:",
    connectModalSave: "توصيل الحساب وتفعيل المزامنة",
    connectModalCancel: "إلغاء",

    assistantTitle: "المساعد الذكي والدردشة (AI Copilot)",
    assistantSubtitle: "تحدث صوتياً أو كتابياً مع مساعدك المدعوم بنموذج الاستدلال المتكامل لتحليل تفاعلاتك فوراً.",
    aiMemoryTitle: "ذاكرة المساعد (AI Memory)",
    aiMemoryDesc: "يتذكر المساعد هويتك الفنية وأسلوب صياغة منشوراتك ليتوافق معها في كل إجابة:",
    aiMemoryTone: "نبرة الصوت المعتمدة",
    aiMemoryAudience: "الجمهور المستهدف",
    aiMemoryPulse: "تحديث مستمر للتفضيلات",
    chatTitle: "الدردشة التفاعلية",
    chatPulseReady: "المساعد جاهز",
    chatInputPlaceholder: "اسأل المساعد الذكي أي شيء عن بياناتك أو حساباتك...",
    chatListening: "جاري الاستماع لصوتك...",
    voiceTooltip: "تحدث صوتياً",
    quickPrompt1: "📊 حلل أداء حساباتي واقترح نوع المحتوى",
    quickPrompt2: "✍️ اكتب مسودة منشور LinkedIn احترافي وغداً",
    quickPrompt3: "💡 اقترح 3 مواضيع منشورات مبتكرة",

    settingsTitle: "إعدادات المنصة المتقدمة",
    settingsSubtitle: "خصص شخصية مساعد الذكاء الاصطناعي الخاص بك، وأدخل مفاتيح التشغيل للنماذج المختلفة.",
    settingsProfileTitle: "بروفايل شخصية الـ AI المفضلة",
    settingsToneLabel: "نبرة الصوت المعتمدة (Tone of Voice):",
    settingsTonePlaceholder: "مثال: احترافي، ملهم، مهتم بالتفاصيل التقنية الدقيقة...",
    settingsAudienceLabel: "الجمهور المستهدف (Target Audience):",
    settingsAudiencePlaceholder: "مثال: مهندسو البرمجيات، رواد الأعمال في مجال الـ SaaS...",
    settingsSaveProfile: "حفظ الشخصية والتفضيلات",
    settingsProfileSuccess: "تم حفظ تفضيلات الـ AI بنجاح",
    settingsKeysTitle: "مفاتيح تشغيل الذكاء الاصطناعي (API Keys)",
    settingsSaveKeys: "حفظ مفاتيح الاتصال آمنياً",
    settingsKeysSuccess: "تم تحديث مفاتيح الـ API بنجاح",

    tasksTitle: "إدارة المهام والأجندة الذكية",
    tasksSubtitle: "نظم مهامك اليومية والأسبوعية والشهرية المتعلقة بنشر وتطوير محتواك بذكاء.",
    tasksProgressTitle: "معدل إنجاز المهام",
    tasksProgressDesc: "إنجاز مهامك المقررة يضمن بقاء قنواتك حية وقوية التفاعل.",
    tasksFrequencyLabel: "تكرار المهمة",
    tasksTitleLabel: "عنوان المهمة",
    tasksDescLabel: "تفاصيل المهمة",
    addTaskBtn: "إضافة مهمة جديدة",
    dailyTab: "المهام اليومية",
    weeklyTab: "المهام الأسبوعية",
    monthlyTab: "المهام الشهرية",
    noTasks: "لا توجد مهام مسجلة في هذا التبويب حتى الآن. أضف مهمتك الأولى!",
    taskCompleted: "مكتملة",
    taskPending: "قيد الانتظار"
  },
  en: {
    brandName: "Mahmoud Khalaf-Allah AI",
    brandSlogan: "Next Generation Intelligent SaaS Dashboard",
    tagline: "Next-Gen Intelligent SaaS Dashboard Platform",
    homeTitle1: "Content Management Platform",
    homeTitle2: "Powered by Artificial Intelligence",
    homeSubtitle: "Connect your social channels, analyze your metrics with high interactive fidelity, and compose your next posts using the n8n-powered assistant memory core.",
    enterDashboard: "Enter Dashboard & Analytics",
    featuresTitle: "Advanced Platform Features",
    footerRights: "© 2026 Mahmoud Khalaf-Allah AI Co. All rights reserved. Crafted with luxury & distinction.",
    
    navHome: "Overview",
    navAnalytics: "Analytics",
    navStudio: "Content Studio",
    navAssistant: "AI Chat & Assistant",
    navIntegrations: "Integrations & n8n",
    navSettings: "Settings",
    navTasks: "Plans & Tasks",
    navCareer: "Career Architect AI",
    
    searchPlaceholder: "Instant Search... (CMD + K)",
    apiConnected: "API Server Connected",
    mockMode: "Standalone Sandbox Mode",
    recentNotifications: "Recent Notifications",
    notificationChat: "🤖 AI Assistant drafted a new LinkedIn post for you!",
    notificationEngagement: "📈 Your recent post achieved 45% higher engagement!",
    notificationYoutube: "🔗 YouTube Channel connected successfully.",
    timeAgo5m: "5 minutes ago",
    timeAgo2h: "2 hours ago",
    timeAgo1d: "1 day ago",
    userTitle: "Mahmoud Khalaf-Allah",
    userRole: "SaaS Founder",

    overviewTitle: "Performance Overview",
    overviewSubtitle: "Welcome back! Here is a smart summary of your channel and content metrics this week.",
    refreshBtn: "Refresh Data",
    chartTitle: "Views & Interaction Trends",
    chartViews: "Views",
    chartInteraction: "Interaction",
    aiReportTitle: "Daily AI Copilot Briefing",
    aiQuestionSuccess: "Why did your last post succeed?",
    aiQuestionSuccessDesc: "Your recent LinkedIn post about 'Minimal Design & Design Tokens' reached a 65% engagement boost, because you structured it as a clear bulleted list with copy-ready code blocks.",
    aiNextRecommendation: "💡 Next Recommendation",
    aiNextRecommendationDesc: "The ideal posting time for your audience is Thursday at 10:00 AM. We suggest discussing 'Next.js 16 Route Caching techniques'.",
    aiUpdatedTime: "Updated 1 hour ago",

    integrationsTitle: "Integrations & Automation Gateway",
    integrationsSubtitle: "Connect your social accounts and activate n8n automated workflows for seamless content control.",
    socialIntegrations: "Connected Social Channels",
    n8nGate: "n8n Workflow Automation Portal",
    n8nRecommend: "Connect your dashboard with n8n to automatically launch scheduled posts or email consolidated performance reports upon voice command.",
    n8nWebhookUrl: "n8n Webhook URL:",
    n8nConnected: "Connection to n8n activated successfully",
    n8nConnectBtn: "Activate Automation Link",
    n8nHowTo: "How do I start with n8n?",
    n8nStep1: "1. Open your n8n workspace locally or in the cloud.",
    n8nStep2: "2. Create a new Workflow with a Webhook trigger node.",
    n8nStep3: "3. Paste the Production Webhook URL into the input field above.",
    n8nStep4: "4. Add a LinkedIn or Gmail node to complete the publishing workflow.",
    connectBtn: "Connect Channel",
    disconnectBtn: "Disconnect",
    activeBadge: "Active",
    connectModalTitle: "Connect {platform} Account",
    connectModalKeyLabel: "Enter your secure API Token or Access Credentials to link the account:",
    connectModalSave: "Link Account & Sync Metrics",
    connectModalCancel: "Cancel",

    assistantTitle: "AI Chat & Voice Copilot",
    assistantSubtitle: "Talk to or chat with your advanced reasoning assistant to get instant performance analysis.",
    aiMemoryTitle: "AI Memory Center",
    aiMemoryDesc: "The assistant remembers your professional brand style and target audience to align all future drafts:",
    aiMemoryTone: "Assigned Tone of Voice",
    aiMemoryAudience: "Target Audience",
    aiMemoryPulse: "Real-time style optimization",
    chatTitle: "Interactive Chat Workspace",
    chatPulseReady: "Assistant Ready",
    chatInputPlaceholder: "Ask the AI Assistant anything about your metrics or accounts...",
    chatListening: "Listening to your voice...",
    voiceTooltip: "Voice Input",
    quickPrompt1: "📊 Analyze my metrics and suggest best content type",
    quickPrompt2: "✍️ Write a professional LinkedIn draft about clean code",
    quickPrompt3: "💡 Recommend 3 new creative content topics",

    settingsTitle: "Advanced Platform Settings",
    settingsSubtitle: "Customize your AI Assistant's profile persona and save secure API keys for model runtimes.",
    settingsProfileTitle: "AI Brand Persona Profile",
    settingsToneLabel: "Tone of Voice Profile:",
    settingsTonePlaceholder: "Example: Professional, inspiring, technical, down-to-earth...",
    settingsAudienceLabel: "Target Audience Profile:",
    settingsAudiencePlaceholder: "Example: Software engineers, SaaS founders, UX designers...",
    settingsSaveProfile: "Save Persona Profile",
    settingsProfileSuccess: "AI brand persona updated successfully",
    settingsKeysTitle: "AI Engine Runtime keys (API Keys)",
    settingsSaveKeys: "Securely Store Connection Keys",
    settingsKeysSuccess: "API credentials stored securely",

    tasksTitle: "Intelligent Task Planner",
    tasksSubtitle: "Organize your daily, weekly, and monthly content publishing and development schedule.",
    tasksProgressTitle: "Tasks Completion Rate",
    tasksProgressDesc: "Completing your planned goals ensures your content channels remain active and highly engaging.",
    tasksFrequencyLabel: "Task Frequency",
    tasksTitleLabel: "Task Title",
    tasksDescLabel: "Description & Notes",
    addTaskBtn: "Add New Task",
    dailyTab: "Daily Tasks",
    weeklyTab: "Weekly Tasks",
    monthlyTab: "Monthly Tasks",
    noTasks: "No tasks registered in this category yet. Add your first task!",
    taskCompleted: "Completed",
    taskPending: "Pending"
  }
};
