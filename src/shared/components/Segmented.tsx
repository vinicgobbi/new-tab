import { useId } from 'react';

interface SegmentedProps<T extends string> {
  legend: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Grupo de rádios com aparência de controle segmentado (setas trocam a opção). */
export function Segmented<T extends string>({
  legend,
  value,
  options,
  onChange,
}: SegmentedProps<T>) {
  const name = useId();
  const index = options.findIndex((option) => option.value === value);
  const count = options.length;
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div
        className="bg-panel-hover relative grid gap-1 rounded-xl p-1"
        style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      >
        {/* Fundo da opção marcada: desliza entre as colunas (gap-1 = 0.25rem, p-1 = 0.25rem). */}
        {index >= 0 && (
          <span
            aria-hidden
            className="bg-panel ease-soft absolute inset-y-1 left-1 rounded-lg shadow-sm transition-transform duration-200 motion-reduce:transition-none"
            style={{
              width: `calc((100% - 0.5rem - ${count - 1} * 0.25rem) / ${count})`,
              transform: `translateX(calc(${index} * (100% + 0.25rem)))`,
            }}
          />
        )}
        {options.map((option) => (
          <label
            key={option.value}
            className="has-focus-visible:outline-panel-text relative cursor-pointer rounded-lg px-1 py-1.5 text-center text-[0.8125rem] font-medium has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
