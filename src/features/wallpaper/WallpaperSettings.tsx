import { useId, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useSettings } from '@/features/settings/useSettings';
import { Button, inputClass } from '@/shared/components/Dialog';
import { t } from '@/shared/i18n';
import { notifySaveError } from '@/shared/notices';
import { deleteImagesExcept, putImage } from '@/storage/imageDb';
import { isSafeUrl } from '@/storage/bookmarks';
import type { WallpaperSettings as WallpaperConfig, WallpaperSource } from '@/types/models';
import { COLOR_PRESETS, GRADIENT_PRESETS } from './presets';
import { MAX_UPLOAD_BYTES, UnsupportedImageError, processImage } from './processImage';
import { useWallpaperImage } from './useWallpaperImage';
import { backgroundCss, baseColor } from './wallpaperCss';

type SourceType = WallpaperSource['type'];
const SOURCE_TYPES: { type: SourceType; labelKey: Parameters<typeof t>[0] }[] = [
  { type: 'gradient', labelKey: 'wallpaperGradient' },
  { type: 'color', labelKey: 'wallpaperColor' },
  { type: 'upload', labelKey: 'wallpaperUpload' },
  { type: 'url', labelKey: 'wallpaperUrl' },
];

export function WallpaperSettings() {
  const [settings, updateSettings] = useSettings();
  const wallpaper = settings.wallpaper;
  // Qual editor está aberto; a fonte só muda quando o usuário escolhe algo nele.
  const [tab, setTab] = useState<SourceType>(wallpaper.source.type);
  const headingId = useId();

  const update = (patch: Partial<WallpaperConfig>) =>
    void updateSettings((current) => ({
      ...current,
      wallpaper: { ...current.wallpaper, ...patch },
    })).catch(notifySaveError);
  const setSource = (source: WallpaperSource) => update({ source });

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-5">
      <h3 id={headingId} className="text-base font-semibold">
        {t('wallpaperTitle')}
      </h3>

      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">{t('wallpaperType')}</legend>
        <div className="bg-panel-hover grid grid-cols-4 gap-1 rounded-xl p-1">
          {SOURCE_TYPES.map(({ type, labelKey }) => (
            <label
              key={type}
              className="has-checked:bg-panel has-focus-visible:outline-panel-text cursor-pointer rounded-lg px-1 py-1.5 text-center text-[0.8125rem] font-medium has-checked:shadow-sm has-focus-visible:outline-2"
            >
              <input
                type="radio"
                name="wallpaper-type"
                value={type}
                checked={tab === type}
                onChange={() => setTab(type)}
                className="sr-only"
              />
              {t(labelKey)}
            </label>
          ))}
        </div>
      </fieldset>

      {tab === 'gradient' && <GradientEditor source={wallpaper.source} onChange={setSource} />}
      {tab === 'color' && <ColorEditor source={wallpaper.source} onChange={setSource} />}
      {tab === 'upload' && <UploadEditor source={wallpaper.source} onChange={setSource} />}
      {tab === 'url' && <UrlEditor source={wallpaper.source} onChange={setSource} />}

      <Range
        label={t('wallpaperDim')}
        value={Math.round(wallpaper.dim * 100)}
        min={0}
        max={80}
        unit="%"
        onChange={(value) => update({ dim: value / 100 })}
      />
      <Range
        label={t('wallpaperBlur')}
        value={wallpaper.blur}
        min={0}
        max={20}
        unit=" px"
        onChange={(value) => update({ blur: value })}
      />
    </section>
  );
}

interface EditorProps {
  source: WallpaperSource;
  onChange: (source: WallpaperSource) => void;
}

function GradientEditor({ source, onChange }: EditorProps) {
  const current = source.type === 'gradient' ? source : (GRADIENT_PRESETS[0]?.source ?? undefined);
  if (!current) return null;
  const via = current.via ?? current.from;
  const isSame = (a: WallpaperSource, b: WallpaperSource) => backgroundCss(a) === backgroundCss(b);

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label={t('wallpaperPresets')} className="grid grid-cols-5 gap-2">
        {GRADIENT_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            aria-pressed={source.type === 'gradient' && isSame(source, preset.source)}
            aria-label={t(preset.nameKey)}
            title={t(preset.nameKey)}
            onClick={() => onChange(preset.source)}
            className="aria-pressed:ring-panel-text h-11 rounded-lg ring-offset-2 ring-offset-(--color-panel) aria-pressed:ring-2"
            style={{ background: backgroundCss(preset.source) }}
          />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <ColorField
          label={t('gradientFrom')}
          value={current.from}
          onChange={(from) => onChange({ ...current, from })}
        />
        <ColorField
          label={t('gradientVia')}
          value={via}
          onChange={(value) => onChange({ ...current, via: value })}
        />
        <ColorField
          label={t('gradientTo')}
          value={current.to}
          onChange={(to) => onChange({ ...current, to })}
        />
      </div>
      <Range
        label={t('gradientAngle')}
        value={current.angle}
        min={0}
        max={360}
        unit="°"
        onChange={(angle) => onChange({ ...current, angle })}
      />
    </div>
  );
}

function ColorEditor({ source, onChange }: EditorProps) {
  const value = source.type === 'color' ? source.color : baseColor(source);
  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label={t('wallpaperPresets')} className="grid grid-cols-6 gap-2">
        {COLOR_PRESETS.map((color) => (
          <button
            key={color}
            type="button"
            aria-pressed={source.type === 'color' && source.color === color}
            aria-label={color}
            title={color}
            onClick={() => onChange({ type: 'color', color })}
            className="aria-pressed:ring-panel-text h-10 rounded-lg ring-offset-2 ring-offset-(--color-panel) aria-pressed:ring-2"
            style={{ background: color }}
          />
        ))}
      </div>
      <ColorField
        label={t('wallpaperCustomColor')}
        value={value}
        onChange={(color) => onChange({ type: 'color', color })}
      />
    </div>
  );
}

function UploadEditor({ source, onChange }: EditorProps) {
  const [status, setStatus] = useState<'idle' | 'working' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const image = useWallpaperImage(source);
  const inputId = useId();
  const statusId = useId();

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setStatus('error');
      setError(t('uploadTooLarge'));
      return;
    }
    setStatus('working');
    setError(null);
    try {
      const { blob, thumbnail } = await processImage(file);
      const id = crypto.randomUUID();
      await putImage({ id, blob, thumbnail, createdAt: Date.now() });
      onChange({ type: 'upload', imageId: id });
      // Só o wallpaper em uso fica guardado.
      void deleteImagesExcept(id);
      setStatus('idle');
    } catch (cause) {
      setStatus('error');
      setError(cause instanceof UnsupportedImageError ? t('uploadUnsupported') : t('uploadFailed'));
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {source.type === 'upload' && image && (
        <img
          src={image.src}
          alt={t('uploadCurrent')}
          className="aspect-video w-full rounded-lg object-cover"
        />
      )}
      {source.type === 'upload' && image === null && (
        <p className="text-sm opacity-80">{t('uploadMissingHere')}</p>
      )}
      <div>
        <input
          id={inputId}
          type="file"
          accept="image/*"
          onChange={onFile}
          disabled={status === 'working'}
          aria-describedby={statusId}
          className="peer sr-only"
        />
        <label
          htmlFor={inputId}
          className="bg-panel-text text-panel peer-focus-visible:outline-panel-text inline-block cursor-pointer rounded-lg px-3.5 py-2 text-sm font-medium peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:cursor-wait peer-disabled:opacity-60"
        >
          {status === 'working' ? t('uploadWorking') : t('uploadChoose')}
        </label>
      </div>
      <p id={statusId} role="status" className={`text-sm ${error ? 'text-danger' : 'opacity-75'}`}>
        {error ?? t('uploadHint')}
      </p>
    </div>
  );
}

function UrlEditor({ source, onChange }: EditorProps) {
  const [value, setValue] = useState(source.type === 'url' ? source.url : '');
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const hintId = useId();

  function apply(event: FormEvent) {
    event.preventDefault();
    const url = value.trim();
    if (!isSafeUrl(url)) {
      setError(t('urlInvalid'));
      return;
    }
    setError(null);
    onChange({ type: 'url', url });
  }

  return (
    <form onSubmit={apply} className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-medium">
        {t('urlLabel')}
      </label>
      <div className="flex gap-2">
        <input
          id={inputId}
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://"
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={hintId}
          onChange={(event) => {
            setValue(event.target.value);
            setError(null);
          }}
          className={inputClass}
        />
        <Button type="submit" variant="primary">
          {t('apply')}
        </Button>
      </div>
      <p id={hintId} className={`text-sm ${error ? 'text-danger' : 'opacity-75'}`}>
        {error ?? t('urlHint')}
      </p>
    </form>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="border-panel-border h-10 w-full cursor-pointer rounded-lg border bg-transparent p-1"
      />
    </div>
  );
}

function Range({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (value: number) => void;
}): ReactNode {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-sm">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <output htmlFor={id} className="tabular-nums opacity-75">
          {value}
          {unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="accent-panel-text w-full"
      />
    </div>
  );
}
