import { useEffect, useMemo } from 'react';

export function Preview({ form, files }) {
  const localUrl = useMemo(() => files.length ? URL.createObjectURL(files[0]) : '', [files]);
  useEffect(() => () => { if (localUrl) URL.revokeObjectURL(localUrl); }, [localUrl]);

  const image = localUrl || form.images[0];

  return (
    <aside className="sticky top-6 hidden self-start rounded-2xl bg-white p-6 text-gray-900 shadow-2xl transition-transform [transform:perspective(900px)_rotateY(-9deg)] hover:[transform:none] motion-reduce:[transform:none] lg:block">
      {image
        ? <img src={image} alt="Listing preview" className="aspect-4/3 w-full rounded-xl object-cover" />
        : <div className="grid aspect-4/3 place-items-center rounded-xl bg-brand-soft text-brand">Your photo</div>}
      <h3 className="mt-3 font-semibold break-words">{form.title || 'Item title'}</h3>
      <b className="text-2xl text-brand">₹{form.price || 0}</b>
      <p className="text-gray-500">{form.condition || 'Condition'}, {form.location || 'campus location'}</p>
    </aside>
  );
}
