'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function readField(field, raw) {
  if (typeof field.parse === 'function') {
    return field.parse(raw);
  }

  if (raw == null || raw === '') {
    return field.defaultValue ?? '';
  }

  return raw;
}

function writeField(params, key, field, value) {
  const serialized =
    typeof field.serialize === 'function' ? field.serialize(value) : value == null ? '' : String(value);

  if (serialized == null || serialized === '') {
    params.delete(key);
    return;
  }

  params.set(key, String(serialized));
}

/**
 * URL-backed grid state. `schema` is a map of query keys to
 * `{ defaultValue, parse, serialize }`. Writes go through
 * `router.replace(..., { scroll: false })` and keep unrelated query params.
 *
 * @param {{ schema: Record<string, { defaultValue?: unknown, parse?: (raw: string | null) => unknown, serialize?: (value: unknown) => string }>, pathname?: string }} options
 */
export function useGridControls({ schema, pathname }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const schemaRef = React.useRef(schema);
  schemaRef.current = schema;

  const fallbackSignature = React.useMemo(() => {
    return Object.keys(schema)
      .map((key) => `${key}=${searchParams.get(key) ?? ''}`)
      .join('&');
  }, [schema, searchParams]);

  const querySignature =
    typeof searchParams?.toString === 'function' ? searchParams.toString() : fallbackSignature;

  const values = React.useMemo(() => {
    const next = {};
    for (const [key, field] of Object.entries(schema)) {
      next[key] = readField(field, searchParams.get(key));
    }
    return next;
  }, [schema, querySignature, searchParams]);

  const commit = React.useCallback(
    (mutate) => {
      const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
      mutate(params, schemaRef.current);
      const query = params.toString();
      const path = pathname || (typeof window !== 'undefined' ? window.location.pathname : '/');
      router.replace(query ? `?${query}` : path, { scroll: false });
    },
    [pathname, router]
  );

  const setValues = React.useCallback(
    (updates) => {
      commit((params, currentSchema) => {
        for (const [key, value] of Object.entries(updates)) {
          const field = currentSchema[key];
          if (!field) {
            continue;
          }
          writeField(params, key, field, value);
        }
      });
    },
    [commit]
  );

  const clear = React.useCallback(() => {
    commit((params, currentSchema) => {
      for (const key of Object.keys(currentSchema)) {
        params.delete(key);
      }
    });
  }, [commit]);

  const activeCount = React.useMemo(() => {
    return Object.entries(schema).reduce((count, [key, field]) => {
      const current = values[key];
      const fallback = field.defaultValue ?? '';
      return String(current ?? '') === String(fallback) ? count : count + 1;
    }, 0);
  }, [schema, values]);

  return { values, setValues, clear, activeCount };
}
