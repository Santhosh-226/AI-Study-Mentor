import { supabase } from '@/lib/supabase';
import { invokeEdgeFunction } from '@/services/edgeFunctions';

export async function generateFlashcards(input) {
  const data = await invokeEdgeFunction('generate-quiz', { ...input, kind: 'flashcards' });
  if (!Array.isArray(data?.cards) || data.cards.length === 0) {
    throw new Error('The AI response was incomplete. Please regenerate the flashcards.');
  }
  return data.cards;
}

export async function saveFlashcardDeck({ title, subjectId, documentId, topic, source, generationSettings, cards }) {
  const { data: deck, error } = await supabase
    .from('flashcard_decks')
    .insert({
      title,
      subject_id: subjectId,
      document_id: documentId,
      topic,
      source,
      card_count: cards.length,
      generation_settings: generationSettings,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to save the deck: ${error.message}`);

  const rows = cards.map((card, position) => ({
    deck_id: deck.id,
    position,
    front: card.front,
    back: card.back,
  }));
  const { error: cardsError } = await supabase.from('flashcards').insert(rows);
  if (cardsError) {
    await supabase.from('flashcard_decks').delete().eq('id', deck.id);
    throw new Error(`Failed to save the flashcards: ${cardsError.message}`);
  }
  return deck;
}

function countStatuses(cards) {
  const progress = { known: 0, revision: 0, unseen: 0 };
  for (const card of cards) progress[card.status] += 1;
  return progress;
}

export async function fetchDeckSummaries() {
  const [decksRes, cardsRes] = await Promise.all([
    supabase
      .from('flashcard_decks')
      .select('id, title, card_count, source, topic, created_at, subjects!flashcard_decks_subject_id_fkey(name, color)')
      .order('created_at', { ascending: false }),
    supabase.from('flashcards').select('deck_id, status'),
  ]);
  if (decksRes.error) throw new Error(`Failed to load flashcard decks: ${decksRes.error.message}`);
  if (cardsRes.error) throw new Error(`Failed to load flashcard progress: ${cardsRes.error.message}`);

  const cardsByDeck = new Map();
  for (const card of cardsRes.data ?? []) {
    if (!cardsByDeck.has(card.deck_id)) cardsByDeck.set(card.deck_id, []);
    cardsByDeck.get(card.deck_id).push(card);
  }

  return (decksRes.data ?? []).map((deck) => ({
    ...deck,
    progress: countStatuses(cardsByDeck.get(deck.id) ?? []),
  }));
}

export async function fetchDeck(deckId) {
  const [deckRes, cardsRes] = await Promise.all([
    supabase
      .from('flashcard_decks')
      .select('id, title, source, topic, card_count, created_at, subjects!flashcard_decks_subject_id_fkey(name, color)')
      .eq('id', deckId)
      .maybeSingle(),
    supabase
      .from('flashcards')
      .select('id, position, front, back, status, review_count, last_reviewed_at')
      .eq('deck_id', deckId)
      .order('position', { ascending: true }),
  ]);
  if (deckRes.error) throw new Error(`Failed to load the deck: ${deckRes.error.message}`);
  if (cardsRes.error) throw new Error(`Failed to load the cards: ${cardsRes.error.message}`);
  return { deck: deckRes.data, cards: cardsRes.data ?? [] };
}

export async function saveCardProgress(card, status) {
  const { error } = await supabase
    .from('flashcards')
    .update({
      status,
      review_count: card.review_count + 1,
      last_reviewed_at: new Date().toISOString(),
    })
    .eq('id', card.id);
  if (error) throw new Error(`Failed to save progress: ${error.message}`);
}

export async function deleteDeck(deckId) {
  const { error } = await supabase.from('flashcard_decks').delete().eq('id', deckId);
  if (error) throw new Error(`Failed to delete the deck: ${error.message}`);
}
