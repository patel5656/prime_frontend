const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

function getToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('primeroute_access_token') : null;
}

function getAuthHeaders(includeJson = true) {
  const token = getToken();
  return {
    ...(includeJson ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

function parseFilenameFromDisposition(header, fallback) {
  if (!header) return fallback;
  const match = header.match(/filename="?([^";\n]+)"?/i);
  return match && match[1] ? match[1] : fallback;
}

export const documentsApi = {
  async getStorageStatus() {
    const res = await fetch(`${API_BASE_URL}/documents/storage-status`, {
      method: 'GET',
      headers: getAuthHeaders(true)
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      return { provider: 'local', cloudinaryConfigured: false };
    }
    return json.data;
  },

  async getDocuments() {
    const res = await fetch(`${API_BASE_URL}/documents`, {
      method: 'GET',
      headers: getAuthHeaders(true)
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json?.error?.message || 'Failed to load documents from database');
    }
    return Array.isArray(json.data) ? json.data : [];
  },

  async uploadDocument(docPayload) {
    let body;
    if (docPayload instanceof FormData) {
      body = docPayload;
    } else {
      body = new FormData();
      if (docPayload.file) body.append('file', docPayload.file);
      if (docPayload.name) body.append('name', docPayload.name);
      if (docPayload.type) body.append('type', docPayload.type);
      if (docPayload.category) body.append('category', docPayload.category);
      if (docPayload.relatedTo) body.append('relatedTo', docPayload.relatedTo);
      if (docPayload.linkedRecord) body.append('linkedRecord', JSON.stringify(docPayload.linkedRecord));
      if (docPayload.expiryDate) body.append('expiryDate', docPayload.expiryDate);
      if (docPayload.version) body.append('version', docPayload.version);
      if (docPayload.notes) body.append('notes', docPayload.notes);
      body.append('isRestricted', String(Boolean(docPayload.isRestricted)));
    }

    const res = await fetch(`${API_BASE_URL}/documents`, {
      method: 'POST',
      headers: getAuthHeaders(false),
      body
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json?.error?.message || 'Failed to upload document');
    }
    return json.data;
  },

  async fetchDocumentBlob(id, { download = false } = {}) {
    const suffix = download ? '?download=1' : '';
    const res = await fetch(`${API_BASE_URL}/documents/${id}/file${suffix}`, {
      method: 'GET',
      headers: getAuthHeaders(false)
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const err = new Error(errJson?.error?.message || `Failed to load file (${res.status})`);
      err.status = res.status;
      throw err;
    }

    const blob = await res.blob();
    const contentType = res.headers.get('content-type') || blob.type || 'application/octet-stream';
    const filename = parseFilenameFromDisposition(res.headers.get('content-disposition'), null);
    return { blob, contentType, filename };
  },

  async downloadDocumentFile(doc) {
    const targetId = doc.dbId || doc.id;
    const { blob, filename } = await this.fetchDocumentBlob(targetId, { download: true });
    const ext = String(doc.fileType || 'pdf').toLowerCase();
    const cleanBase = String(doc.name || 'document').replace(/[^a-zA-Z0-9_-]/g, '_');
    const downloadName = filename || doc.originalFileName || `${cleanBase}.${ext}`;

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = downloadName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  async deleteDocument(id) {
    const res = await fetch(`${API_BASE_URL}/documents/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(true)
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json?.error?.message || 'Failed to delete document');
    }
    return json.data || { success: true };
  }
};
