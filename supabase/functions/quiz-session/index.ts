import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders, jsonResponse as sharedJsonResponse, readJsonBody } from "../_shared/security.ts";

const MAX_BODY_BYTES = 16_384;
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
    headers: { "Content-Type": "application/json" },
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

/** Fisher-Yates shuffle — returns a new array */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Build shuffle metadata for a list of questions.
 * Returns:
 *   shuffledQuestionIds  — question IDs in randomised display order
 *   optionPermutations   — map of questionId → [shuffled option index list]
 *   remappedAnswers      — map of questionId → new correct index after shuffle
 */
function buildShuffleMeta(questions) {
  const shuffledQuestionIds = shuffle(questions.map((q) => q.id));
  const optionPermutations = {};
  const remappedAnswers = {};

  for (const q of questions) {
    const optionCount = Array.isArray(q.options) ? q.options.length : 4;
    const originalCorrect = Number(q.correct_answer);
    const perm = shuffle([...Array(optionCount).keys()]); // e.g. [2,0,3,1]
    optionPermutations[q.id] = perm;
    // The new index of the correct option is wherever `originalCorrect` landed
    remappedAnswers[q.id] = perm.indexOf(originalCorrect);
  }

  return { shuffledQuestionIds, optionPermutations, remappedAnswers };
}

/**
 * Apply shuffle to a question's options array and return the reordered options.
 */
function applyOptionShuffle(options, permutation) {
  if (!Array.isArray(options) || !Array.isArray(permutation)) return options;
  return permutation.map((i) => options[i]);
}

async function completeAttempt(admin, attempt, timedOut, nowMs) {
  const questions = await getQuestions(admin, attempt.quiz_id, "id, correct_answer");
  const responses = await getResponseMap(admin, attempt.id);

  // Use remapped correct answers from metadata if shuffle was applied
  const meta = attempt.metadata ?? {};
  const remappedAnswers = meta.remappedAnswers ?? {};

  const total = questions.length;
  const correct = questions.filter((q) => {
    const selected = toIndex(responses.get(q.id));
    // The user selected an index in the shuffled option space
    // Remapped answer is the correct index in the same shuffled space
    const correctIndex = remappedAnswers[q.id] !== undefined
      ? remappedAnswers[q.id]
      : Number(q.correct_answer);
    return selected !== null && selected === correctIndex;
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

  // Use shuffle metadata if present
  const meta = attempt.metadata ?? {};
  const shuffledQuestionIds = meta.shuffledQuestionIds ?? questions.map((q) => q.id);
  const optionPermutations = meta.optionPermutations ?? {};
  const remappedAnswers = meta.remappedAnswers ?? {};

  const questionById = new Map(questions.map((q) => [q.id, q]));

  const items = shuffledQuestionIds.map((qid) => {
    const q = questionById.get(qid);
    if (!q) return null;
    const selectedIndex = toIndex(responses.get(qid));
    const perm = optionPermutations[qid];
    const correctIndex = remappedAnswers[qid] !== undefined
      ? remappedAnswers[qid]
      : Number(q.correct_answer);
    const shuffledOptions = perm ? applyOptionShuffle(q.options, perm) : q.options;
    return {
      questionId: q.id,
      question: q.question,
      options: shuffledOptions,
      selectedIndex,
      correctIndex,
      isCorrect: selectedIndex !== null && selectedIndex === correctIndex,
      explanation: q.explanation ?? "",
    };
  }).filter(Boolean);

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

  // `forceNew` lets a "Retake" action bypass the open-attempt resume logic.
  const forceNew = body.forceNew === true;

  const { data: quiz, error: quizError } = await admin
    .from("quizzes")
    .select("id")
    .eq("id", quizId)
    .eq("user_id", userId)
    .maybeSingle();
  if (quizError) throw quizError;
  if (!quiz) throw new ApiError("Quiz not found.", 404);

  const questions = await getQuestions(admin, quizId, "id, options, correct_answer");
  if (questions.length === 0) throw new ApiError("This quiz has no questions.", 422);

  if (!forceNew) {
    let open = await getOpenAttempt(admin, userId, quizId);
    if (open && isExpired(open, Date.now())) {
      await completeAttempt(admin, open, true, Date.now());
      open = null;
    }
    if (open) return jsonResponse({ attemptId: open.id, resumed: true });
  } else {
    // Force-complete any open attempt for this quiz before starting fresh
    const open = await getOpenAttempt(admin, userId, quizId);
    if (open) {
      await completeAttempt(admin, open, false, Date.now());
    }
  }

  // Build shuffle metadata
  const { shuffledQuestionIds, optionPermutations, remappedAnswers } = buildShuffleMeta(questions);

  const { data: created, error } = await admin
    .from("quiz_attempts")
    .insert({
      quiz_id: quizId,
      user_id: userId,
      mode: body.mode,
      status: "in_progress",
      total_questions: questions.length,
      time_limit_seconds: body.mode === "exam" ? questions.length * EXAM_SECONDS_PER_QUESTION : null,
      metadata: { shuffledQuestionIds, optionPermutations, remappedAnswers },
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

  const rawQuestions = await getQuestions(admin, attempt.quiz_id, PLAYER_COLUMNS);
  const responses = await getResponseMap(admin, attempt.id);
  const answers = {};
  for (const [questionId, selected] of responses) {
    if (selected !== null) answers[questionId] = Number(selected);
  }

  // Apply shuffle order from stored metadata
  const meta = attempt.metadata ?? {};
  const shuffledQuestionIds = meta.shuffledQuestionIds ?? rawQuestions.map((q) => q.id);
  const optionPermutations = meta.optionPermutations ?? {};

  const questionById = new Map(rawQuestions.map((q) => [q.id, q]));

  const questions = shuffledQuestionIds
    .map((qid) => {
      const q = questionById.get(qid);
      if (!q) return null;
      const perm = optionPermutations[qid];
      return {
        id: q.id,
        question: q.question,
        // Serve options in shuffled order — correct_answer NOT included
        options: perm ? applyOptionShuffle(q.options, perm) : q.options,
      };
    })
    .filter(Boolean);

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

function feedbackFor(remappedCorrectIndex, selectedIndex, explanation) {
  return {
    isCorrect: selectedIndex === remappedCorrectIndex,
    correctIndex: remappedCorrectIndex,
    explanation: explanation ?? "",
  };
}

async function saveAnswer(req, admin, userId, body) {
  const attemptId = requireUuid(body.attemptId, "attempt");
  const questionId = requireUuid(body.questionId, "question");
  const selectedIndex = body.selectedIndex === null ? null : body.selectedIndex;
  if (selectedIndex !== null && !Number.isInteger(selectedIndex)) {
    throw new ApiError("Invalid answer selection.", 400);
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

  const optionCount = Array.isArray(question.options) && question.options.length > 0
    ? question.options.length
    : 4;
  if (selectedIndex !== null && (selectedIndex < 0 || selectedIndex >= optionCount)) {
    throw new ApiError(`Choose one of the ${optionCount} options.`, 400);
  }

  // Look up the remapped correct index from attempt metadata (validated)
  const meta = attempt.metadata && typeof attempt.metadata === "object" ? attempt.metadata : {};
  const remappedAnswers = meta.remappedAnswers && typeof meta.remappedAnswers === "object" ? meta.remappedAnswers : {};
  const rawRemapped = remappedAnswers[questionId];
  const remappedCorrectIndex = Number.isInteger(rawRemapped) && rawRemapped >= 0 && rawRemapped < optionCount
    ? rawRemapped
    : Number(question.correct_answer);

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
      return sharedJsonResponse(req, feedbackFor(remappedCorrectIndex, Number(existing.selected_answer), question.explanation));
    }

    // Use ignoreDuplicates so concurrent requests cannot overwrite a locked practice answer
    const { error } = await admin.from("quiz_responses").upsert(
      {
        attempt_id: attemptId,
        question_id: questionId,
        user_id: userId,
        selected_answer: String(selectedIndex),
        is_correct: selectedIndex === remappedCorrectIndex,
      },
      { onConflict: "attempt_id,question_id", ignoreDuplicates: true },
    );
    if (error) throw error;

    const { data: savedRow } = await admin
      .from("quiz_responses")
      .select("selected_answer")
      .eq("attempt_id", attemptId)
      .eq("question_id", questionId)
      .maybeSingle();
    const finalSelected = savedRow?.selected_answer != null ? Number(savedRow.selected_answer) : selectedIndex;
    return sharedJsonResponse(req, feedbackFor(remappedCorrectIndex, finalSelected, question.explanation));
  }

  // Exam mode — save answer only if attempt is still in_progress, and do NOT return correct answer or explanation
  const { data: stillOpen } = await admin
    .from("quiz_attempts")
    .select("status")
    .eq("id", attemptId)
    .eq("status", "in_progress")
    .maybeSingle();
  if (!stillOpen) {
    throw new ApiError("This attempt has already been submitted.", 409, "completed");
  }

  const { error } = await admin.from("quiz_responses").upsert(
    {
      attempt_id: attemptId,
      question_id: questionId,
      user_id: userId,
      selected_answer: selectedIndex === null ? null : String(selectedIndex),
      is_correct: selectedIndex === null ? null : selectedIndex === remappedCorrectIndex,
    },
    { onConflict: "attempt_id,question_id" },
  );
  if (error) throw error;
  return sharedJsonResponse(req, { saved: true });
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
    return new Response(null, { status: 200, headers: getCorsHeaders(req) });
  }
  if (req.method !== "POST") {
    return sharedJsonResponse(req, { error: "Method not allowed." }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return sharedJsonResponse(req, { error: "Unauthorized." }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      console.error("[quiz-session] Missing Supabase environment variables.");
      return sharedJsonResponse(req, { error: "Service configuration error." }, 500);
    }

    const userClient = createClient(
      supabaseUrl,
      supabaseAnonKey,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) {
      return sharedJsonResponse(req, { error: "Unauthorized." }, 401);
    }
    const userId = userData.user.id;

    const admin = createClient(
      supabaseUrl,
      serviceRoleKey,
      { auth: { persistSession: false } },
    );

    const parsedBody = await readJsonBody(req, MAX_BODY_BYTES);
    if (!parsedBody.ok) {
      return sharedJsonResponse(req, { error: parsedBody.error }, parsedBody.status);
    }
    const body = parsedBody.data;

    let res: Response;
    switch (body.action) {
      case "start":
        res = await startAttempt(admin, userId, body);
        break;
      case "load":
        res = await loadAttempt(admin, userId, body);
        break;
      case "answer":
        return await saveAnswer(req, admin, userId, body);
      case "submit":
        res = await submitAttempt(admin, userId, body);
        break;
      case "results":
        res = await attemptResults(admin, userId, body);
        break;
      default:
        return sharedJsonResponse(req, { error: "Unknown action." }, 400);
    }
    const data = await res.json();
    return sharedJsonResponse(req, data, res.status);
  } catch (err) {
    if (err instanceof ApiError) {
      return sharedJsonResponse(req, { error: err.message, code: err.code ?? null }, err.status);
    }
    console.error("[quiz-session]", err?.message ?? err);
    return sharedJsonResponse(req, { error: "Something went wrong. Please try again." }, 500);
  }
});
