import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { RecordDetailPage } from './RecordDetailPage.tsx';
import { RecordList } from './RecordList.tsx';
import { ANY_ROUTE, DETAIL_ROUTE, HOME_ROUTE, RECORDS_TEXT } from './records.constants.ts';
import type { RecordsProps } from './records.types.ts';
import { isExpired } from './RequestError.ts';
import { UploadForm } from './UploadForm.tsx';

export function Records({ token, onExpired }: RecordsProps) {
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const [client] = useState(() => {
    const onError = (error: unknown) => {
      if (active.current && isExpired(error)) {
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
      <Routes>
        <Route
          path={HOME_ROUTE}
          element={
            <>
              <UploadForm token={token} />
              <section className="card">
                <h2>{RECORDS_TEXT.heading}</h2>
                <RecordList token={token} />
              </section>
            </>
          }
        />
        <Route path={DETAIL_ROUTE} element={<RecordDetailPage token={token} />} />
        <Route path={ANY_ROUTE} element={<Navigate to={HOME_ROUTE} replace />} />
      </Routes>
    </QueryClientProvider>
  );
}
