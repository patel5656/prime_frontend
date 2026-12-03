import React, { useState, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import {
  FileText,
  Download,
  Lock,
  Layers,
  ZoomIn,
  ZoomOut,
  Loader2,
  AlertCircle
} from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate } from '../../utils/formatters';
import { documentsApi } from '../../api/documentsApi';

export default function DocumentPreviewModal({
  isOpen,
  onClose,
  document: doc,
  onDownload
}) {
  const [activeTab, setActiveTab] = useState('preview');
  const [zoomLevel, setZoomLevel] = useState(100);
  const [fileUrl, setFileUrl] = useState(null);
  const [fileMime, setFileMime] = useState('');
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    let objectUrl = null;

    async function loadRealFile() {
      if (!isOpen || !doc) return;
      setActiveTab('preview');
      setZoomLevel(100);
      setFileUrl(null);
      setFileMime('');
      setLoadError('');
      setIsLoadingFile(true);

      try {
        const targetId = doc.dbId || doc.id;
        const { blob, contentType } = await documentsApi.fetchDocumentBlob(targetId, { download: false });
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setFileUrl(objectUrl);
        setFileMime(contentType);
      } catch (err) {
        if (!active) return;
        setLoadError(err.message || 'Unable to load preview for this document.');
      } finally {
        if (active) setIsLoadingFile(false);
      }
    }

    loadRealFile();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isOpen, doc]);

  if (!doc) return null;

  const versionHistory = doc.versionHistory || [];
  const isImage = fileMime.startsWith('image/') || ['JPG', 'JPEG', 'PNG', 'WEBP'].includes(String(doc.fileType || '').toUpperCase());
  const isPdf = fileMime.includes('pdf') || String(doc.fileType || '').toUpperCase() === 'PDF';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={doc.name}
      subtitle={`Type: ${doc.type?.toUpperCase()} • Linked to: ${doc.relatedTo || 'General Fleet'} • Current: ${doc.version || 'v1.0'}`}
      maxWidth="max-w-3xl"
    >
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Sub-header Navigation Tabs */}
        <div className="px-6 pt-3 pb-2 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveTab('preview')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'preview'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              Document Preview
            </button>
            <button
              onClick={() => setActiveTab('versions')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'versions'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Version History</span>
              <span
                className={`text-[10px] px-1.5 rounded-full font-black ${
                  activeTab === 'versions' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {versionHistory.length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('metadata')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'metadata'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              Metadata &amp; Linkages
            </button>
          </div>

          <div className="flex items-center gap-2">
            {doc.isRestricted && (
              <span className="px-2.5 py-1 text-[10px] font-extrabold bg-amber-100 text-amber-800 rounded-lg border border-amber-200 flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-600" /> Restricted
              </span>
            )}
            <StatusBadge status={doc.status} />
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 overflow-y-auto max-h-[calc(85vh-160px)]">
          {activeTab === 'preview' ? (
            <div className="space-y-3">
              {/* Preview Controls */}
              <div className="flex items-center justify-between px-2 text-xs text-slate-500">
                <span className="font-mono text-[11px]">
                  Format: {doc.fileType} • Size: {doc.fileSize} • Storage: {doc.storageProvider === 'cloudinary' ? 'Cloudinary Cloud' : 'Server Storage'}
                </span>
                {isImage && fileUrl && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setZoomLevel((z) => Math.max(50, z - 15))}
                      className="p-1 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                      title="Zoom Out"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono text-[11px] font-bold">{zoomLevel}%</span>
                    <button
                      type="button"
                      onClick={() => setZoomLevel((z) => Math.min(200, z + 15))}
                      className="p-1 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                      title="Zoom In"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Real File Preview Area */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden min-h-[380px] flex items-center justify-center">
                {isLoadingFile ? (
                  <div className="flex flex-col items-center gap-2 text-slate-500 text-xs py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                    <span>Loading real document file from storage...</span>
                  </div>
                ) : loadError ? (
                  <div className="p-8 text-center max-w-md space-y-3">
                    <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
                    <p className="text-xs font-bold text-slate-800">{loadError}</p>
                    <p className="text-[11px] text-slate-500">
                      Old metadata-only entries saved before binary upload was enabled do not have a stored file on disk or Cloudinary. Upload a new file to view &amp; download the actual PDF or image.
                    </p>
                  </div>
                ) : fileUrl && isImage ? (
                  <div className="w-full max-h-[460px] overflow-auto flex items-center justify-center p-4">
                    <img
                      src={fileUrl}
                      alt={doc.name}
                      style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'center center' }}
                      className="max-w-full rounded-xl shadow-sm transition-transform duration-200"
                    />
                  </div>
                ) : fileUrl && isPdf ? (
                  <iframe
                    src={fileUrl}
                    title={doc.name}
                    className="w-full h-[460px] border-0 bg-white"
                  />
                ) : fileUrl ? (
                  <div className="p-8 text-center space-y-3">
                    <FileText className="w-10 h-10 text-blue-600 mx-auto" />
                    <p className="text-xs font-bold text-slate-800">
                      {doc.originalFileName || doc.name} ({doc.fileType})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Inline browser preview is available for PDF and image files. Click Download below to open this {doc.fileType} file.
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          ) : activeTab === 'versions' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-blue-600" />
                  Historical Revision &amp; Version Trail ({versionHistory.length} Versions)
                </h4>
                <span className="text-[11px] text-slate-400">Stored in `document_versions`</span>
              </div>

              <div className="space-y-3">
                {versionHistory.map((ver, idx) => {
                  const isCurrent = idx === 0;
                  return (
                    <div
                      key={`${ver.version}-${idx}`}
                      className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isCurrent ? 'bg-blue-50/50 border-blue-200 shadow-2xs' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono font-black text-xs px-2 py-0.5 rounded-lg ${
                              isCurrent ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {ver.version}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] font-extrabold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md">
                              Current Active Version
                            </span>
                          )}
                          <span className="text-xs font-semibold text-slate-800">
                            {formatDate(ver.uploadedDate)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 leading-snug">{ver.notes || 'Uploaded document file'}</p>
                        <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-0.5">
                          <span>Uploaded by: <strong className="text-slate-600">{ver.uploadedBy}</strong></span>
                          <span>•</span>
                          <span>File size: {ver.fileSize}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDownload(doc)}
                        className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-all shadow-2xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-blue-600" />
                        Download {ver.version}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-3">
                <h4 className="font-bold text-[#0A1E42] text-xs uppercase tracking-wider">
                  Entity &amp; Storage Metadata
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Document Identifier</span>
                    <span className="font-mono font-bold text-slate-800">{doc.id}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Controlled Category</span>
                    <span className="font-semibold text-slate-800">{doc.category} ({doc.type})</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Linked Entity Subject</span>
                    <span className="font-semibold text-slate-800">{doc.relatedTo}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Confidentiality Level</span>
                    <span className="font-bold text-slate-800">{doc.isRestricted ? 'Restricted (Owner/Secondary Admin/Finance)' : 'Standard Fleet Operational'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Storage Provider</span>
                    <span className="font-semibold text-slate-800">{doc.storageProvider === 'cloudinary' ? 'Cloudinary Cloud' : 'Local Server Storage'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Original Filename</span>
                    <span className="font-mono text-slate-700 truncate block">{doc.originalFileName || '—'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-[#F8FAFC] border-t border-slate-100 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onDownload(doc)}
            className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download Original ({doc.fileType})
          </button>
        </div>
      </div>
    </Modal>
  );
}
