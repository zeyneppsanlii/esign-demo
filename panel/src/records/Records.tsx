import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { RecordList } from './RecordList.tsx';
import { RECORDS_TEXT } from './records.constants.ts';
import type { RecordsProps } from './records.types.ts';
import { isExpired } from './RequestError.ts';
import { UploadForm } from './UploadForm.tsx';

export function Records({ token, onExpired }: RecordsProps) {
  const [client] = useState(() => {
    const onError = (error: unknown) => {
      if (isExpired(error)) {
        onExpired();
      }
    };
    return new QueryClient({
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError }),
      defaultOptions: { queries: { retry: false } },
    });
  });

  return (
    <QueryClientProvider client={client}>
      <section>
        <h2>{RECORDS_TEXT.heading}</h2>
        <UploadForm token={token} />
        <RecordList token={token} />
      </section>
    </QueryClientProvider>
  );
}
