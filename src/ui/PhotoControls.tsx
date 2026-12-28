export interface PhotoValues {
  zoom: number;
  px: number;
  py: number;
  shade: number;
}

const SLIDERS: readonly (readonly [key: keyof PhotoValues, text: string, min: number, max: number])[] = [
  ["zoom", "확대", 1, 3],
  ["px", "가로", 0, 1],
  ["py", "세로", 0, 1],
  ["shade", "어둡게", 0, 1],
];

interface PhotoControlsProps {
  values: PhotoValues;
  onChange: (patch: Partial<PhotoValues>) => void;
}

export function PhotoControls({ values, onChange }: PhotoControlsProps) {
  return (
    <fieldset>
      <legend>사진 위치와 밝기</legend>
      {SLIDERS.map(([key, text, min, max]) => (
        <label className="row" key={key}>
          {text}
          <input
            type="range"
            id={key}
            min={min}
            max={max}
            step=".01"
            value={values[key]}
            onChange={(e) => onChange({ [key]: Number(e.target.value) })}
          />
        </label>
      ))}
    </fieldset>
  );
}
