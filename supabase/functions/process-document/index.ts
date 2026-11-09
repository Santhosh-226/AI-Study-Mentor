import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const MAX_PAGES = 500;
const MAX_TEXT_LENGTH = 500_000;
const MAX_CHUNK_SIZE = 2000;
const MIN_CHUNK_SIZE = 500;
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "openai/gpt-oss-20b";
const SUMMARY_BATCH_CHUNKS = 8;
const SUMMARY_MAX_CHARS = 6000;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function chunkText(pages) {
  const chunks = [];
  let currentText = "";
  let currentPage = null;

  for (const page of pages) {
    if (!page.text || page.text.trim().length === 0) continue;
    const pageText = page.text;

    if (currentText.length + pageText.length > MAX_CHUNK_SIZE) {
      if (currentText.trim().length >= MIN_CHUNK_SIZE) {
        chunks.push({ content: currentText.trim(), page_number: currentPage });
        currentText = "";
      }
      if (pageText.length > MAX_CHUNK_SIZE) {
        for (let i = 0; i < pageText.length; i += MAX_CHUNK_SIZE) {
          chunks.push({
            content: pageText.slice(i, i + MAX_CHUNK_SIZE).trim(),
            page_number: page.pageNumber,
          });
        }
        currentText = "";
        currentPage = null;
      } else {
        currentText = pageText;
        currentPage = page.pageNumber;
      }
    } else {
      if (currentPage === null) currentPage = page.pageNumber;
      currentText += (currentText ? "\n\n" : "") + pageText;
    }
  }

  if (currentText.trim().length > 0) {
    chunks.push({ content: currentText.trim(), page_number: currentPage });
  }

  return chunks;
}

async function callGroq(messages, { jsonMode = false, maxTokens = 1024 } = {}) {
  const apiKey = Deno.env.get("GROQ_API_KEY");
  if (!apiKey) {
    throw new Error("AI service is not configured. Contact the administrator.");
  }

  const body = {
    model: GROQ_MODEL,
    messages,
    temperature: 0.3,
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
      signal: AbortSignal.timeout(30000),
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

async function generateSummary(chunks) {
  if (chunks.length === 0) return { summary: null, keyPoints: null };

  const batches = [];
  for (let i = 0; i < chunks.length; i += SUMMARY_BATCH_CHUNKS) {
    const batch = chunks.slice(i, i + SUMMARY_BATCH_CHUNKS);
    const batchText = batch.map((c) => c.content).join("\n\n").slice(0, SUMMARY_MAX_CHARS);
    batches.push(batchText);
  }

  const batchSummaries = [];

  if (batches.length === 1) {
    const prompt = `You are an academic study assistant. Analyze the following document text and provide:
1. A concise summary (2-3 paragraphs, max 200 words)
2. 5 key study points as bullet points

Return ONLY a JSON object with this exact format:
{"summary": "your summary here", "key_points": ["point 1", "point 2", "point 3", "point 4", "point 5"]}

Document text:
${batches[0]}`;

    try {
      const raw = await callGroq(
        [{ role: "user", content: prompt }],
        { jsonMode: true, maxTokens: 1024 }
      );
      const parsed = JSON.parse(raw);
      return {
        summary: typeof parsed.summary === "string" ? parsed.summary : null,
        keyPoints: Array.isArray(parsed.key_points) ? parsed.key_points : null,
      };
    } catch {
      return { summary: null, keyPoints: null };
    }
  }

  // Multi-batch: summarize each batch, then combine
  for (const batchText of batches) {
    try {
      const prompt = `Summarize the following document section in 2-3 sentences. Return ONLY a JSON object: {"summary": "your summary"}.\n\nDocument text:\n${batchText}`;
      const raw = await callGroq(
        [{ role: "user", content: prompt }],
        { jsonMode: true, maxTokens: 256 }
      );
      const parsed = JSON.parse(raw);
      if (parsed.summary) batchSummaries.push(parsed.summary);
    } catch {
      // skip failed batches
    }
  }

  if (batchSummaries.length === 0) {
    return { summary: null, keyPoints: null };
  }

  // Combine intermediate summaries
  const combinedText = batchSummaries.join("\n\n");
  const combinePrompt = `You are an academic study assistant. Based on the following section summaries, provide:
1. A unified concise summary (2-3 paragraphs, max 200 words)
2. 5 key study points as bullet points

Return ONLY a JSON object with this exact format:
{"summary": "your summary here", "key_points": ["point 1", "point 2", "point 3", "point 4", "point 5"]}

Section summaries:
${combinedText}`;

  try {
    const raw = await callGroq(
      [{ role: "user", content: combinePrompt }],
      { jsonMode: true, maxTokens: 1024 }
    );
    const parsed = JSON.parse(raw);
    return {
      summary: typeof parsed.summary === "string" ? parsed.summary : null,
      keyPoints: Array.isArray(parsed.key_points) ? parsed.key_points : null,
    };
  } catch {
    // Fallback: use the first batch summary as the document summary
    return { summary: batchSummaries[0], keyPoints: null };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  let documentId = null;
  let authHeader = null;

  try {
    authHeader = req.headers.get("Authorization");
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
    const userId = userData.user.id;

    const body = await req.json();
    documentId = body.documentId;
    const { pages, numPages } = body;

    if (!documentId) {
      return jsonResponse({ error: "Document ID is required." }, 400);
    }
    if (!Array.isArray(pages) || pages.length === 0) {
      return jsonResponse({ error: "No extractable text found in this PDF." }, 400);
    }
    if (numPages > MAX_PAGES) {
      return jsonResponse({ error: `Document exceeds the ${MAX_PAGES}-page limit.` }, 400);
    }

    const totalTextLength = pages.reduce((sum, p) => sum + (p.text?.length || 0), 0);
    if (totalTextLength > MAX_TEXT_LENGTH) {
      return jsonResponse({ error: "Document text exceeds the maximum supported length." }, 400);
    }
    if (totalTextLength < 10) {
      return jsonResponse({ error: "No readable text was found in this PDF. It may be scanned images." }, 400);
    }

    // Verify document ownership and current status
    const { data: doc, error: docError } = await supabase
      .from("documents")
      .select("id, user_id, status, title")
      .eq("id", documentId)
      .single();

    if (docError || !doc) {
      return jsonResponse({ error: "Document not found." }, 404);
    }
    if (doc.user_id !== userId) {
      return jsonResponse({ error: "Access denied." }, 403);
    }
    if (doc.status === "ready") {
      return jsonResponse({ message: "Document already processed." });
    }

    // Mark as processing
    const { error: updateError } = await supabase
      .from("documents")
      .update({ status: "processing", processing_error: null, updated_at: new Date().toISOString() })
      .eq("id", documentId);

    if (updateError) {
      throw new Error("Failed to update document status.");
    }

    // Delete existing chunks (in case of retry) to avoid duplicates
    await supabase.from("document_chunks").delete().eq("document_id", documentId);

    // Chunk the text
    const chunks = chunkText(pages);

    // Insert chunks
    const chunkRows = chunks.map((chunk, index) => ({
      document_id: documentId,
      user_id: userId,
      chunk_index: index,
      content: chunk.content,
      page_number: chunk.page_number,
      token_count: Math.ceil(chunk.content.length / 4),
    }));

    const { error: chunkError } = await supabase
      .from("document_chunks")
      .insert(chunkRows);

    if (chunkError) {
      throw new Error("Failed to save document chunks.");
    }

    // Generate summary and key points via Groq
    const { summary, keyPoints } = await generateSummary(chunks);

    // Update document to ready
    const updateData = {
      status: "ready",
      page_count: numPages,
      updated_at: new Date().toISOString(),
    };
    if (summary) updateData.summary = summary;
    if (keyPoints) updateData.key_points = keyPoints;

    // If AI failed, store chunks but note the partial status
    if (!summary && !keyPoints) {
      updateData.processing_error = "Text was extracted and chunked, but AI summary generation failed. You can still chat with this document.";
    }

    const { error: finalError } = await supabase
      .from("documents")
      .update(updateData)
      .eq("id", documentId);

    if (finalError) {
      throw new Error("Failed to finalize document.");
    }

    return jsonResponse({
      success: true,
      documentId,
      status: "ready",
      chunkCount: chunks.length,
      summary: !!summary,
      keyPoints: !!keyPoints,
    });
  } catch (error) {
    console.error("[process-document] Error:", error.message);

    // Try to mark the document as failed
    try {
      if (documentId && authHeader) {
        const supabase = createClient(
          Deno.env.get("SUPABASE_URL") ?? "",
          Deno.env.get("SUPABASE_ANON_KEY") ?? "",
          { global: { headers: { Authorization: authHeader } } }
        );
        await supabase
          .from("documents")
          .update({
            status: "failed",
            processing_error: error.message.slice(0, 500),
            updated_at: new Date().toISOString(),
          })
          .eq("id", documentId);
      }
    } catch {
      // ignore cleanup errors
    }

    return jsonResponse({ error: error.message || "Document processing failed." }, 500);
  }
});
