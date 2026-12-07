import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders, jsonResponse } from "../_shared/security.ts";

const STORAGE_BUCKET = "documents";
const PAGE_SIZE = 100;

/**
 * List all storage objects under a given prefix, following pagination.
 * Returns the full list of object paths.
 */
async function listAllObjects(admin, prefix) {
  const paths = [];
  let offset = 0;

  while (true) {
    const { data, error } = await admin.storage
      .from(STORAGE_BUCKET)
      .list(prefix, { limit: PAGE_SIZE, offset });

    if (error) throw new Error(`Storage list error: ${error.message}`);
    if (!data || data.length === 0) break;

    for (const item of data) {
      const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id) {
        // It's a file
        paths.push(fullPath);
      } else {
        // It's a folder – recurse into it
        const sub = await listAllObjects(admin, fullPath);
        paths.push(...sub);
      }
    }

    offset += data.length;
    if (data.length < PAGE_SIZE) break;
  }

  return paths;
}

/**
 * Delete all storage objects for the user in safe batches.
 */
async function deleteUserStorage(admin, userId) {
  const prefix = userId;
  const paths = await listAllObjects(admin, prefix);
  if (paths.length === 0) return;

  const BATCH = 50;
  for (let i = 0; i < paths.length; i += BATCH) {
    const batch = paths.slice(i, i + BATCH);
    const { error } = await admin.storage.from(STORAGE_BUCKET).remove(batch);
    if (error) {
      throw new Error(`Storage remove error: ${error.message}`);
    }
  }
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
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      console.error("[account-delete] Missing Supabase environment variables.");
      return jsonResponse(req, { error: "Service configuration error." }, 500);
    }

    // Verify JWT and derive user ID from it — never trust the request body for the ID
    const userClient = createClient(
      supabaseUrl,
      supabaseAnonKey,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData?.user) return jsonResponse(req, { error: "Unauthorized." }, 401);
    const userId = userData.user.id;

    const admin = createClient(
      supabaseUrl,
      serviceRoleKey,
      { auth: { persistSession: false } }
    );

    // 1. Delete storage files first — abort if storage cleanup fails so no orphaned files remain
    await deleteUserStorage(admin, userId);

    // 2. Delete owned database rows in dependency order.
    //    RLS is bypassed by the service-role client, so we can do this cleanly.
    //    quiz_responses → quiz_attempts → quiz_questions → quizzes cascade automatically
    //    via ON DELETE CASCADE, but we must handle tables without full cascades.

    // chat_messages → chat_sessions cascade
    const { error: chatSessionErr } = await admin
      .from("chat_sessions")
      .delete()
      .eq("user_id", userId);
    if (chatSessionErr) throw new Error(`chat_sessions: ${chatSessionErr.message}`);

    // study_tasks → (plan deleted below) cascade
    const { error: studyPlanErr } = await admin
      .from("study_plans")
      .delete()
      .eq("user_id", userId);
    if (studyPlanErr) throw new Error(`study_plans: ${studyPlanErr.message}`);

    // study_activity
    const { error: activityErr } = await admin
      .from("study_activity")
      .delete()
      .eq("user_id", userId);
    if (activityErr) throw new Error(`study_activity: ${activityErr.message}`);

    // document_chunks → (document deleted below) cascade
    const { error: documentErr } = await admin
      .from("documents")
      .delete()
      .eq("user_id", userId);
    if (documentErr) throw new Error(`documents: ${documentErr.message}`);

    // quiz_responses → quiz_attempts → quizzes all cascade
    const { error: quizzesErr } = await admin
      .from("quizzes")
      .delete()
      .eq("user_id", userId);
    if (quizzesErr) throw new Error(`quizzes: ${quizzesErr.message}`);

    // subjects
    const { error: subjectsErr } = await admin
      .from("subjects")
      .delete()
      .eq("user_id", userId);
    if (subjectsErr) throw new Error(`subjects: ${subjectsErr.message}`);

    // flashcard_decks — handled by the flashcards service
    const { error: decksErr } = await admin
      .from("flashcard_decks")
      .delete()
      .eq("user_id", userId);
    // If the table doesn't exist the error will be caught below — ignore PGRST error
    if (decksErr && !decksErr.message?.includes("does not exist")) {
      throw new Error(`flashcard_decks: ${decksErr.message}`);
    }

    // notifications
    const { error: notifErr } = await admin
      .from("notifications")
      .delete()
      .eq("user_id", userId);
    if (notifErr && !notifErr.message?.includes("does not exist")) {
      throw new Error(`notifications: ${notifErr.message}`);
    }

    // profiles
    const { error: profileErr } = await admin
      .from("profiles")
      .delete()
      .eq("id", userId);
    if (profileErr) throw new Error(`profiles: ${profileErr.message}`);

    // 3. Delete the auth user — do this last
    const { error: deleteUserError } = await admin.auth.admin.deleteUser(userId);
    if (deleteUserError) throw new Error(`auth.deleteUser: ${deleteUserError.message}`);

    return jsonResponse(req, { success: true });
  } catch (err) {
    console.error("[account-delete]", err?.message ?? err);
    return jsonResponse(req, { error: "Account deletion failed. Please try again." }, 500);
  }
});
