export async function onRequestGet() {
  return Response.json({ files: [], byBookId: {} });
}
