import { useEffect, useState } from 'react';
import type { Message } from '../i18n';
import { toMessage } from '../i18n/AppError';
import { useDebouncedValue } from './useDebouncedValue';

interface SearchState<T> {
  results: T[];
  isSearching: boolean;
  error?: Message;
}

export function useSearch<T>(query: string, search: (term: string) => Promise<T[]>): SearchState<T> {
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const [state, setState] = useState<SearchState<T>>({ results: [], isSearching: false });

  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setState({ results: [], isSearching: false });
      return;
    }

    let isCurrent = true;
    setState((previous) => ({ results: previous.results, isSearching: true }));
    search(debouncedQuery)
      .then((results) => {
        if (isCurrent) setState({ results, isSearching: false });
      })
      .catch((e: unknown) => {
        if (isCurrent) {
          setState({
            results: [],
            isSearching: false,
            error: toMessage(e, 'errors.searchFailed'),
          });
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [debouncedQuery, search]);

  return state;
}
