export interface TranslationDict {
  // Brand & landing
  brandName: string;
  brandSlogan: string;
  homeTitle1: string;
  homeTitle2: string;
  homeSubtitle: string;
  enterDashboard: string;
  footerRights: string;

  // Navigation
  navHome: string;
  navAnalytics: string;
  navStudio: string;
  navAssistant: string;
  navIntegrations: string;
  navSettings: string;
  navTasks: string;

  // Top bar
  searchPlaceholder: string;
  apiConnected: string;
  apiOffline: string;
  recentNotifications: string;
  noNotifications: string;
  userTitle: string;
  userRole: string;

  // Shared states
  errorTitle: string;
  errorRetry: string;
  comingSoon: string;
  comingSoonReason: string;
  demoBadge: string;

  // KPIs
  kpiTotalViews: string;
  kpiEngagement: string;
  kpiCommentsShares: string;
  kpiPositiveShare: string;
  kpiSampleSize: string;
  kpiNoSample: string;

  // Overview page
  overviewTitle: string;
  overviewSubtitle: string;
  refreshBtn: string;
  chartTitle: string;
  chartViews: string;
  chartInteraction: string;
  chartEmpty: string;
  aiReportTitle: string;
  aiEmptyTitle: string;
  aiEmptyBody: string;
  aiUpdatedTime: string;
  recentContentTitle: string;
  filterAll: string;
  loadingContent: string;
  noPostsYet: string;
  tablePost: string;
  tablePlatform: string;
  tableViews: string;
  tableLikes: string;
  tableEngagement: string;
  tableSentiment: string;
  sentimentPositive: string;
  sentimentOther: string;

  // Analytics page
  analyticsTitle: string;
  analyticsSubtitle: string;
  analyticsEmptyTitle: string;
  analyticsEmptyBody: string;
  insightTitle: string;
  insightStrength: string;
  insightWeakness: string;
  insightNext: string;
  insightHashtags: string;
  insightBestTime: string;

  // Integrations page
  integrationsTitle: string;
  integrationsSubtitle: string;
  socialIntegrations: string;
  statusConnected: string;
  statusNotConnected: string;
  statusComingSoon: string;
  reasonYoutube: string;
  reasonComingSoon: string;
  n8nGate: string;
  n8nScenario: string;
  n8nRecommend: string;
  n8nWebhookUrl: string;
  n8nSaveBtn: string;
  n8nSavedLocally: string;
  n8nHowTo: string;
  n8nStep1: string;
  n8nStep2: string;
  n8nStep3: string;
  n8nStep4: string;

  // Tasks page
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
}

export const translations: Record<"ar" | "en", TranslationDict> = {
  ar: {
    brandName: "محمود خلف الله AI",
    brandSlogan: "لوحة تحكم محتوى YouTube بالذكاء الاصطناعي",
    homeTitle1: "لوحة تحكم المحتوى",
    homeTitle2: "المبنية على أرقامك أنت",
    homeSubtitle:
      "حلّل قناتك، واعرف ما ينجح ولماذا، واحصل على أفكار فيديوهات مبنية على بيانات قناتك الحقيقية.",
    enterDashboard: "دخول لوحة التحكم",
    footerRights: "© 2026 محمود خلف الله AI. جميع الحقوق محفوظة.",

    navHome: "الرئيسية",
    navAnalytics: "التحليلات",
    navStudio: "الاستوديو",
    navAssistant: "المساعد",
    navIntegrations: "ربط الحسابات",
    navSettings: "الإعدادات",
    navTasks: "المهام",

    searchPlaceholder: "البحث الفوري...",
    apiConnected: "خادم الـ API متصل",
    apiOffline: "الـ API غير متاح",
    recentNotifications: "التنبيهات الأخيرة",
    noNotifications: "لا توجد تنبيهات حتى الآن.",
    userTitle: "محمود خلف الله",
    userRole: "صانع محتوى",

    errorTitle: "تعذر تحميل البيانات",
    errorRetry: "إعادة المحاولة",
    comingSoon: "قريبًا",
    comingSoonReason: "هذه المنصة غير مدعومة في الإصدار الأول.",
    demoBadge: "بيانات تجريبية",

    kpiTotalViews: "إجمالي المشاهدات",
    kpiEngagement: "معدل التفاعل",
    kpiCommentsShares: "التعليقات والمشاركات",
    kpiPositiveShare: "نسبة التعليقات الإيجابية",
    kpiSampleSize: "n =",
    kpiNoSample: "لا بيانات",

    overviewTitle: "نظرة عامة على الأداء",
    overviewSubtitle: "المؤشرات محسوبة من بيانات قناتك المسجلة، وليست أرقامًا تقديرية.",
    refreshBtn: "تحديث البيانات",
    chartTitle: "المشاهدات والتفاعل حسب يوم النشر",
    chartViews: "المشاهدات",
    chartInteraction: "التفاعل",
    chartEmpty: "لا توجد بيانات بعد. اربط قناة أو حلّلها لتظهر المؤشرات.",
    aiReportTitle: "ملخص الذكاء الاصطناعي",
    aiEmptyTitle: "لا يوجد ملخص بعد",
    aiEmptyBody:
      "يُبنى الملخص من بيانات القناة المحسوبة، ويظهر بعد إضافة طبقة الـ AI في المرحلة الخامسة.",
    aiUpdatedTime: "آخر تحديث: —",
    recentContentTitle: "سجل وأداء المحتوى الأخير",
    filterAll: "الكل",
    loadingContent: "جاري تحميل البيانات...",
    noPostsYet: "لا توجد فيديوهات مسجلة لهذه الفئة حتى الآن.",
    tablePost: "المنشور",
    tablePlatform: "المنصة",
    tableViews: "المشاهدات",
    tableLikes: "الإعجابات",
    tableEngagement: "التفاعل",
    tableSentiment: "المشاعر",
    sentimentPositive: "إيجابي",
    sentimentOther: "غير إيجابي",

    analyticsTitle: "تحليلات القناة",
    analyticsSubtitle: "التحليلات تُعرض فقط عندما توجد بيانات محسوبة من قناتك.",
    analyticsEmptyTitle: "لا توجد تحليلات بعد",
    analyticsEmptyBody:
      "تحتاج هذه الصفحة إلى قناة YouTube مرتبطة أو تم تحليلها. تُضاف بيانات YouTube العامة في المرحلة الثالثة، والتحليلات الخاصة بعد ربط الحساب في المرحلة السادسة.",
    insightTitle: "قراءة الأداء",
    insightStrength: "نقاط القوة",
    insightWeakness: "نقاط الضعف",
    insightNext: "ما الذي يُنشر تاليًا",
    insightHashtags: "هاشتاجات مقترحة",
    insightBestTime: "أفضل وقت للنشر",

    integrationsTitle: "ربط القنوات",
    integrationsSubtitle: "المنصات المتاحة الآن: YouTube فقط. الباقي يظهر «قريبًا» بدون أي أرقام.",
    socialIntegrations: "قنوات التواصل",
    statusConnected: "متصل",
    statusNotConnected: "غير متصل",
    statusComingSoon: "قريبًا",
    reasonYoutube:
      "تحليل القناة العامة يأتي في المرحلة الثالثة، وربط الحساب الرسمي (OAuth) في المرحلة السادسة. لا يوجد زر ربط وهمي.",
    reasonComingSoon: "غير مدعومة في الإصدار الأول.",
    n8nGate: "أتمتة الـ Workflows (n8n)",
    n8nScenario: "السيناريو المقترح:",
    n8nRecommend: "اربط لوحة التحكم بـ n8n لإطلاق المنشورات أو إرسال تقارير الأداء تلقائيًا.",
    n8nWebhookUrl: "عنوان ويب هوك n8n:",
    n8nSaveBtn: "حفظ العنوان في هذا المتصفح",
    n8nSavedLocally: "محفوظ في هذا المتصفح فقط",
    n8nHowTo: "كيف أبدأ مع n8n؟",
    n8nStep1: "1. افتح لوحة التحكم في n8n.",
    n8nStep2: "2. أنشئ Workflow جديد بـ Webhook trigger.",
    n8nStep3: "3. الصق عنوان الـ Production Webhook أعلاه.",
    n8nStep4: "4. أضف عقدة النشر (LinkedIn أو Gmail).",

    tasksTitle: "إدارة المهام",
    tasksSubtitle: "نظّم مهام النشر والتطوير اليومية والأسبوعية والشهرية.",
    tasksProgressTitle: "معدل إنجاز المهام",
    tasksProgressDesc: "إنجاز مهامك يبقي قناتك حية.",
    tasksFrequencyLabel: "تكرار المهمة",
    tasksTitleLabel: "عنوان المهمة",
    tasksDescLabel: "تفاصيل المهمة",
    addTaskBtn: "إضافة مهمة",
    dailyTab: "يومية",
    weeklyTab: "أسبوعية",
    monthlyTab: "شهرية",
    noTasks: "لا توجد مهام في هذا التبويب حتى الآن.",
  },
  en: {
    brandName: "Mahmoud Khalaf-Allah AI",
    brandSlogan: "AI content dashboard for YouTube creators",
    homeTitle1: "A content dashboard",
    homeTitle2: "built on your own numbers",
    homeSubtitle:
      "Analyze your channel, see what works and why, and get video ideas grounded in your real channel data.",
    enterDashboard: "Enter the dashboard",
    footerRights: "© 2026 Mahmoud Khalaf-Allah AI. All rights reserved.",

    navHome: "Overview",
    navAnalytics: "Analytics",
    navStudio: "Content Studio",
    navAssistant: "Assistant",
    navIntegrations: "Integrations",
    navSettings: "Settings",
    navTasks: "Tasks",

    searchPlaceholder: "Instant search...",
    apiConnected: "API server connected",
    apiOffline: "API unavailable",
    recentNotifications: "Recent notifications",
    noNotifications: "No notifications yet.",
    userTitle: "Mahmoud Khalaf-Allah",
    userRole: "Creator",

    errorTitle: "Could not load the data",
    errorRetry: "Try again",
    comingSoon: "Coming soon",
    comingSoonReason: "This platform is not supported in the first release.",
    demoBadge: "Demo data",

    kpiTotalViews: "Total views",
    kpiEngagement: "Engagement rate",
    kpiCommentsShares: "Comments & shares",
    kpiPositiveShare: "Positive sentiment",
    kpiSampleSize: "n =",
    kpiNoSample: "no data",

    overviewTitle: "Performance overview",
    overviewSubtitle: "Every metric is computed from your stored channel data, not estimated.",
    refreshBtn: "Refresh data",
    chartTitle: "Views and interaction by publish day",
    chartViews: "Views",
    chartInteraction: "Interaction",
    chartEmpty: "No data yet. Connect or analyze a channel to see metrics.",
    aiReportTitle: "AI summary",
    aiEmptyTitle: "No summary yet",
    aiEmptyBody:
      "The summary is built from computed channel facts and appears once the AI layer ships in Phase 5.",
    aiUpdatedTime: "Last updated: —",
    recentContentTitle: "Recent content and performance",
    filterAll: "All",
    loadingContent: "Loading data...",
    noPostsYet: "No videos recorded in this category yet.",
    tablePost: "Post",
    tablePlatform: "Platform",
    tableViews: "Views",
    tableLikes: "Likes",
    tableEngagement: "Engagement",
    tableSentiment: "Sentiment",
    sentimentPositive: "Positive",
    sentimentOther: "Not positive",

    analyticsTitle: "Channel analytics",
    analyticsSubtitle: "Analytics appear only when computed data exists for your channel.",
    analyticsEmptyTitle: "No analytics yet",
    analyticsEmptyBody:
      "This page needs a YouTube channel that has been linked or analyzed. Public YouTube data arrives in Phase 3; private analytics arrive after account linking in Phase 6.",
    insightTitle: "Performance read",
    insightStrength: "What worked",
    insightWeakness: "What did not",
    insightNext: "What to publish next",
    insightHashtags: "Suggested hashtags",
    insightBestTime: "Best posting time",

    integrationsTitle: "Channel connections",
    integrationsSubtitle:
      "YouTube is the only platform in the first release. The rest show a disabled 'coming soon' state with no numbers.",
    socialIntegrations: "Social channels",
    statusConnected: "Connected",
    statusNotConnected: "Not connected",
    statusComingSoon: "Coming soon",
    reasonYoutube:
      "Public channel analysis arrives in Phase 3 and account linking (OAuth) in Phase 6. There is no working connect button yet.",
    reasonComingSoon: "Not supported in the first release.",
    n8nGate: "Workflow automation (n8n)",
    n8nScenario: "Recommended scenario:",
    n8nRecommend:
      "Connect the dashboard to n8n to publish on schedule or email performance reports.",
    n8nWebhookUrl: "n8n webhook URL:",
    n8nSaveBtn: "Save URL in this browser",
    n8nSavedLocally: "Saved in this browser only",
    n8nHowTo: "How do I start with n8n?",
    n8nStep1: "1. Open your n8n workspace.",
    n8nStep2: "2. Create a workflow with a Webhook trigger.",
    n8nStep3: "3. Paste the production webhook URL above.",
    n8nStep4: "4. Add a publishing node (LinkedIn or Gmail).",

    tasksTitle: "Task planner",
    tasksSubtitle: "Organize your daily, weekly and monthly publishing tasks.",
    tasksProgressTitle: "Completion rate",
    tasksProgressDesc: "Finishing your planned tasks keeps the channel alive.",
    tasksFrequencyLabel: "Frequency",
    tasksTitleLabel: "Task title",
    tasksDescLabel: "Details",
    addTaskBtn: "Add task",
    dailyTab: "Daily",
    weeklyTab: "Weekly",
    monthlyTab: "Monthly",
    noTasks: "No tasks in this tab yet.",
  },
};
