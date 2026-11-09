import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "openai/gpt-oss-20b";
const MAX_SUBJECTS = 10;
const MAX_HOURS_PER_DAY = 16;
const MAX_TOPICS_LENGTH = 2000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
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
  const daysUntilExam = Math.max(1, Math.ceil((exam - today) / 86400000));
  const tasks = [];

  const subjectList = subjects.length > 0 ? subjects : [{ name: "General Study", color: "violet" }];
  const topicList = topics && topics.trim()
    ? topics.split(/[,\n]/).map((t) => t.trim()).filter(Boolean)
    : [];

  let dayOffset = 0;
  let topicIdx = 0;
  const totalHours = hoursPerDay * Math.min(daysUntilExam, 14);
  const hoursPerSubject = Math.max(1, Math.floor(totalHours / subjectList.length));

  for (const subj of subjectList) {
    const sessionsNeeded = Math.ceil(hoursPerSubject / 1.5);
    for (let s = 0; s < sessionsNeeded; s++) {
      if (dayOffset >= daysUntilExam) break;
      const date = new Date(today.getTime() + dayOffset * 86400000);
      const topic = topicList[topicIdx % Math.max(topicList.length, 1)] || "Review and practice";
      topicIdx++;
      tasks.push({
        title: `${subj.name}: ${topic}`,
        description: `Study session for ${subj.name} covering ${topic}.`,
        scheduled_date: date.toISOString().slice(0, 10),
        duration_minutes: Math.round(hoursPerDay * 60 * 0.6),
        subject_name: subj.name,
      });
      dayOffset = (dayOffset + 1) % Math.min(daysUntilExam, 14);
    }
  }

  return {
    plan_title: `Study Plan (${subjectList.map((s) => s.name).join(", ")})`,
    tasks,
    fallback: true,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Unauthorized." }, 401);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return jsonResponse({ error: "Unauthorized." }, 401);
    }

    const body = await req.json();
    const { subjects, hoursPerDay, examDate, difficulty, topics } = body;

    // Validation
    if (!Array.isArray(subjects) || subjects.length === 0) {
      return jsonResponse({ error: "At least one subject is required." }, 400);
    }
    if (subjects.length > MAX_SUBJECTS) {
      return jsonResponse({ error: `Maximum ${MAX_SUBJECTS} subjects allowed.` }, 400);
    }
    if (!hoursPerDay || hoursPerDay < 1 || hoursPerDay > MAX_HOURS_PER_DAY) {
      return jsonResponse({ error: "Hours per day must be between 1 and 16." }, 400);
    }
    if (topics && typeof topics === "string" && topics.length > MAX_TOPICS_LENGTH) {
      return jsonResponse({ error: "Topics description is too long." }, 400);
    }

    const subjectInfo = subjects.map((s) => ({
      name: typeof s === "string" ? s : s.name,
      color: typeof s === "object" ? s.color : "violet",
    }));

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

      result.tasks = result.tasks
        .filter((t) => t && typeof t.title === "string" && t.title.trim() && DATE_PATTERN.test(t.scheduled_date ?? ""))
        .map((t) => ({
          ...t,
          title: t.title.trim().slice(0, 200),
          duration_minutes: Math.min(Math.max(t.duration_minutes || 60, 15), 240),
        }));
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

    return jsonResponse({
      success: true,
      plan_title: result.plan_title || "AI Study Plan",
      tasks: result.tasks,
      source: result.fallback ? "fallback" : "ai",
      fallback: result.fallback,
    });
  } catch (error) {
    console.error("[study-planner] Error:", error.message);
    return jsonResponse({ error: error.message || "Schedule generation failed." }, 500);
  }
});
