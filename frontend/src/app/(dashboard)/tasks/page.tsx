"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { CheckSquare, Plus, Trash2, Calendar, TrendingUp } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

interface Task {
  id: number;
  title: string;
  description: string;
  frequency: "daily" | "weekly" | "monthly";
  completed: boolean;
}

export default function TasksPage() {
  const { t, dir, language } = useLanguage();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState<"daily" | "weekly" | "monthly">("daily");
  const [activeTab, setActiveTab] = useState<"daily" | "weekly" | "monthly">("daily");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("ai_dashboard_tasks");
    if (saved) {
      setTasks(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem("ai_dashboard_tasks", JSON.stringify(tasks));
  }, [tasks]);

  const addTask = () => {
    if (!title.trim()) return;
    const newTask: Task = {
      id: Date.now(),
      title: title.trim(),
      description: description.trim(),
      frequency,
      completed: false,
    };
    setTasks((prev) => [...prev, newTask]);
    setTitle("");
    setDescription("");
  };

  const toggleTask = (id: number) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  };

  const deleteTask = (id: number) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const filteredTasks = tasks.filter((t) => t.frequency === activeTab);
  const completedCount = tasks.filter((t) => t.completed).length;
  const completionRate = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;

  const tabs: { key: "daily" | "weekly" | "monthly"; label: string }[] = [
    { key: "daily", label: t.dailyTab },
    { key: "weekly", label: t.weeklyTab },
    { key: "monthly", label: t.monthlyTab },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
      dir={dir}
    >
      {/* Header */}
      <div className={dir === "rtl" ? "text-right" : "text-left"}>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">{t.tasksTitle}</h1>
        <p className="text-sm text-zinc-400 mt-1">{t.tasksSubtitle}</p>
      </div>

      {/* Progress card */}
      <div className="rounded-2xl border border-border glass-panel p-6">
        <div className="flex items-center gap-3 mb-4">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          <h3 className="font-bold text-white text-base">{t.tasksProgressTitle}</h3>
        </div>
        <p className="text-xs text-zinc-400 mb-4">{t.tasksProgressDesc}</p>
        <div className="w-full bg-zinc-900 rounded-full h-3 overflow-hidden">
          <div
            className="bg-emerald-500 h-3 rounded-full transition-all"
            style={{ width: `${completionRate}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-[10px] text-zinc-500">
          <span>{language === "ar" ? "مكتمل" : "Completed"}</span>
          <span>{completionRate}%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add task form */}
        <div className="rounded-2xl border border-border glass-panel p-5 space-y-5 h-fit">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-white text-base">
              {language === "ar" ? "إضافة مهمة جديدة" : "Add New Task"}
            </h3>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-bold">{t.tasksTitleLabel}</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-zinc-950/80 border border-border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-primary/50 transition-colors"
                placeholder={language === "ar" ? "عنوان المهمة..." : "Task title..."}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-bold">{t.tasksDescLabel}</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full bg-zinc-950/80 border border-border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-primary/50 transition-colors resize-none"
                placeholder={language === "ar" ? "تفاصيل المهمة..." : "Task details..."}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 font-bold">{t.tasksFrequencyLabel}</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as "daily" | "weekly" | "monthly")}
                className="w-full bg-zinc-950/80 border border-border rounded-xl px-3.5 py-2.5 text-sm text-zinc-300 focus:outline-none focus:border-primary/50 transition-colors"
              >
                <option value="daily">{t.dailyTab}</option>
                <option value="weekly">{t.weeklyTab}</option>
                <option value="monthly">{t.monthlyTab}</option>
              </select>
            </div>

            <button
              onClick={addTask}
              disabled={!title.trim()}
              className="w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all bg-primary hover:bg-violet-650 text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              {t.addTaskBtn}
            </button>
          </div>
        </div>

        {/* Tasks list */}
        <div className="rounded-2xl border border-border glass-panel p-5 lg:col-span-2 space-y-5">
          {/* Tabs */}
          <div className="flex gap-1.5 p-1 rounded-xl bg-zinc-900 border border-border">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                  activeTab === tab.key
                    ? "bg-primary text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Task items */}
          <div className="space-y-3">
            {filteredTasks.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-sm text-zinc-500">
                {t.noTasks}
              </div>
            ) : (
              filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                    task.completed
                      ? "bg-emerald-500/5 border-emerald-500/20"
                      : "bg-zinc-950/50 border-border"
                  }`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleTask(task.id)}
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                          task.completed
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : "border-zinc-600 hover:border-primary"
                        }`}
                      >
                        {task.completed && <CheckSquare className="w-3.5 h-3.5" />}
                      </button>
                      <h4
                        className={`font-bold text-sm ${
                          task.completed ? "text-zinc-500 line-through" : "text-white"
                        }`}
                      >
                        {task.title}
                      </h4>
                    </div>
                    {task.description && (
                      <p className="text-xs text-zinc-400 mt-2 mr-7">{task.description}</p>
                    )}
                  </div>

                  <button
                    onClick={() => deleteTask(task.id)}
                    className="p-2 rounded-lg hover:bg-rose-500/10 text-zinc-500 hover:text-rose-400 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
