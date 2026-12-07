import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders, jsonResponse, readJsonBody } from "../_shared/security.ts";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "openai/gpt-oss-20b";
const MAX_BODY_BYTES = 32_768;
const MAX_SUBJECTS = 10;
const MAX_SUBJECT_NAME_LENGTH = 100;
const MAX_HOURS_PER_DAY = 16;
const MAX_TOPICS_LENGTH = 2000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_PATTERN.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

async function callGroq(messages, { jsonMode = false, maxTokens = 2048 } = {}) {
  const apiKey = Deno.env.get("GROQ_API_KEY");
  if (!apiKey) {
    throw new Error("AI service is not configured. Contact the administrator.");
  }

  const body = {
    model: GROQ_MODEL,
    messages,
    temperature: 0.4,
    max_tokens: maxTokens,
  };
  if (jsonMode) {
    body.response_format = { type: "json_object" };
  }

  let response;
  try {
    response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(45000),
    });
  } catch {
    throw new Error("AI service request timed out. Please try again.");
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("AI service rate limit reached. Please try again in a moment.");
    }
    if (response.status === 401) {
      throw new Error("AI service authentication failed. Contact the administrator.");
    }
    if (response.status === 503) {
      throw new Error("AI service is temporarily unavailable. Please try again later.");
    }
    throw new Error(`AI service error (${response.status}).`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text || !text.trim()) {
    throw new Error("AI service returned an empty response.");
  }
  return text.trim();
}

function fallbackSchedule(subjects, hoursPerDay, examDate, topics) {
  const today = new Date();
  const exam = examDate ? new Date(examDate) : new Date(today.getTime() + 14 * 86400000);
  const daysUntilExam = Math.max(1, Math.ceil((exam.getTime() - today.getTime()) / 86400000));
  const planDays = Math.min(daysUntilExam, 14);
  const tasks = [];

  const subjectList = subjects.length > 0 ? subjects : [{ name: "General Study", color: "violet" }];
  const topicList = topics && topics.trim()
    ? topics.split(/[,\n]/).map((t) => t.trim()).filter(Boolean)
    : [];

  const durationMinutes = Math.min(Math.max(Math.round(hoursPerDay * 60 * 0.6), 30), 120);
  const totalTasks = Math.min(Math.max(planDays, subjectList.length), 14);

  for (let i = 0; i < totalTasks; i++) {
    const subj = subjectList[i % subjectList.length];
    const dayOffset = i % planDays;
    const date = new Date(today.getTime() + dayOffset * 86400000);
    const topic = topicList[i % Math.max(topicList.length, 1)] || "Review and practice";
    tasks.push({
      title: `${subj.name}: ${topic}`,
      description: `Study session for ${subj.name} covering ${topic}.`,
      scheduled_date: date.toISOString().slice(0, 10),
      duration_minutes: durationMinutes,
      subject_name: subj.name,
    });
  }

  return {
    plan_title: `Study Plan (${subjectList.map((s) => s.name).join(", ")})`,
    tasks,
    fallback: true,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: getCorsHeaders(req) });
  }

  if (req.method !== "POST") {
    return jsonResponse(req, { error: "Method not allowed." }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse(req, { error: "Unauthorized." }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("[study-planner] Missing Supabase environment variables.");
      return jsonResponse(req, { error: "Service configuration error." }, 500);
    }

    const supabase = createClient(
      supabaseUrl,
      supabaseAnonKey,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return jsonResponse(req, { error: "Unauthorized." }, 401);
    }

    const parsed = await readJsonBody(req, MAX_BODY_BYTES);
    if (!parsed.ok) {
      return jsonResponse(req, { error: parsed.error }, parsed.status);
    }
    const { subjects, hoursPerDay, examDate, difficulty, topics } = parsed.data;

    // Validation
    if (!Array.isArray(subjects) || subjects.length === 0) {
      return jsonResponse(req, { error: "At least one subject is required." }, 400);
    }
    if (subjects.length > MAX_SUBJECTS) {
      return jsonResponse(req, { error: `Maximum ${MAX_SUBJECTS} subjects allowed.` }, 400);
    }
    const subjectInfo = [];
    for (const s of subjects) {
      const rawName = typeof s === "string" ? s : (s && typeof s === "object" ? (s as Record<string, unknown>).name : "");
      if (typeof rawName !== "string" || !rawName.trim() || rawName.trim().length > MAX_SUBJECT_NAME_LENGTH) {
        return jsonResponse(req, { error: "Each subject must have a valid name." }, 400);
      }
      const rawColor = s && typeof s === "object" && typeof (s as Record<string, unknown>).color === "string"
        ? String((s as Record<string, unknown>).color)
        : "violet";
      subjectInfo.push({ name: rawName.trim(), color: rawColor });
    }

    const numericHours = Number(hoursPerDay);
    if (!Number.isFinite(numericHours) || numericHours < 1 || numericHours > MAX_HOURS_PER_DAY) {
      return jsonResponse(req, { error: "Hours per day must be between 1 and 16." }, 400);
    }
    if (examDate !== undefined && examDate !== null && examDate !== "") {
      if (typeof examDate !== "string" || !isValidCalendarDate(examDate)) {
        return jsonResponse(req, { error: "Invalid exam date." }, 400);
      }
    }
    if (topics !== undefined && topics !== null && (typeof topics !== "string" || topics.length > MAX_TOPICS_LENGTH)) {
      return jsonResponse(req, { error: "Topics description is too long." }, 400);
    }

    const today = new Date();
    const exam = examDate ? new Date(examDate) : null;
    const daysUntilExam = exam ? Math.max(1, Math.ceil((exam - today) / 86400000)) : 14;

    const prompt = `You are an expert academic study planner. Create a realistic, day-by-day study schedule for a student.

Student's information:
- Subjects: ${subjectInfo.map((s) => s.name).join(", ")}
- Available study time per day: ${hoursPerDay} hours
- Exam date: ${examDate || "Not specified"} (${daysUntilExam} days from now)
- Difficulty level: ${difficulty || "moderate"}
- Specific topics to cover: ${topics || "General study — cover all key areas"}

Rules:
1. Distribute study sessions across the available days (up to ${Math.min(daysUntilExam, 14)} days from today).
2. Do not exceed ${hoursPerDay} hours of study tasks per day.
3. Vary subjects to keep the schedule engaging.
4. Each task should be 30-120 minutes.
5. Include a mix of learning new material, reviewing, and practice.
6. Prioritize harder topics earlier and include review sessions closer to the exam.
7. Today's date is ${today.toISOString().slice(0, 10)}.

Return ONLY a JSON object with this exact format:
{
  "plan_title": "A short title for this study plan",
  "tasks": [
    {
      "title": "Short task title (include subject name)",
      "description": "1-2 sentence description of what to study",
      "scheduled_date": "YYYY-MM-DD",
      "duration_minutes": 60,
      "subject_name": "The subject name"
    }
  ]
}

Generate between 5 and 20 tasks. Do not schedule more than ${hoursPerDay} hours of tasks on any single day.`;

    let result;
    try {
      const raw = await callGroq(
        [{ role: "user", content: prompt }],
        { jsonMode: true, maxTokens: 4096 }
      );
      result = JSON.parse(raw);

      if (!result.tasks || !Array.isArray(result.tasks) || result.tasks.length === 0) {
        throw new Error("Invalid AI response format.");
      }

      const todayStr = today.toISOString().slice(0, 10);
      const maxPlanDateStr = new Date(today.getTime() + Math.min(daysUntilExam, 14) * 86400000)
        .toISOString()
        .slice(0, 10);
      const allowedSubjectMap = new Map(subjectInfo.map((s) => [s.name.toLowerCase(), s.name]));

      result.tasks = result.tasks
        .filter((t) =>
          t &&
          typeof t.title === "string" &&
          t.title.trim() &&
          typeof t.scheduled_date === "string" &&
          isValidCalendarDate(t.scheduled_date) &&
          t.scheduled_date >= todayStr &&
          t.scheduled_date <= maxPlanDateStr
        )
        .map((t) => {
          const rawDuration = Number(t.duration_minutes);
          const validDuration = Number.isFinite(rawDuration) && rawDuration > 0
            ? Math.min(Math.max(Math.round(rawDuration), 15), 240)
            : 60;
          const rawSubj = typeof t.subject_name === "string" ? t.subject_name.trim().toLowerCase() : "";
          const matchedSubject = allowedSubjectMap.get(rawSubj) ?? subjectInfo[0].name;
          return {
            ...t,
            title: t.title.trim().slice(0, 200),
            duration_minutes: validDuration,
            subject_name: matchedSubject,
          };
        });
      if (result.tasks.length === 0) {
        throw new Error("AI response contained no valid tasks.");
      }

      // Check daily hour limits
      const dayTotals = {};
      for (const t of result.tasks) {
        const day = t.scheduled_date;
        dayTotals[day] = (dayTotals[day] || 0) + (t.duration_minutes || 60);
      }
      const maxDayMinutes = hoursPerDay * 60;
      const overDays = Object.entries(dayTotals).filter(([, m]) => m > maxDayMinutes);
      if (overDays.length > 0) {
        // Trim overloaded days by removing lowest-priority tasks
        const tasksByDay = {};
        for (const t of result.tasks) {
          const d = t.scheduled_date;
          if (!tasksByDay[d]) tasksByDay[d] = [];
          tasksByDay[d].push(t);
        }
        for (const [day, total] of overDays) {
          let remaining = total;
          const dayTasks = tasksByDay[day];
          // Remove tasks from the end until under limit
          while (remaining > maxDayMinutes && dayTasks.length > 1) {
            const removed = dayTasks.pop();
            remaining -= removed.duration_minutes || 60;
          }
        }
        result.tasks = Object.values(tasksByDay).flat();
      }

      result.fallback = false;
    } catch (aiError) {
      console.error("[study-planner] Groq schedule failed, using fallback:", aiError.message);
      result = fallbackSchedule(subjectInfo, hoursPerDay, examDate, topics);
    }

    return jsonResponse(req, {
      success: true,
      plan_title: result.plan_title || "AI Study Plan",
      tasks: result.tasks,
      source: result.fallback ? "fallback" : "ai",
      fallback: result.fallback,
    });
  } catch (error) {
    console.error("[study-planner] Error:", error?.message ?? error);
    return jsonResponse(req, { error: "Schedule generation failed. Please try again." }, 500);
  }
});
