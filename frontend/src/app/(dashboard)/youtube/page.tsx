"use client";

import { FormEvent, useState } from "react";
import { AlertTriangle, ExternalLink, PlayCircle, Search, Users, Eye, Video } from "lucide-react";
import { Youtube } from "@/components/BrandIcons";
import { apiRequest, ApiError } from "@/lib/api";
import { useLanguage } from "@/lib/LanguageContext";

type Channel = {
  channel_id: string;
  title: string;
  description: string;
  custom_url?: string | null;
  thumbnail_url?: string | null;
  published_at?: string | null;
  country?: string | null;
  subscriber_count: number | null;
  view_count: number | null;
  video_count: number | null;
};
type VideoItem = {
  video_id: string;
  title: string;
  description: string;
  thumbnail_url?: string | null;
  published_at?: string | null;
  duration?: string | null;
  view_count: number | null;
  like_count: number | null;
  comment_count: number | null;
};
type VideosResponse = { channel_id: string; videos: VideoItem[]; retrieved_at: number };

const number = (value: number | null) => value === null ? "—" : new Intl.NumberFormat().format(value);
const date = (value?: string | null) => value ? new Date(value).toLocaleDateString() : "—";

export default function YouTubePage() {
  const { language, dir } = useLanguage();
  const ar = language === "ar";
  const [identifier, setIdentifier] = useState("");
  const [channel, setChannel] = useState<Channel | null>(null);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retrievedAt, setRetrievedAt] = useState<number | null>(null);

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (!identifier.trim()) return;
    setLoading(true);
    setError(null);
    setChannel(null);
    setVideos([]);
    try {
      const result = await apiRequest<Channel>(`/youtube/channel?handle=${encodeURIComponent(identifier.trim())}`);
      setChannel(result);
      const recent = await apiRequest<VideosResponse>(`/youtube/videos?channel_id=${encodeURIComponent(result.channel_id)}&limit=10`);
      setVideos(recent.videos);
      setRetrievedAt(recent.retrieved_at);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : (ar ? "حدث خطأ غير متوقع." : "An unexpected error occurred."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main dir={dir} className="space-y-8">
      <header className={ar ? "text-right" : "text-left"}>
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400"><PlayCircle className="w-6 h-6" /></div>
          <span className="text-xs uppercase tracking-widest text-primary font-bold">YouTube Data API v3</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white">{ar ? "استكشاف قنوات YouTube" : "YouTube Channel Explorer"}</h1>
        <p className="mt-2 text-sm text-zinc-400 max-w-2xl">{ar ? "اعرض البيانات العامة الحقيقية للقناة وأحدث الفيديوهات. لا نطلب صلاحية الدخول إلى حسابك ولا نعرض بيانات YouTube Studio الخاصة." : "Explore real public channel data and recent uploads. No Google sign-in is required, and private YouTube Studio analytics are not shown."}</p>
      </header>

      <form onSubmit={search} className="rounded-2xl border border-border glass-panel p-5 flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <label htmlFor="youtube-channel" className="block text-xs text-zinc-400 mb-2">{ar ? "رابط القناة أو الـ Handle أو Channel ID" : "Channel URL, handle, or channel ID"}</label>
          <input id="youtube-channel" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="@GoogleDevelopers" className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-3 text-sm text-white outline-none focus:border-primary" />
        </div>
        <button disabled={loading || !identifier.trim()} className="self-end rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white flex items-center justify-center gap-2 disabled:opacity-50">
          <Search className="w-4 h-4" /> {loading ? (ar ? "جاري التحميل..." : "Loading...") : (ar ? "تحليل القناة" : "Load channel")}
        </button>
      </form>

      {error && <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 flex gap-3 text-sm text-rose-200"><AlertTriangle className="w-5 h-5 shrink-0" /> <div><p className="font-bold mb-1">{ar ? "تعذر تحميل بيانات YouTube" : "Could not load YouTube data"}</p><p>{error}</p></div></div>}

      {channel && (
        <>
          <section className="rounded-2xl border border-border glass-panel p-6">
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              {channel.thumbnail_url && <img src={channel.thumbnail_url} alt="" className="w-20 h-20 rounded-full border border-border" />}
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-bold text-white">{channel.title}</h2>
                <p className="text-xs text-zinc-500 mt-1">{channel.custom_url || channel.channel_id}{channel.country ? ` · ${channel.country}` : ""}</p>
                <p className="text-sm text-zinc-400 mt-3 line-clamp-3">{channel.description || (ar ? "لا يوجد وصف عام." : "No public description.")}</p>
                <a href={`https://www.youtube.com/channel/${channel.channel_id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary mt-3 hover:underline">{ar ? "فتح القناة" : "Open channel"} <ExternalLink className="w-3 h-3" /></a>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
              {[
                { label: ar ? "المشتركون" : "Subscribers", value: number(channel.subscriber_count), icon: Users },
                { label: ar ? "المشاهدات" : "Channel views", value: number(channel.view_count), icon: Eye },
                { label: ar ? "عدد الفيديوهات" : "Videos", value: number(channel.video_count), icon: Video },
              ].map((metric) => <div key={metric.label} className="rounded-xl bg-zinc-950/70 border border-zinc-800 p-4"><metric.icon className="w-4 h-4 text-primary mb-3" /><p className="text-xs text-zinc-500">{metric.label}</p><p className="text-xl font-extrabold text-white mt-1">{metric.value}</p></div>)}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold text-white">{ar ? "أحدث الفيديوهات العامة" : "Recent public videos"}</h2><span className="text-[10px] text-zinc-500">{ar ? "وقت الجلب" : "Retrieved"}: {retrievedAt ? new Date(retrievedAt * 1000).toLocaleString() : "—"}</span></div>
            {videos.length === 0 ? <div className="rounded-xl border border-border p-8 text-center text-sm text-zinc-500">{ar ? "لا توجد فيديوهات عامة متاحة." : "No public videos are available."}</div> : <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {videos.map((video) => <article key={video.video_id} className="rounded-2xl border border-border glass-panel overflow-hidden flex flex-col sm:flex-row">
                {video.thumbnail_url && <img src={video.thumbnail_url} alt="" className="w-full sm:w-40 aspect-video sm:aspect-auto object-cover bg-zinc-950" />}
                <div className="p-4 min-w-0 flex-1"><a href={`https://www.youtube.com/watch?v=${video.video_id}`} target="_blank" rel="noreferrer" className="font-bold text-sm text-white hover:text-primary line-clamp-2">{video.title}</a><p className="text-[10px] text-zinc-500 mt-2">{date(video.published_at)}</p><div className="flex flex-wrap gap-3 mt-4 text-[11px] text-zinc-400"><span>{ar ? "مشاهدة" : "Views"}: {number(video.view_count)}</span><span>{ar ? "إعجاب" : "Likes"}: {number(video.like_count)}</span><span>{ar ? "تعليقات" : "Comments"}: {number(video.comment_count)}</span></div></div>
              </article>)}
            </div>}
          </section>
          <p className="text-[10px] text-zinc-600">{ar ? "هذه أرقام عامة من YouTube Data API وليست بيانات Reach أو Impressions أو Watch Time من YouTube Studio. قد تكون بعض الإحصاءات مخفية." : "These are public YouTube Data API counters, not YouTube Studio reach, impressions, or watch-time analytics. Some counters may be hidden."}</p>
        </>
      )}
    </main>
  );
}
