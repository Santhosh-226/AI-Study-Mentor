import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const EXAM_SECONDS_PER_QUESTION = 60;
const EXPIRY_GRACE_MS = 20000;
const MODES = ["practice", "exam"];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLAYER_COLUMNS = "id, question, options";
const ANSWER_COLUMNS = "id, question, options, correct_answer, explanation";

class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function requireUuid(value, label) {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) {
    throw new ApiError(`Invalid ${label}.`, 400);
  }
  return value;
}

function deadlineMs(attempt) {
  if (!attempt.time_limit_seconds) return null;
  return Date.parse(attempt.started_at) + attempt.time_limit_seconds * 1000;
}

function pastDeadline(attempt, nowMs) {
  const deadline = deadlineMs(attempt);
  return deadline !== null && nowMs >= deadline;
}

function isExpired(attempt, nowMs) {
  const deadline = deadlineMs(attempt);
  return deadline !== null && nowMs > deadline + EXPIRY_GRACE_MS;
}

async function getOwnedAttempt(admin, attemptId, userId) {
  const { data, error } = await admin
    .from("quiz_attempts")
    .select("*")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiError("Attempt not found.", 404);
  return data;
}

async function getOpenAttempt(admin, userId, quizId) {
  const { data, error } = await admin
    .from("quiz_attempts")
    .select("*")
    .eq("user_id", userId)
    .eq("quiz_id", quizId)
    .eq("status", "in_progress")
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function getQuestions(admin, quizId, columns) {
  const { data, error } = await admin
    .from("quiz_questions")
    .select(columns)
    .eq("quiz_id", quizId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

async function getResponseMap(admin, attemptId) {
  const { data, error } = await admin
    .from("quiz_responses")
    .select("question_id, selected_answer")
    .eq("attempt_id", attemptId);
  if (error) throw error;
  return new Map((data ?? []).map((r) => [r.question_id, r.selected_answer]));
}

function toIndex(value) {
  return value === null || value === undefined ? null : Number(value);
}

async function completeAttempt(admin, attempt, timedOut, nowMs) {
  const questions = await getQuestions(admin, attempt.quiz_id, "id, correct_answer");
  const responses = await getResponseMap(admin, attempt.id);

  const total = questions.length;
  const correct = questions.filter((q) => {
    const selected = toIndex(responses.get(q.id));
    return selected !== null && selected === Number(q.correct_answer);
  }).length;
  const percentage = total === 0 ? 0 : Math.round((correct / total) * 100);

  const elapsed = Math.max(0, Math.round((nowMs - Date.parse(attempt.started_at)) / 1000));
  const timeSpent = attempt.time_limit_seconds ? Math.min(elapsed, attempt.time_limit_seconds) : elapsed;

  const { data, error } = await admin
    .from("quiz_attempts")
    .update({
      status: "completed",
      completed_at: new Date(nowMs).toISOString(),
      score: percentage,
      total_questions: total,
      correct_count: correct,
      time_spent_seconds: timeSpent,
      timed_out: timedOut,
    })
    .eq("id", attempt.id)
    .eq("status", "in_progress")
    .select("id")
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

async function buildResults(admin, attempt) {
  const { data: quiz, error: quizError } = await admin
    .from("quizzes")
    .select("id, title, difficulty, subjects!quizzes_subject_id_fkey(name, color)")
    .eq("id", attempt.quiz_id)
    .maybeSingle();
  if (quizError) throw quizError;
  if (!quiz) throw new ApiError("Quiz not found.", 404);

  const questions = await getQuestions(admin, attempt.quiz_id, ANSWER_COLUMNS);
  const responses = await getResponseMap(admin, attempt.id);

  const items = questions.map((q) => {
    const selectedIndex = toIndex(responses.get(q.id));
    const correctIndex = Number(q.correct_answer);
    return {
      questionId: q.id,
      question: q.question,
      options: q.options,
      selectedIndex,
      correctIndex,
      isCorrect: selectedIndex !== null && selectedIndex === correctIndex,
      explanation: q.explanation ?? "",
    };
  });

  const answered = items.filter((i) => i.selectedIndex !== null).length;

  return {
    attempt: {
      id: attempt.id,
      quizId: attempt.quiz_id,
      quizTitle: quiz.title,
      difficulty: quiz.difficulty,
      subjectName: quiz.subjects?.name ?? null,
      subjectColor: quiz.subjects?.color ?? null,
      mode: attempt.mode,
      startedAt: attempt.started_at,
      completedAt: attempt.completed_at,
      timeLimitSeconds: attempt.time_limit_seconds,
      timeSpentSeconds: attempt.time_spent_seconds ?? 0,
      timedOut: attempt.timed_out,
      totalQuestions: attempt.total_questions,
      correctCount: attempt.correct_count ?? 0,
      unansweredCount: attempt.total_questions - answered,
      percentage: attempt.score ?? 0,
    },
    questions: items,
  };
}

async function startAttempt(admin, userId, body) {
  const quizId = requireUuid(body.quizId, "quiz");
  if (!MODES.includes(body.mode)) throw new ApiError("Choose Practice or Exam mode.", 400);

  const { data: quiz, error: quizError } = await admin
    .from("quizzes")
    .select("id")
    .eq("id", quizId)
    .eq("user_id", userId)
    .maybeSingle();
  if (quizError) throw quizError;
  if (!quiz) throw new ApiError("Quiz not found.", 404);

  const questions = await getQuestions(admin, quizId, "id");
  if (questions.length === 0) throw new ApiError("This quiz has no questions.", 422);

  let open = await getOpenAttempt(admin, userId, quizId);
  if (open && isExpired(open, Date.now())) {
    await completeAttempt(admin, open, true, Date.now());
    open = null;
  }
  if (open) return jsonResponse({ attemptId: open.id, resumed: true });

  const { data: created, error } = await admin
    .from("quiz_attempts")
    .insert({
      quiz_id: quizId,
      user_id: userId,
      mode: body.mode,
      status: "in_progress",
      total_questions: questions.length,
      time_limit_seconds: body.mode === "exam" ? questions.length * EXAM_SECONDS_PER_QUESTION : null,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      const existing = await getOpenAttempt(admin, userId, quizId);
      if (existing) return jsonResponse({ attemptId: existing.id, resumed: true });
    }
    throw error;
  }
  return jsonResponse({ attemptId: created.id, resumed: false });
}

async function loadAttempt(admin, userId, body) {
  const attemptId = requireUuid(body.attemptId, "attempt");
  const attempt = await getOwnedAttempt(admin, attemptId, userId);
  if (attempt.status === "completed") return jsonResponse({ status: "completed", attemptId });

  if (isExpired(attempt, Date.now())) {
    await completeAttempt(admin, attempt, true, Date.now());
    return jsonResponse({ status: "completed", attemptId });
  }

  const { data: quiz, error: quizError } = await admin
    .from("quizzes")
    .select("title, difficulty")
    .eq("id", attempt.quiz_id)
    .maybeSingle();
  if (quizError) throw quizError;
  if (!quiz) throw new ApiError("Quiz not found.", 404);

  const questions = await getQuestions(admin, attempt.quiz_id, PLAYER_COLUMNS);
  const responses = await getResponseMap(admin, attempt.id);
  const answers = {};
  for (const [questionId, selected] of responses) {
    if (selected !== null) answers[questionId] = Number(selected);
  }

  const deadline = deadlineMs(attempt);
  return jsonResponse({
    status: "in_progress",
    serverTime: new Date().toISOString(),
    attempt: {
      id: attempt.id,
      mode: attempt.mode,
      quizTitle: quiz.title,
      difficulty: quiz.difficulty,
      totalQuestions: questions.length,
      startedAt: attempt.started_at,
      deadline: deadline === null ? null : new Date(deadline).toISOString(),
      timeLimitSeconds: attempt.time_limit_seconds,
    },
    questions,
    answers,
  });
}

function feedbackFor(question, selectedIndex) {
  const correctIndex = Number(question.correct_answer);
  return {
    isCorrect: selectedIndex === correctIndex,
    correctIndex,
    explanation: question.explanation ?? "",
  };
}

async function saveAnswer(admin, userId, body) {
  const attemptId = requireUuid(body.attemptId, "attempt");
  const questionId = requireUuid(body.questionId, "question");
  const selectedIndex = body.selectedIndex === null ? null : body.selectedIndex;
  if (selectedIndex !== null && !(Number.isInteger(selectedIndex) && selectedIndex >= 0 && selectedIndex <= 3)) {
    throw new ApiError("Choose one of the four options.", 400);
  }

  const attempt = await getOwnedAttempt(admin, attemptId, userId);
  if (attempt.status !== "in_progress") {
    throw new ApiError("This attempt has already been submitted.", 409, "completed");
  }
  if (isExpired(attempt, Date.now())) {
    throw new ApiError("Time is up for this attempt.", 409, "expired");
  }

  const { data: question, error: questionError } = await admin
    .from("quiz_questions")
    .select(ANSWER_COLUMNS)
    .eq("id", questionId)
    .eq("quiz_id", attempt.quiz_id)
    .maybeSingle();
  if (questionError) throw questionError;
  if (!question) throw new ApiError("Question not found in this quiz.", 404);

  if (attempt.mode === "practice") {
    if (selectedIndex === null) throw new ApiError("Choose an option first.", 400);

    const { data: existing, error: existingError } = await admin
      .from("quiz_responses")
      .select("selected_answer")
      .eq("attempt_id", attemptId)
      .eq("question_id", questionId)
      .maybeSingle();
    if (existingError) throw existingError;

    if (existing?.selected_answer !== null && existing?.selected_answer !== undefined) {
      return jsonResponse(feedbackFor(question, Number(existing.selected_answer)));
    }

    const { error } = await admin.from("quiz_responses").upsert(
      {
        attempt_id: attemptId,
        question_id: questionId,
        user_id: userId,
        selected_answer: String(selectedIndex),
        is_correct: selectedIndex === Number(question.correct_answer),
      },
      { onConflict: "attempt_id,question_id" },
    );
    if (error) throw error;
    return jsonResponse(feedbackFor(question, selectedIndex));
  }

  const { error } = await admin.from("quiz_responses").upsert(
    {
      attempt_id: attemptId,
      question_id: questionId,
      user_id: userId,
      selected_answer: selectedIndex === null ? null : String(selectedIndex),
      is_correct: selectedIndex === null ? null : selectedIndex === Number(question.correct_answer),
    },
    { onConflict: "attempt_id,question_id" },
  );
  if (error) throw error;
  return jsonResponse({ saved: true });
}

async function submitAttempt(admin, userId, body) {
  const attemptId = requireUuid(body.attemptId, "attempt");
  const attempt = await getOwnedAttempt(admin, attemptId, userId);
  if (attempt.status === "completed") {
    throw new ApiError("This attempt has already been submitted.", 409, "completed");
  }

  const nowMs = Date.now();
  const claimed = await completeAttempt(admin, attempt, pastDeadline(attempt, nowMs), nowMs);
  if (!claimed) {
    throw new ApiError("This attempt has already been submitted.", 409, "completed");
  }

  const completed = await getOwnedAttempt(admin, attemptId, userId);
  return jsonResponse(await buildResults(admin, completed));
}

async function attemptResults(admin, userId, body) {
  const attemptId = requireUuid(body.attemptId, "attempt");
  const attempt = await getOwnedAttempt(admin, attemptId, userId);
  if (attempt.status !== "completed") {
    throw new ApiError("This attempt has not been submitted yet.", 409, "in_progress");
  }
  return jsonResponse(await buildResults(admin, attempt));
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
    if (!authHeader) {
      return jsonResponse({ error: "Unauthorized." }, 401);
    }

    const userClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) {
      return jsonResponse({ error: "Unauthorized." }, 401);
    }
    const userId = userData.user.id;

    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } },
    );

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return jsonResponse({ error: "Invalid request." }, 400);
    }

    switch (body.action) {
      case "start":
        return await startAttempt(admin, userId, body);
      case "load":
        return await loadAttempt(admin, userId, body);
      case "answer":
        return await saveAnswer(admin, userId, body);
      case "submit":
        return await submitAttempt(admin, userId, body);
      case "results":
        return await attemptResults(admin, userId, body);
      default:
        return jsonResponse({ error: "Unknown action." }, 400);
    }
  } catch (err) {
    if (err instanceof ApiError) {
      return jsonResponse({ error: err.message, code: err.code ?? null }, err.status);
    }
    console.error("[quiz-session]", err?.message ?? err);
    return jsonResponse({ error: "Something went wrong. Please try again." }, 500);
  }
});
