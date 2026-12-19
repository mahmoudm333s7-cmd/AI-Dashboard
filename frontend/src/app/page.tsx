"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { 
  Zap, 
  Sparkles, 
  BarChart3, 
  Share2, 
  Brain,
  Activity,
  ArrowLeft,
  ArrowRight,
  Globe
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

export default function LandingPage() {
  const { language, setLanguage, t, dir } = useLanguage();

  const toggleLanguage = () => {
    setLanguage(language === "ar" ? "en" : "ar");
  };

  const features = [
    {
      title: language === "ar" ? "تحليلات YouTube الخاصة" : "Owner-authorized YouTube analytics",
      description: language === "ar" ? "اربط قناتك بموافقتك واعرض تقارير الأداء التي توفرها YouTube Analytics." : "Connect your channel with consent and view reports supplied by YouTube Analytics.",
      icon: BarChart3,
      color: "#3b82f6"
    },
    {
      title: language === "ar" ? "متابعة النمو التاريخي" : "Historical growth tracking",
      description: language === "ar" ? "تابع المشاهدات واكتساب المشتركين عبر الأيام المتاحة دون اختلاق بيانات مفقودة." : "Track views and subscriber changes across available report days without fabricated data.",
      icon: Activity,
      color: "#60a5fa"
    },
    {
      title: language === "ar" ? "رؤى AI بعد موافقة YouTube" : "AI insights after YouTube approval",
      description: language === "ar" ? "سيتم تفعيلها بعد استيفاء متطلبات YouTube للمقاييس المشتقة، وتظل اختيارية." : "Enabled only after the API project meets YouTube's derived-metrics requirements; always optional.",
      icon: Brain,
      color: "#93c5fd"
    },
    {
      title: language === "ar" ? "وصول آمن للبيانات" : "Read-only, consent-based access",
      description: language === "ar" ? "لا نطلب كلمة مرور YouTube؛ الربط يتم عبر Google OAuth بصلاحيات القراءة فقط." : "We never ask for your YouTube password. Channel access uses read-only Google OAuth.",
      icon: Share2,
      color: "#3b82f6"
    }
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-hidden bg-grid-pattern bg-radial-mesh flex flex-col justify-between" dir={dir}>
      
      {/* Navbar Header */}
      <header className="h-20 max-w-7xl w-full mx-auto px-6 flex items-center justify-between z-10 border-b border-border/20">
        <div className="flex items-center gap-2 font-bold text-lg text-white">
          <div className="p-1.5 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center text-primary">
            <Zap className="w-5 h-5 pulse-glowing-indicator" />
          </div>
          <span className="tracking-wide">{t.brandName}</span>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Language switch button */}
          <button 
            onClick={toggleLanguage}
            className="p-2 rounded-xl bg-zinc-900/50 border border-border hover:border-zinc-800 text-zinc-400 hover:text-white transition-all flex items-center gap-1.5 text-xs font-bold font-mono cursor-pointer"
          >
            <Globe className="w-4 h-4 text-primary" />
            <span>{language === "ar" ? "EN" : "AR"}</span>
          </button>

          <Link href="/login" className="text-xs font-bold text-zinc-300 hover:text-white">
            {language === "ar" ? "تسجيل الدخول" : "Sign in"}
          </Link>
          <Link href="/register" className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:opacity-90">
            {language === "ar" ? "إنشاء حساب" : "Create account"}
          </Link>
          <Link href="/dashboard">
            <div className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 border border-border hover:border-zinc-800 text-zinc-300 hover:text-white text-xs font-bold transition-all cursor-pointer">
              {language === "ar" ? "دخول لوحة التحكم" : "Enter Dashboard"}
              {dir === "rtl" ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            </div>
          </Link>
        </div>
      </header>

      {/* Hero section */}
      <main className="flex-1 flex flex-col items-center justify-center max-w-4xl mx-auto px-6 text-center z-10 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="space-y-6"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-bold">
            <Sparkles className="w-3 h-3 pulse-glowing-indicator" />
            {t.brandSlogan}
          </div>

          {/* Heading title */}
          <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-[1.15]">
            {t.homeTitle1} <br />
            <span className="bg-gradient-to-l from-primary via-accent to-blue-400 bg-clip-text text-transparent">
              {t.homeTitle2}
            </span>
          </h1>

          {/* Subheading */}
          <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto font-medium leading-relaxed">
            {t.homeSubtitle}
          </p>

          {/* Call to Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link href="/dashboard">
              <div className="w-full sm:w-auto px-8 py-4 rounded-xl bg-primary hover:bg-violet-650 text-white font-extrabold text-sm transition-all shadow-xl shadow-primary/20 cursor-pointer flex items-center justify-center gap-2">
                <Zap className="w-4 h-4" /> {t.enterDashboard}
              </div>
            </Link>
          </div>
        </motion.div>

        {/* Features list layout */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 w-full mt-20"
        >
          {features.map((feat, idx) => {
            const Icon = feat.icon;

            return (
              <div 
                key={idx}
                className={`rounded-2xl border border-border glass-panel p-5 ${dir === "rtl" ? "text-right" : "text-left"} flex flex-col justify-between h-44 hover:border-zinc-800 transition-all`}
              >
                <div 
                  className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mb-3"
                  style={{ backgroundColor: `${feat.color}15`, border: `1px solid ${feat.color}25` }}
                >
                  <Icon className="w-4.5 h-4.5" style={{ color: feat.color }} />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-white">{feat.title}</h4>
                  <p className="text-[10px] text-zinc-400 mt-1 leading-relaxed">{feat.description}</p>
                </div>
              </div>
            );
          })}
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="h-16 flex items-center justify-center border-t border-border/10 text-[10px] text-zinc-550 z-10">
        {t.footerRights}
      <div className="mt-4 flex justify-center gap-5 text-xs text-slate-500"><Link href="/privacy" className="hover:text-blue-400 underline">Privacy Policy</Link><Link href="/terms" className="hover:text-blue-400 underline">Terms of Service</Link><a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer" className="hover:text-blue-400 underline">YouTube Terms</a></div>
      </footer>
      
    </div>
  );
}

