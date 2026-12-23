import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type SubmitEvent } from 'react';
import { DropArea } from './DropArea.tsx';
import {
  MAX_PDF_BYTES,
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
    upload.reset();
    if (!file) {
      setProblem(RECORDS_TEXT.chooseFile);
    } else if (file.size > MAX_PDF_BYTES) {
      setProblem(RECORDS_TEXT.tooLarge);
    } else {
      setProblem(undefined);
      upload.mutate(file, {
        onSuccess: () => {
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
    <form className="card upload" onSubmit={submit} noValidate>
      <h2>{RECORDS_TEXT.newCheck}</h2>
      <DropArea
        file={file}
        onFiles={([first, ...others]) => {
          upload.reset();
          const tooMany = others.length > 0;
          setFile(tooMany ? undefined : first);
          setProblem(tooMany ? RECORDS_TEXT.oneFile : undefined);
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
