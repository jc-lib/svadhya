import { fetchPublicCatalog } from '../../shared/catalog-utils';

export async function onRequestGet() {
  try {
    const { books, source } = await fetchPublicCatalog();
    return Response.json({
      source,
      count: books.length,
      books,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to reach public book catalogs.';
    return Response.json(
      {
        source: 'unavailable',
        count: 0,
        books: [],
        error: message,
      },
      { status: 502 }
    );
  }
}
