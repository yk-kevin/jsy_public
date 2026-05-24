import { DownloadOutlined, FileOutlined } from '@ant-design/icons';
import { Button, Empty, Image, Tag, message } from 'antd';
import { useEffect, useState } from 'react';
import { loadSession } from '../services/platformClient';

export type PreviewGalleryFile = {
  id: number;
  fileType?: string;
  fileName: string;
  fileUrl?: string;
  remark?: string;
  uploadedAt?: string;
};

function fileExtension(file: { fileName?: string; fileUrl?: string }) {
  const source = file.fileName || file.fileUrl || '';
  return source.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
}

function isPreviewImage(file: { fileName?: string; fileUrl?: string }) {
  return ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(fileExtension(file));
}

async function fetchFileBlob(fileId: number) {
  const token = loadSession()?.token;
  const response = await fetch(`/api/files/${fileId}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  });
  if (!response.ok) {
    throw new Error('ファイル取得に失敗しました');
  }
  return response.blob();
}

function AuthenticatedImage({ file }: { file: PreviewGalleryFile }) {
  const [src, setSrc] = useState<string>();

  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;
    void fetchFileBlob(file.id)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (active) {
          setSrc(objectUrl);
        }
      })
      .catch(() => {
        if (active && file.fileUrl?.startsWith('http')) {
          setSrc(file.fileUrl);
        }
      });
    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [file.id, file.fileUrl]);

  return src ? <Image src={src} alt={file.fileName} className="proof-file-preview-image" /> : <div className="proof-file-preview-generic"><FileOutlined /></div>;
}

export async function downloadBusinessFile(file: PreviewGalleryFile) {
  try {
    const blob = await fetchFileBlob(file.id);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = file.fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  } catch (caught) {
    message.error(caught instanceof Error ? caught.message : 'ファイルダウンロードに失敗しました');
  }
}

export function FilePreviewGallery({
  files,
  emptyText,
  latestFileId,
  latestLabel = '使用中/最新'
}: {
  files: PreviewGalleryFile[];
  emptyText: string;
  latestFileId?: number;
  latestLabel?: string;
}) {
  if (!files.length) {
    return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} />;
  }
  return (
    <div className="proof-file-preview-grid">
      {files.map((file) => (
        <div className="proof-file-preview-card" key={file.id}>
          {isPreviewImage(file) ? (
            <AuthenticatedImage file={file} />
          ) : (
            <div className="proof-file-preview-generic">
              <FileOutlined />
            </div>
          )}
          <div className="proof-file-preview-meta">
            <strong>
              {file.fileName}
              {latestFileId === file.id ? <Tag color="green">{latestLabel}</Tag> : null}
            </strong>
            {file.remark ? <span>{file.remark}</span> : null}
            <span>{file.uploadedAt ?? file.fileType ?? '資料'}</span>
            <Button size="small" icon={<DownloadOutlined />} onClick={() => void downloadBusinessFile(file)}>
              ダウンロード
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
