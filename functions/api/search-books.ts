import {
  fetchJsonWithTimeout,
  normalizeGutendexBook,
  normalizeOpenLibraryDoc,
} from '../../shared/catalog-utils';

export async function onRequestGet(context: { request: Request }) {
  const url = new URL(context.request.url);
  const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
  if (!q || q.length < 2) {
    return Response.json({ query: q, results: [] });
  }

  try {
    const encoded = encodeURIComponent(q);
    const [openLibRes, gutenbergRes] = await Promise.allSettled([
      fetchJsonWithTimeout(
        `https://openlibrary.org/search.json?q=${encoded}&limit=14&fields=key,title,author_name,first_publish_year,cover_i,subject,language,number_of_pages_median`,
        7000
      ),
      fetchJsonWithTimeout(`https://gutendex.com/books?search=${encoded}`, 3500),
    ]);

    const seen = new Set<string>();
    const results: Array<ReturnType<typeof normalizeGutendexBook> | ReturnType<typeof normalizeOpenLibraryDoc>> = [];

    const pushUnique = (item: ReturnType<typeof normalizeGutendexBook> | ReturnType<typeof normalizeOpenLibraryDoc>) => {
      const normKey = `${item.title.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/gi, '')}::${item.author
        .toLowerCase()
        .replace(/[^a-z0-9\u0980-\u09ff]/gi, '')}`;
      if (!item.title || seen.has(normKey)) return;
      seen.add(normKey);
      results.push(item);
    };

    if (gutenbergRes.status === 'fulfilled' && Array.isArray(gutenbergRes.value?.results)) {
      for (const raw of gutenbergRes.value.results.slice(0, 10)) {
        pushUnique(normalizeGutendexBook(raw));
      }
    }

    if (openLibRes.status === 'fulfilled' && Array.isArray(openLibRes.value?.docs)) {
      for (const doc of openLibRes.value.docs.slice(0, 12)) {
        if (!doc?.title) continue;
        pushUnique(normalizeOpenLibraryDoc(doc));
      }
    }

    return Response.json({
      query: q,
      results: results.slice(0, 18),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Live search failed.';
    return Response.json({ query: q, results: [], error: message }, { status: 502 });
  }
}
