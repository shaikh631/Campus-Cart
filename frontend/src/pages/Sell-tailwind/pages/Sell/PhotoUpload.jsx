import { useDropzone } from 'react-dropzone';
import { ImagePlus } from 'lucide-react';
import { useEffect, useState } from 'react';

function PhotoThumb({ file, index, first, onMakeCover, onRemove, onPreview }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const nextUrl = URL.createObjectURL(file);
    setUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [file]);

  return (
    <div className={first ? 'cover' : ''}>
      <button type="button" className="preview" onClick={() => onPreview(url, `Photo ${index + 1}`)} aria-label={`View photo ${index + 1} full size`}>
        {url && <img src={url} alt={`Photo ${index + 1}`} />}
      </button>
      <button type="button" className="make-cover" onClick={onMakeCover} aria-label={`Make photo ${index + 1} the cover`} title="Make cover">★</button>
      <button type="button" className="remove" onClick={onRemove} aria-label={`Remove photo ${index + 1}`}>×</button>
    </div>
  );
}

export function PhotoUpload({ files, onSelect, onPreview }) {
  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    accept: { 'image/jpeg': [], 'image/png': [], 'image/webp': [] },
    maxFiles: 5,
    maxSize: 5 * 1024 * 1024,
    onDrop: (selected) => onSelect([...files, ...selected].slice(0, 5)),
  });

  return (
    <>
      <div {...getRootProps()} role="button" className={`sell-drop ${isDragActive ? 'on' : ''}`}>
        <input {...getInputProps()} />
        <ImagePlus size={28} />
        <strong>{files.length ? `${files.length} selected` : 'Drag photos here or click'}</strong>
        <small className="text-gray-500">Up to 5 JPEG, PNG or WebP, 5 MB each</small>
      </div>
      {files.length > 0 && <p className="sell-photo-count">{files.length} of 5 added{files.length > 1 ? '. Select the star to set the cover photo.' : ''}</p>}
      {files.length > 0 && (
        <div className="sell-thumbs" aria-label="Selected photos">
          {files.map((file, index) => (
            <PhotoThumb
              key={`${file.name}-${file.size}-${file.lastModified}`}
              file={file}
              index={index}
              first={index === 0}
              onMakeCover={() => onSelect([file, ...files.filter((item) => item !== file)])}
              onRemove={() => onSelect(files.filter((item) => item !== file))}
              onPreview={onPreview}
            />
          ))}
          {files.length < 5 && (
            <label className="add" title="Add more photos">
              +
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(event) => onSelect([...files, ...Array.from(event.target.files || [])].slice(0, 5))} />
            </label>
          )}
        </div>
      )}
      {fileRejections.length > 0 && (
        <p role="alert" className="text-sm text-red-700">Some files were not added. Check the type, size and number of photos.</p>
      )}
    </>
  );
}
