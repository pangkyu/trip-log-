import { useState } from "react";

interface FileBoxProps {
  inputId: string;
  hintId: string;
  title: string;
  hint: string;
  accept: string;
  onFile: (file: File) => void;
}

/** 눌러서 고르거나 끌어다 놓는 파일 상자 */
export function FileBox({ inputId, hintId, title, hint, accept, onFile }: FileBoxProps) {
  const [over, setOver] = useState(false);
  return (
    <label
      className={over ? "file over" : "file"}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const file = e.dataTransfer.files[0];
        if (file) onFile(file);
      }}
    >
      <b>{title}</b>
      <span id={hintId}>{hint}</span>
      <input
        type="file"
        id={inputId}
        accept={accept}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          // 같은 파일을 다시 골라도 onChange가 오도록 비운다.
          e.target.value = "";
        }}
      />
    </label>
  );
}
