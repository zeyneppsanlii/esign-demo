import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type SubmitEvent } from 'react';
import {
  MAX_PDF_BYTES,
  PDF_CONTENT_TYPE,
  RECORDS_QUERY_KEY,
  RECORDS_TEXT,
  UPLOAD_FAILURES,
} from './records.constants.ts';
import type { TokenProps } from './records.types.ts';
import { uploadRecord } from './recordsApi.ts';
import { failureMessage } from './RequestError.ts';

export function UploadForm({ token }: TokenProps) {
  const client = useQueryClient();
  const [file, setFile] = useState<File>();
  const [problem, setProblem] = useState<string>();
  const upload = useMutation({
    mutationFn: (chosen: File) => uploadRecord({ token, file: chosen }),
    onSettled: () => client.invalidateQueries({ queryKey: RECORDS_QUERY_KEY }),
  });

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    upload.reset();
    if (!file) {
      setProblem(RECORDS_TEXT.chooseFile);
    } else if (file.size > MAX_PDF_BYTES) {
      setProblem(RECORDS_TEXT.tooLarge);
    } else {
      setProblem(undefined);
      upload.mutate(file, {
        onSuccess: () => {
          form.reset();
          setFile(undefined);
        },
      });
    }
  };

  const message =
    problem ??
    (upload.isError
      ? failureMessage({
          error: upload.error,
          messages: UPLOAD_FAILURES,
          fallback: RECORDS_TEXT.uploadFailed,
        })
      : undefined);

  return (
    <form className="upload" onSubmit={submit} noValidate>
      <label htmlFor="pdf">{RECORDS_TEXT.fileLabel}</label>
      <input
        id="pdf"
        type="file"
        accept={PDF_CONTENT_TYPE}
        onChange={(event) => {
          setFile(event.target.files?.[0]);
          setProblem(undefined);
        }}
      />
      <p className="hint">{RECORDS_TEXT.fileHint}</p>
      {message !== undefined && (
        <p role="alert" className="error">
          {message}
        </p>
      )}
      <button type="submit" className="primary" disabled={upload.isPending}>
        {upload.isPending ? RECORDS_TEXT.uploading : RECORDS_TEXT.upload}
      </button>
    </form>
  );
}
