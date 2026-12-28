interface SegmentedProps<T extends string> {
  name: string;
  options: readonly (readonly [value: T, text: string])[];
  value: T;
  onChange: (value: T) => void;
}

/** 라디오 버튼 묶음을 버튼처럼 보여준다(배치, 비율). */
export function Segmented<T extends string>({ name, options, value, onChange }: SegmentedProps<T>) {
  return (
    <div className="seg" id={name}>
      {options.map(([v, text]) => (
        <label key={v}>
          <input
            type="radio"
            name={name}
            id={`${name}-${v}`}
            value={v}
            checked={value === v}
            onChange={() => onChange(v)}
          />
          {text}
        </label>
      ))}
    </div>
  );
}
