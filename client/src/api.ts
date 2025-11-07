const API = import.meta.env.VITE_API_URL || '';

export async function fetchPages() {
  const res = await fetch(`${API}/api/pages`);
  return res.json();
}

export async function createPage(name: string) {
  const res = await fetch(`${API}/api/pages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  });
  return res.json();
}

export async function deletePage(id: string) {
  const res = await fetch(`${API}/api/pages/${id}`, { method: 'DELETE' });
  return res.json();
}

export async function fetchShapes(pageId: string) {
  const res = await fetch(`${API}/api/pages/${pageId}/shapes`);
  return res.json();
}

export async function saveShape(shape: any) {
  const res = await fetch(`${API}/api/shapes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(shape)
  });
  return res.json();
}

export async function updateShape(id: string, patch: any) {
  const res = await fetch(`${API}/api/shapes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch)
  });
  return res.json();
}

export async function deleteShape(id: string) {
  const res = await fetch(`${API}/api/shapes/${id}`, { method: 'DELETE' });
  return res.json();
}