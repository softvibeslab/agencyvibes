import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AiProviderError } from '@/lib/ai/types';

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleRouteError(error: unknown) {
  if (error instanceof ZodError) {
    return fail(error.issues.map((issue) => issue.message).join('; '), 422);
  }
  if (error instanceof AiProviderError) {
    return fail(error.message, 502);
  }
  console.error(error);
  return fail(error instanceof Error ? error.message : 'Error inesperado', 500);
}
