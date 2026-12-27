import { useDropzone } from 'react-dropzone';
import { ImagePlus } from 'lucide-react';

export function PhotoUpload({ files, onSelect }) {
  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    accept: { 'image/jpeg': [], 'image/png': [], 'image/webp': [] },
    maxFiles: 5,
    maxSize: 5 * 1024 * 1024,
    onDrop: onSelect,
  });

  return (
    <>
      <div {...getRootProps()} className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-red-600 ${isDragActive ? 'border-red-600 bg-red-50' : 'border-red-300'}`}>
        <input {...getInputProps()} />
        <ImagePlus size={28} />
        <strong>{files.length ? `${files.length} selected` : 'Drag photos here or click'}</strong>
        <small className="text-gray-500">Up to 5 JPEG, PNG or WebP, 5 MB each</small>
      </div>
      {fileRejections.length > 0 && (
        <p role="alert" className="text-sm text-red-700">Some files were not added. Check the type, size and number of photos.</p>
      )}
    </>
  );
}
