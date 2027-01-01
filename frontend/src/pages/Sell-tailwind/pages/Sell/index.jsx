import { Button, Card, Input, PageState, Select, Textarea } from '../../../../components/ui';
import { useListingForm } from './useListingForm';
import { PhotoUpload } from './PhotoUpload';
import { Preview } from './Preview';

const CATEGORIES = ['Electronics', 'Books and Study Materials', 'Notes', 'Fashion', 'Accessories', 'Hostel Essentials', 'Bicycles', 'Furniture', 'Clothing', 'Sports Equipment', 'Others'];
const CONDITIONS = ['Brand New', 'Like New', 'Good', 'Fair'];
const CONTACTS = ['Chat', 'Phone', 'Email'];

export default function Sell({ edit = false }) {
  const { form, files, error, loading, loadError, uploading, aiTask, priceSuggestion, change, selectFiles, submit, retryLoad, generateDescription, suggestPrice } = useListingForm(edit);
  const bind = (name) => ({ name, value: form[name], onChange: change });

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-10"><PageState loading title="Loading listing" /></div>;
  if (loadError) return <div className="mx-auto max-w-5xl px-4 py-10"><PageState title="Listing couldn’t be loaded" message={loadError} action={<Button onClick={retryLoad}>Try again</Button>} /></div>;

  return (
    <div className="min-h-screen w-full bg-canvas px-5 py-10">
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_300px]">
        <header className="lg:col-span-2">
          <h1 className="text-3xl font-bold text-gray-900">{edit ? 'Edit your item' : 'Sell an item'}</h1>
          <p className="text-gray-500">Share clear details to help the right buyer find you.</p>
        </header>

        <form onSubmit={submit} className="flex min-w-0 flex-col gap-5">
          <Card title="Item details" className="flex flex-col gap-4 p-6">
            <Input label="Product title" maxLength="120" placeholder="e.g. Engineering mathematics textbook" {...bind('title')} />
            <div className="grid gap-3">
              <Textarea label="Description" maxLength="2000" placeholder="Include condition, usage and any useful details" {...bind('description')} />
              <Button type="button" variant="secondary" className="justify-self-start" disabled={Boolean(aiTask)} onClick={generateDescription}>{aiTask === 'description' ? 'Generating…' : 'Generate description with AI'}</Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid content-start gap-2">
                <Input label="Price (₹)" type="number" min="0" {...bind('price')} />
                <Button type="button" variant="secondary" className="justify-self-start" disabled={Boolean(aiTask)} onClick={suggestPrice}>{aiTask === 'price' ? 'Estimating…' : 'Suggest price with AI'}</Button>
                {priceSuggestion && <p className="text-sm text-muted" role="status">Suggested ₹{Number(priceSuggestion.suggestedPrice).toLocaleString('en-IN')} · range ₹{Number(priceSuggestion.minPrice).toLocaleString('en-IN')}–₹{Number(priceSuggestion.maxPrice).toLocaleString('en-IN')}. {priceSuggestion.reason}</p>}
              </div>
              <Select label="Category" options={CATEGORIES} {...bind('category')} />
              <Select label="Condition" options={CONDITIONS} {...bind('condition')} />
              <Input label="Campus location" placeholder="Library, hostel block..." {...bind('location')} />
            </div>
          </Card>

          <Card title="Photos" className="flex flex-col gap-4 p-6">
            <PhotoUpload files={files} onSelect={selectFiles} />
            {form.images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.images.map((image) => <img key={image} src={image} alt="Existing listing" className="size-20 rounded-lg object-cover" />)}
              </div>
            )}
          </Card>

          <Card className="p-6">
            <Select label="Contact preference" options={CONTACTS} {...bind('contactPreference')} />
          </Card>

          {error && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{error}</p>}
          <Button type="submit" disabled={uploading}>{uploading ? 'Uploading...' : edit ? 'Save changes' : 'Publish listing'}</Button>
        </form>

        <Preview form={form} files={files} />
      </div>
    </div>
  );
}
