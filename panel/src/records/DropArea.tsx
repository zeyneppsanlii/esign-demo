import { useEffect, useState } from 'react';
import { DocumentUpload } from '../art/Icons.tsx';
import {
  DROP_CLASS,
  PAGE_DRAG_EVENTS,
  PDF_CONTENT_TYPE,
  RECORDS_TEXT,
} from './records.constants.ts';
import type { DropAreaProps } from './records.types.ts';

function keepPage(event: Event) {
  event.preventDefault();
}

export function DropArea({ file, onFiles }: DropAreaProps) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    PAGE_DRAG_EVENTS.forEach((name) => {
      window.addEventListener(name, keepPage);
    });
    return () => {
      PAGE_DRAG_EVENTS.forEach((name) => {
        window.removeEventListener(name, keepPage);
      });
    };
  }, []);

  return (
    <div
      className={over ? DROP_CLASS.over : DROP_CLASS.idle}
      data-testid="drop-area"
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => {
        setOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        onFiles(Array.from(event.dataTransfer.files));
      }}
    >
      <DocumentUpload />
      <p>{RECORDS_TEXT.dropHere}</p>
      <label className="choose">
        <span>{RECORDS_TEXT.choose}</span>
        <input
          type="file"
          className="visually-hidden"
          aria-label={RECORDS_TEXT.fileLabel}
          accept={PDF_CONTENT_TYPE}
          onChange={(event) => {
            onFiles(Array.from(event.target.files ?? []));
          }}
        />
      </label>
      {file && <p className="chosen">{file.name}</p>}
    </div>
  );
}
